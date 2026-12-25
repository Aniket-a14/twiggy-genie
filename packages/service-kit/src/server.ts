import { randomUUID } from 'node:crypto';
import swagger from '@fastify/swagger';
import type { ErrorBody } from '@twiggy/contracts';
import Fastify, { type FastifyError, type FastifyRequest } from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { AppError } from './app-error.ts';
import { bearerFrom, createVerifier } from './auth.ts';
import type { BaseConfig } from './config.ts';

declare module 'fastify' {
  interface FastifyContextConfig {
    /** Skips JWT verification for this route. */
    public?: boolean;
  }
}

export interface ServerOptions {
  name: string;
  config: BaseConfig;
  /** Throws when a dependency this service cannot work without is down. */
  checkHealth?: () => Promise<unknown>;
  healthDetails?: () => Record<string, unknown>;
}

const REQUEST_ID = /^[\w-]{8,64}$/;

export async function createServer({ name, config, checkHealth, healthDetails }: ServerOptions) {
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL,
      base: { service: name },
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          '*.password',
          '*.token',
          '*.jwt',
        ],
        censor: '[redacted]',
      },
      serializers: {
        req: (request) => ({ method: request.method, path: request.url?.split('?')[0] }),
      },
    },
    // Set only when a reverse proxy we control sits in front.
    trustProxy: process.env.TRUST_PROXY === 'true',
    genReqId: (request) => {
      const incoming = request.headers['x-request-id'];
      return typeof incoming === 'string' && REQUEST_ID.test(incoming) ? incoming : randomUUID();
    },
    requestIdLogLabel: 'request_id',
    bodyLimit: 256 * 1024,
    forceCloseConnections: true,
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  await app.register(swagger, {
    openapi: {
      info: { title: `Twiggy ${name}`, version: '0.1.0' },
      components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } } },
    },
    transform: jsonSchemaTransform,
  });

  const verify = await createVerifier(config.JWT_PUBLIC_KEY);
  app.decorateRequest('principal', null);
  app.addHook('onRequest', async (request, reply) => {
    reply.header('x-request-id', request.id);
    if (request.routeOptions.config.public || request.is404) return;
    request.principal = await verify(bearerFrom(request.headers.authorization));
  });

  app.setErrorHandler((error: FastifyError | AppError, request, reply) => {
    const known = toAppError(error);
    if (!known) request.log.error({ err: error }, 'unhandled error');
    const failure = known ?? new AppError('INTERNAL', 'Something went wrong on our side');
    return reply.status(failure.status).send(errorBody(failure, request));
  });
  app.setNotFoundHandler((request, reply) =>
    reply.status(404).send(errorBody(new AppError('NOT_FOUND', 'No such endpoint'), request)),
  );

  app.get('/health', { config: { public: true }, logLevel: 'silent' }, async (_request, reply) => {
    try {
      await checkHealth?.();
      return { service: name, status: 'ok', ...healthDetails?.() };
    } catch {
      return reply.status(503).send({ service: name, status: 'unavailable' });
    }
  });
  app.get('/openapi.json', { config: { public: true }, schema: { hide: true } }, async () =>
    app.swagger(),
  );
  return app;
}

export type Server = Awaited<ReturnType<typeof createServer>>;

function toAppError(error: FastifyError | AppError): AppError | undefined {
  if (error instanceof AppError) return error;
  if (isResponseSerializationError(error)) return undefined;
  if (hasZodFastifySchemaValidationErrors(error)) {
    return new AppError('VALIDATION_FAILED', 'The request is not valid', {
      issues: error.validation.map((issue) => ({
        path: issue.instancePath.replace(/^\//, '').replaceAll('/', '.'),
        message: issue.message,
      })),
    });
  }
  const status = (error as FastifyError).statusCode;
  if (status === 429) return new AppError('RATE_LIMITED', 'Too many requests, try again shortly');
  if (status && status >= 400 && status < 500) {
    return new AppError('VALIDATION_FAILED', 'The request could not be read');
  }
  return undefined;
}

function errorBody(error: AppError, request: FastifyRequest): ErrorBody {
  return {
    code: error.code,
    message: error.message,
    details: error.details,
    request_id: request.id,
  };
}

/** Starts listening and shuts down cleanly on the signals Docker sends. */
export async function start(app: Server, port: number, onClose?: () => Promise<unknown>) {
  if (onClose) app.addHook('onClose', async () => void (await onClose()));
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => void app.close().then(() => process.exit(0)));
  }
  await app.listen({ port, host: '0.0.0.0' });
}
