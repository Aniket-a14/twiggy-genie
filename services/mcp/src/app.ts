import type { IncomingMessage } from 'node:http';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { type AuthInfo, createMcpHandler } from '@modelcontextprotocol/server';
import { internalTokenSchema } from '@twiggy/contracts';
import {
  AppError,
  type BaseConfig,
  bearerFrom,
  createServer,
  createServiceClient,
} from '@twiggy/service-kit';
import { buildMcpServer } from './tools.ts';

export interface McpConfig extends BaseConfig {
  IDENTITY_URL: string;
  CATALOG_URL: string;
  CART_URL: string;
  ORDER_URL: string;
}

export async function buildMcp(config: McpConfig) {
  const app = await createServer({ name: 'mcp', config });
  const identity = createServiceClient('identity', config.IDENTITY_URL);
  const services = {
    catalog: createServiceClient('catalog', config.CATALOG_URL),
    cart: createServiceClient('cart', config.CART_URL),
    order: createServiceClient('order', config.ORDER_URL),
  };

  // A fresh server per request: no sessions, so no user can ever see another's state.
  const handler = createMcpHandler(({ authInfo }) => {
    const extra = authInfo?.extra as { jwt: string; requestId: string } | undefined;
    if (!extra) throw new Error('Request reached MCP without authentication');
    return buildMcpServer(services, extra, (call) =>
      app.log.info({ ...call, request_id: extra.requestId }, 'tool call'),
    );
  });
  const serve = toNodeHandler(handler);

  app.route({
    method: ['GET', 'POST', 'DELETE'],
    url: '/mcp',
    config: { public: true },
    handler: async (request, reply) => {
      let jwt: string;
      let token: string;
      try {
        token = bearerFrom(request.headers.authorization);
        ({ jwt } = await identity('/v1/internal/tokens/exchange', {
          method: 'POST',
          body: { token, audience: 'mcp' },
          requestId: request.id,
          response: internalTokenSchema,
          idempotent: true,
        }));
      } catch (error) {
        // Plain Bearer: we do not offer OAuth, so we do not advertise it.
        if (error instanceof AppError && error.status === 401) {
          reply.header('www-authenticate', 'Bearer error="invalid_token"');
        }
        throw error;
      }
      reply.hijack();
      const raw = request.raw as IncomingMessage & { auth?: AuthInfo };
      raw.auth = {
        token,
        clientId: 'twiggy-user',
        scopes: [],
        extra: { jwt, requestId: request.id },
      };
      await serve(raw, reply.raw, request.body);
    },
  });

  app.addHook('onClose', async () => void (await handler.close()));
  return app;
}
