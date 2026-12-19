import {
  consultationInputSchema,
  consultationSchema,
  idParamSchema,
  yearQuerySchema,
} from '@mail/shared';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { currentUser, requireAuth } from '../../plugins/auth';
import { consultationService as service } from './consultation.service';

export const consultationRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('onRequest', requireAuth);

  app.get(
    '/',
    { schema: { querystring: yearQuerySchema, response: { 200: z.array(consultationSchema) } } },
    (request) => service.list(app.db, request.query.year),
  );

  app.get('/years', { schema: { response: { 200: z.array(z.number().int()) } } }, () =>
    service.years(app.db),
  );

  app.post(
    '/',
    { schema: { body: consultationInputSchema, response: { 201: consultationSchema } } },
    async (request, reply) => {
      const created = await service.create(app.db, request.body, currentUser(request).id);
      return reply.status(201).send(created);
    },
  );

  app.put(
    '/:id',
    {
      schema: {
        params: idParamSchema,
        body: consultationInputSchema,
        response: { 200: consultationSchema },
      },
    },
    (request) => service.update(app.db, request.params.id, request.body, currentUser(request).id),
  );

  app.delete('/:id', { schema: { params: idParamSchema } }, async (request, reply) => {
    await service.remove(app.db, request.params.id);
    return reply.status(204).send();
  });
};
