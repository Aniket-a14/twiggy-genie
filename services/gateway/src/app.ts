/** The single public entry point: routing, rate limits and token exchange. No business rules. */
import replyFrom from '@fastify/reply-from';
import { internalTokenSchema } from '@twiggy/contracts';
import {
  AppError,
  type BaseConfig,
  bearerFrom,
  createServer,
  createServiceClient,
} from '@twiggy/service-kit';
import type { FastifyReply, FastifyRequest, HTTPMethods } from 'fastify';
import { Redis } from 'ioredis';
import { rateLimit } from './rate-limit.ts';

export interface GatewayConfig extends BaseConfig {
  REDIS_URL: string;
  IDENTITY_URL: string;
  CATALOG_URL: string;
  CART_URL: string;
  ORDER_URL: string;
  MCP_URL: string;
  AGENT_URL: string;
  EVAL_TOKENS_PER_MINUTE: number;
}

const METHODS: HTTPMethods[] = ['GET', 'POST', 'PATCH', 'DELETE'];
const open = { public: true };

export async function buildGateway(config: GatewayConfig) {
  const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: 1 });
  redis.on('error', () => undefined);
  const upstreams = {
    identity: config.IDENTITY_URL,
    catalog: config.CATALOG_URL,
    cart: config.CART_URL,
    order: config.ORDER_URL,
    mcp: config.MCP_URL,
    agent: config.AGENT_URL,
  };
  const app = await createServer({
    name: 'gateway',
    config,
    healthDetails: () => ({ upstreams: Object.keys(upstreams) }),
  });
  await app.register(replyFrom, {
    // Order event and chat streams stay open longer than an ordinary request.
    undici: { bodyTimeout: 0, headersTimeout: 60_000 },
    disableRequestLogging: true,
  });
  const identity = createServiceClient('identity', config.IDENTITY_URL);

  function forward(reply: FastifyReply, url: string, authorization?: string) {
    const [, query] = reply.request.url.split('?');
    return reply.from(query ? `${url}?${query}` : url, {
      rewriteRequestHeaders: (request, headers) => ({
        ...headers,
        'x-request-id': request.id as string,
        ...(authorization && { authorization }),
      }),
      onError: (failed) => {
        failed.status(503).send({
          code: 'UPSTREAM_UNAVAILABLE',
          message: 'A required service is unavailable, try again shortly',
          details: {},
          request_id: failed.request.id,
        });
      },
    });
  }

  /** Swaps the user's token for a short-lived internal one before forwarding. */
  async function internalAuth(request: FastifyRequest): Promise<string> {
    const token = bearerFrom(request.headers.authorization);
    const { jwt } = await identity('/v1/internal/tokens/exchange', {
      method: 'POST',
      body: { token },
      requestId: request.id,
      response: internalTokenSchema,
      idempotent: true,
    });
    return `Bearer ${jwt}`;
  }

  // Someone opening the address in a browser should learn what it is, not see an error.
  app.get('/', { config: open }, async () => ({
    service: 'Twiggy API',
    note: 'This address is the API for Twiggy food ordering. It has no web pages.',
    endpoints: {
      health: 'GET /health',
      evaluation_token: 'POST /api/eval/token with { diet, allergens, city, budget }',
      mcp: 'POST /mcp with Authorization: Bearer <token>',
    },
  }));

  app.post(
    '/api/eval/token',
    { config: open, onRequest: rateLimit(redis, 'eval', config.EVAL_TOKENS_PER_MINUTE) },
    (_request, reply) => forward(reply, `${upstreams.identity}/v1/eval/token`),
  );

  for (const action of ['register', 'login', 'logout']) {
    app.post(
      `/api/auth/${action}`,
      { config: open, onRequest: rateLimit(redis, 'auth', 20) },
      (_request, reply) => forward(reply, `${upstreams.identity}/v1/auth/${action}`),
    );
  }

  /** `/api/<path>` maps to the same `/v1/<path>` of the service that owns it. */
  const authenticated: [string, string][] = [
    ['/api/profile', upstreams.identity],
    ['/api/addresses', upstreams.identity],
    ['/api/restaurants', upstreams.catalog],
    ['/api/dishes', upstreams.catalog],
    ['/api/cart', upstreams.cart],
    ['/api/orders', upstreams.order],
  ];
  const apiLimit = rateLimit(redis, 'api', 600);
  for (const [prefix, upstream] of authenticated) {
    for (const url of [prefix, `${prefix}/*`]) {
      app.route({
        method: METHODS,
        url,
        config: open,
        onRequest: apiLimit,
        handler: async (request, reply) => {
          const path = (request.url.split('?')[0] as string).replace(/^\/api/, '/v1');
          // Internal endpoints are never reachable from outside.
          if (path.includes('/internal') || path.includes('..')) {
            throw new AppError('NOT_FOUND', 'No such endpoint');
          }
          return forward(reply, `${upstream}${path}`, await internalAuth(request));
        },
      });
    }
  }

  // MCP and the agent check the user's own token themselves.
  app.route({
    method: ['GET', 'POST', 'DELETE'],
    url: '/mcp',
    config: open,
    onRequest: apiLimit,
    handler: (_request, reply) => forward(reply, `${upstreams.mcp}/mcp`),
  });
  const chatLimit = rateLimit(redis, 'agent', 60);
  app.route({
    method: METHODS,
    url: '/agent/*',
    config: open,
    onRequest: chatLimit,
    handler: (request, reply) => {
      const path = (request.url.split('?')[0] as string).replace(/^\/agent/, '/v1');
      if (path.includes('..')) throw new AppError('NOT_FOUND', 'No such endpoint');
      return forward(reply, `${upstreams.agent}${path}`);
    },
  });

  app.addHook('onClose', async () => redis.disconnect());
  return app;
}
