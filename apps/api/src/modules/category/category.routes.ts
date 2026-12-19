import { categoryInputSchema, categorySchema, idParamSchema } from '@mail/shared';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requireAuth } from '../../plugins/auth';
import { categoryService } from './category.service';

export const categoryRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('onRequest', requireAuth);

  app.get('/', { schema: { response: { 200: z.array(categorySchema) } } }, () =>
    categoryService.list(app.db),
  );

  app.post(
    '/',
    { schema: { body: categoryInputSchema, response: { 201: categorySchema } } },
    async (request, reply) => {
      const category = await categoryService.create(app.db, request.body);
      return reply.status(201).send(category);
    },
  );

  app.put(
    '/:id',
    {
      schema: {
        params: idParamSchema,
        body: categoryInputSchema,
        response: { 200: categorySchema },
      },
    },
    (request) => categoryService.update(app.db, request.params.id, request.body),
  );

  app.delete('/:id', { schema: { params: idParamSchema } }, async (request, reply) => {
    await categoryService.remove(app.db, request.params.id);
    return reply.status(204).send();
  });
};
