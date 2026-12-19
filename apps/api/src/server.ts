import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildApp } from './app';
import { loadConfig } from './config/env';
import { connect } from './db/client';
import { purgeExpiredSessions } from './modules/auth/session.service';

const HOUR_MS = 60 * 60 * 1000;

const config = loadConfig();
const { db, close } = connect(config.DATABASE_URL);

// apps/api/{src,dist}/server.* -> apps/web/dist, whether run from source or from the build.
const webDist = fileURLToPath(new URL('../../web/dist', import.meta.url));
const app = await buildApp({ db, config, webDist: existsSync(webDist) ? webDist : undefined });

await purgeExpiredSessions(db);
const purgeTimer = setInterval(() => {
  purgeExpiredSessions(db).catch((err) => app.log.error(err));
}, HOUR_MS);
purgeTimer.unref();

async function shutdown() {
  clearInterval(purgeTimer);
  await app.close();
  await close();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

await app.listen({ port: config.PORT, host: '0.0.0.0' });
