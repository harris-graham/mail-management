import type { FastifyInstance } from 'fastify';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';
import {
  AppError,
  PG_FOREIGN_KEY_VIOLATION,
  PG_RESTRICT_VIOLATION,
  PG_UNIQUE_VIOLATION,
  pgErrorCode,
} from '../lib/errors';

/** Every failure leaves the API as `{ code, message }`, so no request can hang or leak internals. */
export function registerErrorHandler(
  app: FastifyInstance,
  options: { spaFallback: boolean },
): void {
  app.setNotFoundHandler((request, reply) => {
    // Client-side routes (e.g. /correspondences) are served the SPA shell; unknown API paths stay 404.
    if (options.spaFallback && request.method === 'GET' && !request.url.startsWith('/api/')) {
      return reply.sendFile('index.html');
    }
    return reply.status(404).send({ code: 'NOT_FOUND', message: 'Ressource introuvable' });
  });

  app.setErrorHandler((err, request, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({ code: err.code, message: err.message });
    }
    if (hasZodFastifySchemaValidationErrors(err)) {
      return reply.status(400).send({ code: 'VALIDATION_ERROR', message: 'Données invalides' });
    }
    const pgCode = pgErrorCode(err);
    if (pgCode === PG_UNIQUE_VIOLATION) {
      return reply.status(409).send({ code: 'CONFLICT', message: 'Cet élément existe déjà' });
    }
    if (pgCode === PG_FOREIGN_KEY_VIOLATION || pgCode === PG_RESTRICT_VIOLATION) {
      return reply
        .status(409)
        .send({ code: 'CONFLICT', message: 'Opération impossible : élément référencé ailleurs' });
    }
    const status = (err as { statusCode?: number }).statusCode;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return reply.status(status).send({ code: 'BAD_REQUEST', message: 'Requête invalide' });
    }
    request.log.error(err);
    return reply.status(500).send({ code: 'INTERNAL', message: 'Erreur interne du serveur' });
  });
}
