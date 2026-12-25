import {
  addToCartRequestSchema,
  cartConsumeRequestSchema,
  cartLockRequestSchema,
  cartReleaseRequestSchema,
  cartSchema,
  cartSnapshotSchema,
} from '@twiggy/contracts';
import { bearerFrom, currentUser, requireService, type Server } from '@twiggy/service-kit';
import type { FastifyRequest } from 'fastify';
import type { Carts } from '../application/carts.ts';
import type { CartStore } from '../infrastructure/store.ts';

const contextOf = (request: FastifyRequest) => ({
  jwt: bearerFrom(request.headers.authorization),
  requestId: request.id,
});

export function registerRoutes(app: Server, carts: Carts, store: CartStore) {
  const security = [{ bearer: [] }];
  const response = { 200: cartSchema };

  app.get('/v1/cart', { schema: { security, response } }, async (request) =>
    carts.view(currentUser(request), contextOf(request)),
  );

  app.post(
    '/v1/cart/items',
    { schema: { security, body: addToCartRequestSchema, response } },
    async (request) => carts.add(currentUser(request), request.body, contextOf(request)),
  );

  app.delete('/v1/cart', { schema: { security, response } }, async (request) =>
    carts.clear(currentUser(request), contextOf(request)),
  );

  app.get(
    '/v1/internal/cart/snapshot',
    { schema: { security, response: { 200: cartSnapshotSchema } } },
    async (request) => carts.view(currentUser(request), contextOf(request)),
  );

  app.post(
    '/v1/internal/cart/lock',
    { schema: { security, body: cartLockRequestSchema } },
    async (request, reply) => {
      await store.lock(currentUser(request), request.body.version, request.body.lock_id);
      return reply.status(204).send();
    },
  );

  app.post(
    '/v1/internal/cart/release',
    { schema: { security, body: cartReleaseRequestSchema } },
    async (request, reply) => {
      await store.release(currentUser(request), request.body.lock_id);
      return reply.status(204).send();
    },
  );

  // Only the order service may name a user; it does so after the user's own request is over.
  app.post(
    '/v1/internal/cart/consume',
    {
      preHandler: requireService('order'),
      schema: { security, body: cartConsumeRequestSchema },
    },
    async (request, reply) => {
      await store.consume(request.body.user_id, request.body.version);
      return reply.status(204).send();
    },
  );
}
