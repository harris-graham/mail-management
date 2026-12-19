import type { Role, User } from '@mail/shared';
import type { FastifyRequest, onRequestAsyncHookHandler } from 'fastify';
import { forbidden, unauthorized } from '../lib/errors';
import { resolveSession, SESSION_COOKIE } from '../modules/auth/session.service';

/** Reads the signed session cookie and sets `request.user`, or rejects with 401. */
export const requireAuth: onRequestAsyncHookHandler = async (request) => {
  const signed = request.cookies[SESSION_COOKIE];
  if (!signed) throw unauthorized();
  const cookie = request.unsignCookie(signed);
  if (!cookie.valid) throw unauthorized();
  const user = await resolveSession(request.server.db, cookie.value);
  if (!user) throw unauthorized();
  request.user = user;
};

/** The authenticated user. Only call from routes guarded by `requireAuth`. */
export function currentUser(request: FastifyRequest): User {
  if (!request.user) throw unauthorized();
  return request.user;
}

/** Must run after `requireAuth`. */
export const requireRole =
  (role: Role): onRequestAsyncHookHandler =>
  async (request) => {
    if (request.user?.role !== role) throw forbidden();
  };
