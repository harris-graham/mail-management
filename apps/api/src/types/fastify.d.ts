import type { User } from '@mail/shared';
import type { Config } from '../config/env';
import type { Db } from '../db/client';

declare module 'fastify' {
  interface FastifyInstance {
    db: Db;
    config: Config;
  }
  interface FastifyRequest {
    /** Set by `requireAuth`; null on public routes. */
    user: User | null;
  }
}
