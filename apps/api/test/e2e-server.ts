import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { buildApp } from '../src/app';
import * as schema from '../src/db/schema';
import { userService } from '../src/modules/user/user.service';

/**
 * A complete app for browser tests: real API + built web app on an in-memory Postgres,
 * seeded with one admin and one normal user. Started by Playwright; never used in production.
 */
const PORT = 5055;
const webDist = fileURLToPath(new URL('../../web/dist', import.meta.url));

const db = drizzle(new PGlite(), { schema });
await migrate(db, { migrationsFolder: './drizzle' });

await userService.create(db, {
  employeeNumber: '900001',
  username: 'Admin E2E',
  password: 'admin-e2e-pass',
  role: 'admin',
});
await userService.create(db, {
  employeeNumber: '900002',
  username: 'Normal E2E',
  password: 'normal-e2e-pass',
  role: 'normal',
});

const app = await buildApp({
  db,
  webDist,
  config: {
    DATABASE_URL: 'in-memory',
    SESSION_SECRET: 'e2e-secret-e2e-secret-e2e-secret-e2e-secret',
    PORT,
    NODE_ENV: 'test',
    COOKIE_SECURE: false,
    LOGIN_RATE_LIMIT: 1000,
  },
});
await app.listen({ port: PORT, host: '127.0.0.1' });
process.stdout.write(`e2e server ready on ${PORT}\n`);
