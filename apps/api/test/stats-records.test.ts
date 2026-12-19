import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { statsService } from '../src/modules/stats/stats.service';
import { asUser, createTestContext, type Session, signIn, type TestContext } from './helpers';

describe('stats', () => {
  let ctx: TestContext;
  let session: Session;
  // Fixed "today": Wednesday 13 May 2026, in Q2.
  const now = new Date(2026, 4, 13);

  beforeAll(async () => {
    ctx = await createTestContext();
    session = await signIn(ctx, '400001');
    const cat = (
      await ctx.app.inject({
        method: 'POST',
        url: '/api/categories',
        headers: asUser(session),
        payload: { name: 'Lettre' },
      })
    ).json();
    // today, same month, same quarter (April), same year (January), last year, 11 months back
    for (const receivedOn of [
      '2026-05-13',
      '2026-05-02',
      '2026-04-20',
      '2026-01-15',
      '2025-12-31',
      '2025-06-10',
    ]) {
      await ctx.app.inject({
        method: 'POST',
        url: '/api/correspondences',
        headers: asUser(session),
        payload: {
          createdOn: receivedOn,
          receivedOn,
          ministry: 'M',
          service: 'S',
          categoryId: cat.id,
          analysis: 'A',
          transmittalSlip: 'B',
        },
      });
    }
  });
  afterAll(() => ctx.close());

  it('counts today, month, quarter and year from the calendar boundaries', async () => {
    const summary = await statsService.summary(ctx.db, 'correspondence', now);
    expect(summary).toEqual({ today: 1, month: 2, quarter: 3, year: 4 });
  });

  it('returns exactly 12 months, oldest first, with zeros filled in', async () => {
    const months = await statsService.monthly(ctx.db, 'correspondence', now);
    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({ month: '2025-06', count: 1 });
    expect(months[11]).toEqual({ month: '2026-05', count: 2 });
    expect(months.find((m) => m.month === '2025-12')?.count).toBe(1);
    expect(months.find((m) => m.month === '2026-02')?.count).toBe(0);
    expect(months.map((m) => m.month)).toEqual(months.map((m) => m.month).sort());
  });

  it('serves both endpoints and validates the entity', async () => {
    const summary = await ctx.app.inject({
      method: 'GET',
      url: '/api/stats/summary?entity=consultation',
      headers: asUser(session),
    });
    expect(summary.statusCode).toBe(200);
    expect(summary.json()).toEqual({ today: 0, month: 0, quarter: 0, year: 0 });

    const monthly = await ctx.app.inject({
      method: 'GET',
      url: '/api/stats/monthly?entity=def',
      headers: asUser(session),
    });
    expect(monthly.json()).toHaveLength(12);

    const bad = await ctx.app.inject({
      method: 'GET',
      url: '/api/stats/summary?entity=nope',
      headers: asUser(session),
    });
    expect(bad.statusCode).toBe(400);
  });
});

describe('consultations and DEF requests', () => {
  let ctx: TestContext;
  let session: Session;

  beforeAll(async () => {
    ctx = await createTestContext();
    session = await signIn(ctx, '410001');
  });
  afterAll(() => ctx.close());

  const call = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, body?: object) =>
    ctx.app.inject({ method, url, headers: asUser(session), payload: body });

  it('runs the consultation lifecycle', async () => {
    const body = {
      arrivedOn: '2026-02-01',
      description: 'Appel d’offres',
      origin: 'Ministère X',
      postedOn: '2026-02-02',
      bidDeadline: '2026-03-01',
    };
    const created = await call('POST', '/api/consultations', body);
    expect(created.statusCode).toBe(201);
    const { id } = created.json();

    const updated = await call('PUT', `/api/consultations/${id}`, {
      ...body,
      origin: 'Ministère Y',
    });
    expect(updated.json().origin).toBe('Ministère Y');
    expect((await call('GET', '/api/consultations?year=2026')).json()).toHaveLength(1);
    expect((await call('GET', '/api/consultations?year=2020')).json()).toHaveLength(0);
    expect((await call('GET', '/api/consultations/years')).json()).toEqual([2026]);
    expect((await call('DELETE', `/api/consultations/${id}`)).statusCode).toBe(204);
    expect((await call('PUT', `/api/consultations/${id}`, body)).statusCode).toBe(404);
    expect(
      (await call('POST', '/api/consultations', { ...body, bidDeadline: 'x' })).statusCode,
    ).toBe(400);
  });

  it('runs the DEF lifecycle including clearing (dégagement)', async () => {
    const body = {
      createdOn: '2026-02-01',
      receivedOn: '2026-02-02',
      ministry: 'Finances',
      service: 'Budget',
      nature: 'Engagement',
      transmittalSlip: 'B-9',
    };
    const created = await call('POST', '/api/def-requests', body);
    expect(created.statusCode).toBe(201);
    expect(created.json().observation).toBeNull();
    const { id } = created.json();

    const cleared = await call('POST', `/api/def-requests/${id}/clear`, { observation: 'Dégagé' });
    expect(cleared.json().observation).toBe('Dégagé');
    expect(
      (await call('POST', '/api/def-requests/99999/clear', { observation: 'x' })).statusCode,
    ).toBe(404);
    expect((await call('GET', '/api/def-requests')).json()).toHaveLength(1);
    expect((await call('DELETE', `/api/def-requests/${id}`)).statusCode).toBe(204);
  });
});
