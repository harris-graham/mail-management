import { monthlyCountSchema, statsQuerySchema, statsSummarySchema } from '@mail/shared';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requireAuth } from '../../plugins/auth';
import { statsService } from './stats.service';

export const statsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('onRequest', requireAuth);

  app.get(
    '/summary',
    { schema: { querystring: statsQuerySchema, response: { 200: statsSummarySchema } } },
    (request) => statsService.summary(app.db, request.query.entity),
  );

  app.get(
    '/monthly',
    { schema: { querystring: statsQuerySchema, response: { 200: z.array(monthlyCountSchema) } } },
    (request) => statsService.monthly(app.db, request.query.entity),
  );
};
