import { timingSafeEqual } from 'node:crypto';
import {
  addressInputSchema,
  addressListSchema,
  addressSchema,
  evalTokenRequestSchema,
  evalTokenResponseSchema,
  internalTokenSchema,
  loginRequestSchema,
  profileSchema,
  profileUpdateSchema,
  registerRequestSchema,
  serviceTokenRequestSchema,
  sessionSchema,
  tokenExchangeRequestSchema,
} from '@twiggy/contracts';
import {
  AppError,
  bearerFrom,
  currentUser,
  type Principal,
  type Server,
  userThemselves,
} from '@twiggy/service-kit';
import { z } from 'zod';
import type { Accounts } from '../application/accounts.ts';
import type { Profiles } from '../application/profiles.ts';

const INTERNAL_TTL_SECONDS = 60;

export interface Dependencies {
  accounts: Accounts;
  profiles: Profiles;
  sign: (principal: Principal, ttlSeconds: number) => Promise<string>;
  serviceSecrets: Record<string, string>;
}

export function registerRoutes(
  app: Server,
  { accounts, profiles, sign, serviceSecrets }: Dependencies,
) {
  const open = { public: true };
  const secured = [{ bearer: [] }];

  app.post(
    '/v1/eval/token',
    {
      config: open,
      schema: { body: evalTokenRequestSchema, response: { 200: evalTokenResponseSchema } },
    },
    async (request) => ({ token: (await accounts.createEvaluationUser(request.body)).token }),
  );

  app.post(
    '/v1/auth/register',
    { config: open, schema: { body: registerRequestSchema, response: { 201: sessionSchema } } },
    async (request, reply) => reply.status(201).send(await accounts.register(request.body)),
  );

  app.post(
    '/v1/auth/login',
    { config: open, schema: { body: loginRequestSchema, response: { 200: sessionSchema } } },
    async (request) => accounts.login(request.body.email, request.body.password),
  );

  // Takes the user's own token, not an internal one, because that is what gets revoked.
  app.post('/v1/auth/logout', { config: open }, async (request, reply) => {
    await accounts.revoke(bearerFrom(request.headers.authorization));
    return reply.status(204).send();
  });

  app.post(
    '/v1/internal/tokens/exchange',
    {
      config: open,
      schema: { body: tokenExchangeRequestSchema, response: { 200: internalTokenSchema } },
    },
    async (request) => {
      const { token, audience } = request.body;
      const { userId, assistant } = await accounts.userForToken(token);
      if (assistant && audience !== 'mcp') {
        throw new AppError('UNAUTHENTICATED', 'This token only works with the MCP server');
      }
      const jwt = await sign({ kind: 'user', userId, assistant }, INTERNAL_TTL_SECONDS);
      return { jwt, expires_in: INTERNAL_TTL_SECONDS };
    },
  );

  app.post(
    '/v1/internal/tokens/service',
    {
      config: open,
      schema: { body: serviceTokenRequestSchema, response: { 200: internalTokenSchema } },
    },
    async (request) => {
      const { service, secret } = request.body;
      const expected = serviceSecrets[service];
      if (!expected || !sameSecret(expected, secret)) {
        throw new AppError('UNAUTHENTICATED', 'Unknown service credentials');
      }
      const jwt = await sign({ kind: 'service', service }, INTERNAL_TTL_SECONDS);
      return { jwt, expires_in: INTERNAL_TTL_SECONDS };
    },
  );

  app.post(
    '/v1/profile/assistant-token',
    { schema: { security: secured, response: { 201: sessionSchema } } },
    async (request, reply) =>
      reply.status(201).send(await accounts.issueAssistantToken(userThemselves(request))),
  );

  app.delete(
    '/v1/profile/assistant-token',
    { schema: { security: secured } },
    async (request, reply) => {
      await accounts.revokeAssistantTokens(userThemselves(request));
      return reply.status(204).send();
    },
  );

  app.get(
    '/v1/profile',
    { schema: { security: secured, response: { 200: profileSchema } } },
    async (request) => profiles.read(currentUser(request)),
  );

  app.patch(
    '/v1/profile',
    {
      schema: { security: secured, body: profileUpdateSchema, response: { 200: profileSchema } },
    },
    async (request) => profiles.update(currentUser(request), request.body),
  );

  app.get(
    '/v1/addresses',
    { schema: { security: secured, response: { 200: addressListSchema } } },
    async (request) => ({ addresses: await profiles.listAddresses(currentUser(request)) }),
  );

  app.post(
    '/v1/addresses',
    {
      schema: { security: secured, body: addressInputSchema, response: { 201: addressSchema } },
    },
    async (request, reply) =>
      reply.status(201).send(await profiles.addAddress(currentUser(request), request.body)),
  );

  app.delete(
    '/v1/addresses/:id',
    { schema: { security: secured, params: z.object({ id: z.uuid() }) } },
    async (request, reply) => {
      await profiles.removeAddress(currentUser(request), request.params.id);
      return reply.status(204).send();
    },
  );
}

function sameSecret(expected: string, given: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}
