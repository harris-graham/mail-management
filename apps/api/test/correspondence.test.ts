import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { asUser, createTestContext, type Session, signIn, type TestContext } from './helpers';

describe('correspondences', () => {
  let ctx: TestContext;
  let session: Session;
  let categoryId: number;

  beforeAll(async () => {
    ctx = await createTestContext();
    session = await signIn(ctx, '200001');
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/categories',
      headers: asUser(session),
      payload: { name: 'Lettre' },
    });
    categoryId = res.json().id;
  });
  afterAll(() => ctx.close());

  const payload = (overrides: Record<string, unknown> = {}) => ({
    createdOn: '2026-03-10',
    receivedOn: '2026-03-12',
    ministry: 'Finances',
    service: 'Budget',
    categoryId,
    analysis: 'Demande de crédit',
    transmittalSlip: 'B-001',
    ...overrides,
  });

  const call = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, body?: unknown) =>
    ctx.app.inject({ method, url, headers: asUser(session), payload: body as object | undefined });

  const create = async (overrides: Record<string, unknown> = {}) =>
    (await call('POST', '/api/correspondences', payload(overrides))).json();

  it('creates a pending correspondence stamped with the acting user', async () => {
    const res = await call('POST', '/api/correspondences', payload());
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({
      status: 'pending',
      categoryName: 'Lettre',
      userId: session.userId,
      decisionOn: null,
    });
  });

  it('rejects invalid input and unknown categories', async () => {
    const bad = await call('POST', '/api/correspondences', payload({ receivedOn: 'yesterday' }));
    expect(bad.statusCode).toBe(400);
    const unknown = await call('POST', '/api/correspondences', payload({ categoryId: 9999 }));
    expect(unknown.statusCode).toBe(400);
    expect(unknown.json().code).toBe('BAD_REQUEST');
  });

  it('approves a pending correspondence once, then refuses a second decision', async () => {
    const { id } = await create();
    const decision = { decisionOn: '2026-03-20', approvedProject: 'Projet A' };
    const first = await call('POST', `/api/correspondences/${id}/approve`, decision);
    expect(first.statusCode).toBe(200);
    expect(first.json()).toMatchObject({
      status: 'approved',
      decisionOn: '2026-03-20',
      approvedProject: 'Projet A',
    });

    const second = await call('POST', `/api/correspondences/${id}/approve`, decision);
    expect(second.statusCode).toBe(409);
    const reject = await call('POST', `/api/correspondences/${id}/reject`, {});
    expect(reject.statusCode).toBe(409);
  });

  it('rejects a correspondence and keeps the optional observation', async () => {
    const { id } = await create();
    const res = await call('POST', `/api/correspondences/${id}/reject`, {
      observation: 'Incomplet',
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ status: 'rejected', observation: 'Incomplet' });
  });

  it('restores a decided correspondence to pending and clears the decision', async () => {
    const { id } = await create();
    await call('POST', `/api/correspondences/${id}/approve`, {
      decisionOn: '2026-03-20',
      approvedProject: 'Projet A',
    });
    const restored = await call('POST', `/api/correspondences/${id}/restore`);
    expect(restored.statusCode).toBe(200);
    expect(restored.json()).toMatchObject({
      status: 'pending',
      decisionOn: null,
      approvedProject: null,
      observation: null,
    });
    const again = await call('POST', `/api/correspondences/${id}/restore`);
    expect(again.statusCode).toBe(409);
  });

  it('returns 404 for unknown ids on every mutation', async () => {
    for (const [method, url, body] of [
      ['PUT', '/api/correspondences/99999', payload()],
      [
        'POST',
        '/api/correspondences/99999/approve',
        { decisionOn: '2026-01-01', approvedProject: 'x' },
      ],
      ['POST', '/api/correspondences/99999/reject', {}],
      ['POST', '/api/correspondences/99999/restore', undefined],
      ['DELETE', '/api/correspondences/99999', undefined],
    ] as const) {
      const res = await call(method, url, body);
      expect(res.statusCode, `${method} ${url}`).toBe(404);
    }
  });

  it('updates and deletes', async () => {
    const { id } = await create();
    const updated = await call('PUT', `/api/correspondences/${id}`, payload({ ministry: 'Santé' }));
    expect(updated.json().ministry).toBe('Santé');
    expect((await call('DELETE', `/api/correspondences/${id}`)).statusCode).toBe(204);
    expect((await call('DELETE', `/api/correspondences/${id}`)).statusCode).toBe(404);
  });

  it('filters by year and by status, and lists the years that have data', async () => {
    await create({ receivedOn: '2024-06-01', createdOn: '2024-06-01' });
    const decided = await create({ receivedOn: '2025-02-01', createdOn: '2025-02-01' });
    await call('POST', `/api/correspondences/${decided.id}/reject`, {});

    const y2024 = (await call('GET', '/api/correspondences?year=2024')).json();
    expect(y2024.length).toBeGreaterThan(0);
    expect(y2024.every((c: { receivedOn: string }) => c.receivedOn.startsWith('2024'))).toBe(true);

    const archive = (await call('GET', '/api/correspondences?status=decided')).json();
    expect(archive.every((c: { status: string }) => c.status !== 'pending')).toBe(true);
    expect(archive.some((c: { id: number }) => c.id === decided.id)).toBe(true);

    const years = (await call('GET', '/api/correspondences/years')).json();
    expect(years).toEqual([...years].sort((a, b) => b - a));
    expect(years).toEqual(expect.arrayContaining([2024, 2025, 2026]));
  });

  it('returns list newest first', async () => {
    const list = (await call('GET', '/api/correspondences')).json();
    const dates = list.map((c: { receivedOn: string }) => c.receivedOn);
    expect(dates).toEqual([...dates].sort().reverse());
  });
});
