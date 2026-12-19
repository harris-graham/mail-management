import { createUserSchema, idParamSchema, updateUserSchema, userSchema } from '@mail/shared';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { currentUser, requireAuth, requireRole } from '../../plugins/auth';
import { userService } from './user.service';

export const userRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('onRequest', requireAuth);
  app.addHook('onRequest', requireRole('admin'));

  app.get('/', { schema: { response: { 200: z.array(userSchema) } } }, () =>
    userService.list(app.db),
  );

  app.post(
    '/',
    { schema: { body: createUserSchema, response: { 201: userSchema } } },
    async (request, reply) => {
      const user = await userService.create(app.db, request.body);
      return reply.status(201).send(user);
    },
  );

  app.put(
    '/:id',
    { schema: { params: idParamSchema, body: updateUserSchema, response: { 200: userSchema } } },
    (request) => userService.update(app.db, request.params.id, request.body),
  );

  app.delete('/:id', { schema: { params: idParamSchema } }, async (request, reply) => {
    await userService.remove(app.db, request.params.id, currentUser(request).id);
    return reply.status(204).send();
  });
};
