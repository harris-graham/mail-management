import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import type { Config } from './config/env';
import type { Db } from './db/client';
import { publicAuthRoutes, sessionRoutes } from './modules/auth/auth.routes';
import { categoryRoutes } from './modules/category/category.routes';
import { consultationRoutes } from './modules/consultation/consultation.routes';
import { correspondenceRoutes } from './modules/correspondence/correspondence.routes';
import { defRequestRoutes } from './modules/def-request/def-request.routes';
import { statsRoutes } from './modules/stats/stats.routes';
import { userRoutes } from './modules/user/user.routes';
import { registerErrorHandler } from './plugins/error-handler';

export interface AppOptions {
  db: Db;
  config: Config;
  /** Folder of the built web app. When set, the API also serves it. */
  webDist?: string;
}

export async function buildApp({ db, config, webDist }: AppOptions) {
  const app = Fastify({
    logger: config.NODE_ENV === 'test' ? false : { level: 'info' },
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.decorate('db', db);
  app.decorate('config', config);
  app.decorateRequest('user', null);
  registerErrorHandler(app, { spaFallback: webDist !== undefined });

  await app.register(helmet, {
    // The app is served over plain HTTP on the intranet: forcing HTTPS would break every asset.
    hsts: false,
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
  });
  await app.register(cookie, { secret: config.SESSION_SECRET });
  await app.register(rateLimit, { global: false });

  app.get('/api/health', () => ({ status: 'ok' as const }));

  await app.register(publicAuthRoutes, { prefix: '/api/auth' });
  await app.register(sessionRoutes, { prefix: '/api/auth' });
  await app.register(userRoutes, { prefix: '/api/users' });
  await app.register(categoryRoutes, { prefix: '/api/categories' });
  await app.register(correspondenceRoutes, { prefix: '/api/correspondences' });
  await app.register(consultationRoutes, { prefix: '/api/consultations' });
  await app.register(defRequestRoutes, { prefix: '/api/def-requests' });
  await app.register(statsRoutes, { prefix: '/api/stats' });

  if (webDist) await app.register(fastifyStatic, { root: webDist });

  return app;
}
