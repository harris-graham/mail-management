import { loginSchema, userSchema } from '@mail/shared';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { currentUser, requireAuth } from '../../plugins/auth';
import { login } from './auth.service';
import { endSession, SESSION_COOKIE, SESSION_TTL_MS } from './session.service';

export const publicAuthRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/login',
    {
      schema: { body: loginSchema, response: { 200: userSchema } },
      config: { rateLimit: { max: app.config.LOGIN_RATE_LIMIT, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const { token, user } = await login(app.db, request.body);
      reply.setCookie(SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: app.config.COOKIE_SECURE,
        path: '/',
        signed: true,
        maxAge: SESSION_TTL_MS / 1000,
      });
      return user;
    },
  );
};

export const sessionRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('onRequest', requireAuth);

  app.get('/me', { schema: { response: { 200: userSchema } } }, (request) => currentUser(request));

  app.post(
    '/logout',
    { schema: { response: { 200: z.object({ ok: z.literal(true) }) } } },
    async (request, reply) => {
      const cookie = request.unsignCookie(request.cookies[SESSION_COOKIE] ?? '');
      if (cookie.valid) await endSession(app.db, cookie.value);
      reply.clearCookie(SESSION_COOKIE, { path: '/' });
      return { ok: true as const };
    },
  );
};
