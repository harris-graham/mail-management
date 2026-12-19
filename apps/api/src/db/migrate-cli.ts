import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';
import { loadConfig } from '../config/env';

const config = loadConfig();
const pool = new pg.Pool({ connectionString: config.DATABASE_URL });

try {
  await migrate(drizzle(pool), { migrationsFolder: './drizzle' });
  process.stdout.write('Migrations applied.\n');
} finally {
  await pool.end();
}
