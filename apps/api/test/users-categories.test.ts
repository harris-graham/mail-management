import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { asUser, createTestContext, type Session, signIn, type TestContext } from './helpers';

describe('users (admin only)', () => {
  let ctx: TestContext;
  let admin: Session;
  let normal: Session;

  beforeAll(async () => {
    ctx = await createTestContext();
    admin = await signIn(ctx, '300001', 'admin');
    normal = await signIn(ctx, '300002', 'normal');
  });
  afterAll(() => ctx.close());

  const as = (s: Session, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, body?: object) =>
    ctx.app.inject({ method, url, headers: asUser(s), payload: body });

  it('forbids non-admins on every user route', async () => {
    expect((await as(normal, 'GET', '/api/users')).statusCode).toBe(403);
    expect(
      (
        await as(normal, 'POST', '/api/users', {
          employeeNumber: '1',
          username: 'x',
          password: 'longenough',
        })
      ).statusCode,
    ).toBe(403);
    expect((await as(normal, 'DELETE', `/api/users/${admin.userId}`)).statusCode).toBe(403);
  });

  it('lists users without password data', async () => {
    const res = await as(admin, 'GET', '/api/users');
    expect(res.statusCode).toBe(200);
    expect(res.body).not.toMatch(/password|hash/i);
  });

  it('creates a user that can then log in, and rejects duplicates and weak passwords', async () => {
    const created = await as(admin, 'POST', '/api/users', {
      employeeNumber: '300010',
      username: 'Alice',
      password: 'a-strong-password',
    });
    expect(created.statusCode).toBe(201);
    expect(created.json().role).toBe('normal');

    const login = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { employeeNumber: '300010', password: 'a-strong-password' },
    });
    expect(login.statusCode).toBe(200);

    const dup = await as(admin, 'POST', '/api/users', {
      employeeNumber: '300010',
      username: 'Other',
      password: 'a-strong-password',
    });
    expect(dup.statusCode).toBe(409);

    const weak = await as(admin, 'POST', '/api/users', {
      employeeNumber: '300011',
      username: 'Bob',
      password: 'short',
    });
    expect(weak.statusCode).toBe(400);
  });

  it('keeps the current password when none is supplied on update', async () => {
    const created = (
      await as(admin, 'POST', '/api/users', {
        employeeNumber: '300020',
        username: 'Carol',
        password: 'original-password',
      })
    ).json();
    const updated = await as(admin, 'PUT', `/api/users/${created.id}`, {
      employeeNumber: '300020',
      username: 'Carol Renamed',
      role: 'normal',
    });
    expect(updated.statusCode).toBe(200);
    const login = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { employeeNumber: '300020', password: 'original-password' },
    });
    expect(login.statusCode).toBe(200);
  });

  it('refuses to delete yourself, demote the last admin, or delete the last admin', async () => {
    expect((await as(admin, 'DELETE', `/api/users/${admin.userId}`)).statusCode).toBe(409);
    const demote = await as(admin, 'PUT', `/api/users/${admin.userId}`, {
      employeeNumber: '300001',
      username: 'user-300001',
      role: 'normal',
    });
    expect(demote.statusCode).toBe(409);

    // A second admin lets the first be demoted, but the survivor is then protected.
    const second = await signIn(ctx, '300003', 'admin');
    const okDemote = await as(second, 'PUT', `/api/users/${admin.userId}`, {
      employeeNumber: '300001',
      username: 'user-300001',
      role: 'normal',
    });
    expect(okDemote.statusCode).toBe(200);
    const lastAdminDelete = await as(second, 'DELETE', `/api/users/${second.userId}`);
    expect(lastAdminDelete.statusCode).toBe(409);
  });

  it('returns 404 for unknown users', async () => {
    const second = await signIn(ctx, '300004', 'admin');
    expect((await as(second, 'DELETE', '/api/users/99999')).statusCode).toBe(404);
  });
});

describe('categories', () => {
  let ctx: TestContext;
  let session: Session;

  beforeAll(async () => {
    ctx = await createTestContext();
    session = await signIn(ctx, '310001');
  });
  afterAll(() => ctx.close());

  const call = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, body?: object) =>
    ctx.app.inject({ method, url, headers: asUser(session), payload: body });

  it('creates, lists alphabetically, renames and deletes', async () => {
    await call('POST', '/api/categories', { name: 'Zèbre' });
    const a = (await call('POST', '/api/categories', { name: 'Arrêté' })).json();
    const list = (await call('GET', '/api/categories')).json();
    expect(list.map((c: { name: string }) => c.name)).toEqual(['Arrêté', 'Zèbre']);

    const renamed = await call('PUT', `/api/categories/${a.id}`, { name: 'Décret' });
    expect(renamed.json().name).toBe('Décret');
    expect((await call('DELETE', `/api/categories/${a.id}`)).statusCode).toBe(204);
    expect((await call('DELETE', `/api/categories/${a.id}`)).statusCode).toBe(404);
  });

  it('rejects a duplicate name with a clear 409, on create and on rename', async () => {
    await call('POST', '/api/categories', { name: 'Unique' });
    const dup = await call('POST', '/api/categories', { name: 'Unique' });
    expect(dup.statusCode).toBe(409);
    expect(dup.json().message).toBe('Cette nature existe déjà');

    const other = (await call('POST', '/api/categories', { name: 'Autre' })).json();
    const rename = await call('PUT', `/api/categories/${other.id}`, { name: 'Unique' });
    expect(rename.statusCode).toBe(409);
  });

  it('refuses to delete a category still used by a correspondence', async () => {
    const cat = (await call('POST', '/api/categories', { name: 'Utilisée' })).json();
    await call('POST', '/api/correspondences', {
      createdOn: '2026-01-01',
      receivedOn: '2026-01-02',
      ministry: 'M',
      service: 'S',
      categoryId: cat.id,
      analysis: 'A',
      transmittalSlip: 'B',
    });
    const res = await call('DELETE', `/api/categories/${cat.id}`);
    expect(res.statusCode).toBe(409);
  });

  it('rejects an empty name', async () => {
    expect((await call('POST', '/api/categories', { name: '   ' })).statusCode).toBe(400);
  });
});
