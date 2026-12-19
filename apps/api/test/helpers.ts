import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app';
import type { Config } from '../src/config/env';
import type { Db } from '../src/db/client';
import * as schema from '../src/db/schema';
import { userService } from '../src/modules/user/user.service';

export const TEST_PASSWORD = 'correct-horse-battery';

const config: Config = {
  DATABASE_URL: 'unused-in-tests',
  SESSION_SECRET: 'x'.repeat(40),
  PORT: 0,
  NODE_ENV: 'test',
  COOKIE_SECURE: false,
  LOGIN_RATE_LIMIT: 1000,
};

export interface TestContext {
  app: FastifyInstance;
  db: Db;
  close: () => Promise<void>;
}

/** A fresh in-memory Postgres with the real migrations applied. */
export async function createTestContext(): Promise<TestContext> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: './drizzle' });
  const app = await buildApp({ db, config });
  await app.ready();
  return {
    app,
    db,
    close: async () => {
      await app.close();
      await client.close();
    },
  };
}

export interface Session {
  cookie: string;
  userId: number;
}

/** Creates a user directly in the DB and logs in through the real endpoint. */
export async function signIn(
  { app, db }: TestContext,
  employeeNumber: string,
  role: 'admin' | 'normal' = 'normal',
): Promise<Session> {
  const user = await userService.create(db, {
    employeeNumber,
    username: `user-${employeeNumber}`,
    password: TEST_PASSWORD,
    role,
  });
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/login',
    payload: { employeeNumber, password: TEST_PASSWORD },
  });
  const setCookie = res.cookies[0];
  if (!setCookie) throw new Error(`Login failed: ${res.statusCode} ${res.body}`);
  return { cookie: `${setCookie.name}=${setCookie.value}`, userId: user.id };
}

export const asUser = (session: Session) => ({ cookie: session.cookie });
