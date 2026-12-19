import {
  approveSchema,
  correspondenceInputSchema,
  correspondenceListQuerySchema,
  correspondenceSchema,
  idParamSchema,
  rejectSchema,
} from '@mail/shared';
import type { FastifyRequest } from 'fastify';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { currentUser, requireAuth } from '../../plugins/auth';
import { correspondenceService as service } from './correspondence.service';

const one = { 200: correspondenceSchema };

export const correspondenceRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('onRequest', requireAuth);
  const userId = (request: FastifyRequest) => currentUser(request).id;

  app.get(
    '/',
    {
      schema: {
        querystring: correspondenceListQuerySchema,
        response: { 200: z.array(correspondenceSchema) },
      },
    },
    (request) => service.list(app.db, request.query),
  );

  app.get('/years', { schema: { response: { 200: z.array(z.number().int()) } } }, () =>
    service.years(app.db),
  );

  app.post(
    '/',
    { schema: { body: correspondenceInputSchema, response: { 201: correspondenceSchema } } },
    async (request, reply) => {
      const created = await service.create(app.db, request.body, userId(request));
      return reply.status(201).send(created);
    },
  );

  app.put(
    '/:id',
    { schema: { params: idParamSchema, body: correspondenceInputSchema, response: one } },
    (request) => service.update(app.db, request.params.id, request.body, userId(request)),
  );

  app.post(
    '/:id/approve',
    { schema: { params: idParamSchema, body: approveSchema, response: one } },
    (request) => service.approve(app.db, request.params.id, request.body, userId(request)),
  );

  app.post(
    '/:id/reject',
    { schema: { params: idParamSchema, body: rejectSchema, response: one } },
    (request) => service.reject(app.db, request.params.id, request.body, userId(request)),
  );

  app.post('/:id/restore', { schema: { params: idParamSchema, response: one } }, (request) =>
    service.restore(app.db, request.params.id, userId(request)),
  );

  app.delete('/:id', { schema: { params: idParamSchema } }, async (request, reply) => {
    await service.remove(app.db, request.params.id);
    return reply.status(204).send();
  });
};
