import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { asUser, createTestContext, signIn, TEST_PASSWORD, type TestContext } from './helpers';

describe('authentication', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestContext();
  });
  afterAll(() => ctx.close());

  const login = (employeeNumber: string, password: string) =>
    ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { employeeNumber, password },
    });

  it('logs in with valid credentials and never returns the password hash', async () => {
    await signIn(ctx, '100001');
    const res = await login('100001', TEST_PASSWORD);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      id: expect.any(Number),
      employeeNumber: '100001',
      username: 'user-100001',
      role: 'normal',
    });
    expect(res.body).not.toContain('hash');
  });

  it('sets an httpOnly session cookie', async () => {
    const res = await login('100001', TEST_PASSWORD);
    expect(res.cookies[0]).toMatchObject({ name: 'sid', httpOnly: true, sameSite: 'Lax' });
  });

  it('rejects a wrong password and an unknown account identically', async () => {
    const wrong = await login('100001', 'not-the-password');
    const unknown = await login('999999', TEST_PASSWORD);
    expect(wrong.statusCode).toBe(401);
    expect(unknown.statusCode).toBe(401);
    expect(wrong.json()).toEqual(unknown.json());
  });

  it('rejects a malformed login body with 400', async () => {
    const res = await ctx.app.inject({ method: 'POST', url: '/api/auth/login', payload: {} });
    expect(res.statusCode).toBe(400);
    expect(res.json().code).toBe('VALIDATION_ERROR');
  });

  it('returns the current user on /me and 401 without a cookie', async () => {
    const session = await signIn(ctx, '100002');
    const ok = await ctx.app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: asUser(session),
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().employeeNumber).toBe('100002');

    const anonymous = await ctx.app.inject({ method: 'GET', url: '/api/auth/me' });
    expect(anonymous.statusCode).toBe(401);
  });

  it('rejects a forged or tampered cookie', async () => {
    const session = await signIn(ctx, '100003');
    const tampered = `${session.cookie}x`;
    const res = await ctx.app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { cookie: tampered },
    });
    expect(res.statusCode).toBe(401);
  });

  it('invalidates the session on logout', async () => {
    const session = await signIn(ctx, '100004');
    const out = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      headers: asUser(session),
    });
    expect(out.statusCode).toBe(200);
    const after = await ctx.app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: asUser(session),
    });
    expect(after.statusCode).toBe(401);
  });

  it('requires a session on every data route', async () => {
    const routes = [
      '/api/users',
      '/api/categories',
      '/api/correspondences',
      '/api/correspondences/years',
      '/api/consultations',
      '/api/def-requests',
      '/api/stats/summary?entity=correspondence',
      '/api/stats/monthly?entity=def',
    ];
    for (const url of routes) {
      const res = await ctx.app.inject({ method: 'GET', url });
      expect(res.statusCode, url).toBe(401);
    }
  });

  it('leaves the health check public', async () => {
    const res = await ctx.app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
  });
});
