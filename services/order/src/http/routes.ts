import {
  advanceRequestSchema,
  approvalIdSchema,
  approvalListSchema,
  dueOrdersSchema,
  orderIdSchema,
  orderListSchema,
  orderSchema,
  placeOrderRequestSchema,
  previewResponseSchema,
} from '@twiggy/contracts';
import {
  bearerFrom,
  currentUser,
  isAssistant,
  requireService,
  type Server,
  userThemselves,
} from '@twiggy/service-kit';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Checkout } from '../application/checkout.ts';
import type { Orders } from '../application/orders.ts';
import type { EventBus } from '../infrastructure/events.ts';

const HEARTBEAT_MS = 15_000;

const contextOf = (request: FastifyRequest) => ({
  jwt: bearerFrom(request.headers.authorization),
  requestId: request.id,
});

export function registerRoutes(
  app: Server,
  { checkout, orders, events }: { checkout: Checkout; orders: Orders; events: EventBus },
) {
  const security = [{ bearer: [] }];
  const params = z.object({ id: orderIdSchema });

  app.post(
    '/v1/orders/preview',
    { schema: { security, response: { 200: previewResponseSchema } } },
    async (request) => checkout.preview(currentUser(request), contextOf(request)),
  );

  app.post(
    '/v1/orders',
    { schema: { security, body: placeOrderRequestSchema, response: { 201: orderSchema } } },
    async (request, reply) => {
      const userId = currentUser(request);
      const { confirmation_id: id, approve_high_value: approve } = request.body;
      const context = contextOf(request);
      const orderId = await checkout.place(userId, id, approve, context, isAssistant(request));
      return reply.status(201).send(await orders.get(userId, orderId));
    },
  );

  app.get(
    '/v1/orders/approvals',
    { schema: { security, response: { 200: approvalListSchema } } },
    async (request) => ({ approvals: await checkout.awaitingApproval(userThemselves(request)) }),
  );

  for (const [action, approval] of [
    ['approve', 'APPROVED'],
    ['reject', 'REJECTED'],
  ] as const) {
    app.post(
      `/v1/orders/approvals/:id/${action}`,
      { schema: { security, params: z.object({ id: approvalIdSchema }) } },
      async (request, reply) => {
        await checkout.answer(userThemselves(request), request.params.id, approval);
        return reply.status(204).send();
      },
    );
  }

  app.get(
    '/v1/orders',
    { schema: { security, response: { 200: orderListSchema } } },
    async (request) => ({ orders: await orders.list(currentUser(request)) }),
  );

  app.get(
    '/v1/orders/:id',
    { schema: { security, params, response: { 200: orderSchema } } },
    async (request) => orders.get(currentUser(request), request.params.id),
  );

  app.post(
    '/v1/orders/:id/cancel',
    { schema: { security, params, response: { 200: orderSchema } } },
    async (request) => orders.cancel(currentUser(request), request.params.id),
  );

  // Server-sent events: the signed-in user's own status changes.
  app.get('/v1/orders/events', { schema: { security } }, async (request, reply) => {
    const userId = currentUser(request);
    reply.hijack();
    reply.raw.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache, no-transform',
      'x-accel-buffering': 'no',
    });
    reply.raw.write(': connected\n\n');
    const unsubscribe = events.subscribe(userId, (event) => {
      reply.raw.write(`event: order\ndata: ${JSON.stringify(event)}\n\n`);
    });
    const heartbeat = setInterval(() => reply.raw.write(': ping\n\n'), HEARTBEAT_MS);
    request.raw.on('close', () => {
      clearInterval(heartbeat);
      unsubscribe();
    });
  });

  app.get(
    '/v1/internal/orders/due',
    {
      preHandler: requireService('delivery'),
      schema: {
        security,
        querystring: z.object({ older_than_seconds: z.coerce.number().int().min(0).max(3600) }),
        response: { 200: dueOrdersSchema },
      },
    },
    async (request) => ({ orders: await orders.due(request.query.older_than_seconds) }),
  );

  app.post(
    '/v1/internal/orders/:id/advance',
    {
      preHandler: requireService('delivery'),
      schema: { security, params, body: advanceRequestSchema },
    },
    async (request, reply) => {
      await orders.advance(request.params.id, request.body.from);
      return reply.status(204).send();
    },
  );
}
