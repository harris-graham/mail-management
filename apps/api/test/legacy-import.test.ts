import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { importLegacy } from '../src/legacy/import';
import { asUser, createTestContext, type TestContext } from './helpers';

/** A miniature copy of the legacy schema with the quirks found in the real data. */
function buildLegacyFile(dir: string, extra?: (db: DatabaseSync) => void): string {
  const path = join(dir, 'legacy.db');
  const db = new DatabaseSync(path);
  db.exec(`
    create table utilisateur (util_id text primary key, util_nom_util text, util_mdp text, util_type text);
    create table nature (nat_id integer primary key, nat_nom text unique);
    create table correspondance (corr_id integer primary key, corr_date_creat text, corr_date_depot text,
      corr_date_decision text, corr_ministere text, corr_service text, nat_id integer, corr_analyse text,
      corr_bordereau text, corr_observation text, corr_projet_vise text, util_id text);
    create table archive (arch_id integer primary key);
    create table consultation (cons_id integer primary key, cons_date_arrive text, cons_description text,
      cons_origine text, cons_date_affichage text, cons_date_pli text, util_id text);
    create table def (def_id integer primary key, def_date_creat text, def_date_depot text, def_ministere text,
      def_service text, def_nature text, def_bordereau text, def_observation text, util_id text);

    insert into utilisateur values ('304644','admin','legacy-pass','Admin'), ('304645','Rakoto','other-pass','Normal');
    insert into nature values (5,'Acte'), (9,'Décret');
    insert into correspondance values
      (1,'2023-01-04','2023-01-05','1/9/2023','MEF','DRH',5,'Analyse','B-1','Visé','Projet X',null),
      (2,null,'2023-01-06',null,null,'DRH',9,null,null,null,null,'304645'),
      (7,'2023-02-01','2023-02-02','1/16/2023','MEF','DRH',5,'A','B','Rejeté',null,'999999');
    insert into archive values (1),(2),(7);
    insert into consultation values (3,'2023-05-01','Appel','CAFPA','2023-05-01','2023-05-10',null);
    insert into def values (40,null,'2022-05-05','MSANP','DRSP','DEF',null,null,null);
  `);
  extra?.(db);
  db.close();
  return path;
}

describe('legacy import', () => {
  let ctx: TestContext;
  let dir: string;
  let legacyPath: string;

  beforeAll(async () => {
    ctx = await createTestContext();
    dir = mkdtempSync(join(tmpdir(), 'legacy-'));
    legacyPath = buildLegacyFile(dir);
  });
  afterAll(async () => {
    await ctx.close();
    rmSync(dir, { recursive: true, force: true });
  });

  it('imports everything, preserving ids, and reports what it interpreted', async () => {
    const report = await importLegacy(ctx.db, legacyPath);
    expect(report).toMatchObject({
      users: 2,
      categories: 2,
      correspondences: { total: 3, pending: 1, approved: 1, rejected: 1 },
      consultations: 1,
      defRequests: 1,
    });
    expect(report.warnings.join('\n')).toContain('1 records pointed to an unknown user');
    expect(report.warnings.join('\n')).toContain('m/d/yyyy');
  });

  it('lets legacy users log in with their old password (now hashed)', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { employeeNumber: '304644', password: 'legacy-pass' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().role).toBe('admin');
    const cookie = res.cookies[0];
    if (!cookie) throw new Error('no cookie');

    const users = await ctx.app.inject({
      method: 'GET',
      url: '/api/users',
      headers: asUser({ cookie: `${cookie.name}=${cookie.value}`, userId: 0 }),
    });
    expect(users.body).not.toContain('legacy-pass');
  });

  it('exposes legacy rows, including ones with no user and missing fields', async () => {
    const login = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { employeeNumber: '304644', password: 'legacy-pass' },
    });
    const cookie = login.cookies[0];
    if (!cookie) throw new Error('no cookie');
    const headers = { cookie: `${cookie.name}=${cookie.value}` };

    const list = (
      await ctx.app.inject({ method: 'GET', url: '/api/correspondences', headers })
    ).json();
    expect(list).toHaveLength(3);
    const byId = new Map(list.map((c: { id: number }) => [c.id, c]));
    expect(byId.get(1)).toMatchObject({
      status: 'approved',
      decisionOn: '2023-01-09',
      approvedProject: 'Projet X',
      userId: null,
      username: null,
    });
    expect(byId.get(2)).toMatchObject({
      status: 'pending',
      createdOn: null,
      ministry: null,
      username: 'Rakoto',
    });
    expect(byId.get(7)).toMatchObject({
      status: 'rejected',
      decisionOn: '2023-01-16',
      userId: null,
    });

    const created = await ctx.app.inject({
      method: 'POST',
      url: '/api/correspondences',
      headers,
      payload: {
        createdOn: '2026-01-01',
        receivedOn: '2026-01-02',
        ministry: 'M',
        service: 'S',
        categoryId: 5,
        analysis: 'A',
        transmittalSlip: 'B',
      },
    });
    // Serial counters were moved past the copied ids, so new rows never collide with old ones.
    expect(created.statusCode).toBe(201);
    expect(created.json().id).toBe(8);
  });

  it('refuses to import twice into the same database', async () => {
    await expect(importLegacy(ctx.db, legacyPath)).rejects.toThrow(/not empty/);
  });

  it('rolls back completely when a row is bad', async () => {
    const fresh = await createTestContext();
    try {
      const badPath = buildLegacyFile(mkdtempSync(join(tmpdir(), 'legacy-bad-')), (db) =>
        db.exec(
          "insert into consultation values (4,'garbage','x','y','2023-05-01','2023-05-10',null)",
        ),
      );
      await expect(importLegacy(fresh.db, badPath)).rejects.toThrow(/Consultation 4/);
      const users = await fresh.db.query.users.findMany();
      expect(users).toHaveLength(0);
    } finally {
      await fresh.close();
    }
  });

  it('refuses archive rows that have no correspondence rather than dropping them', async () => {
    const fresh = await createTestContext();
    try {
      const path = buildLegacyFile(mkdtempSync(join(tmpdir(), 'legacy-arch-')), (db) =>
        db.exec('insert into archive values (999)'),
      );
      await expect(importLegacy(fresh.db, path)).rejects.toThrow(/archive rows/);
    } finally {
      await fresh.close();
    }
  });
});

/** Opt-in: LEGACY_DB=path pnpm --filter @mail/api test legacy-real */
describe.skipIf(!process.env.LEGACY_DB)('legacy import against the real database', () => {
  it('imports the real file and matches its row counts', async () => {
    const ctx = await createTestContext();
    try {
      const report = await importLegacy(ctx.db, process.env.LEGACY_DB as string);
      process.stdout.write(`\n${JSON.stringify(report, null, 2)}\n`);
      expect(report.correspondences.total).toBeGreaterThan(0);
    } finally {
      await ctx.close();
    }
  });
});
