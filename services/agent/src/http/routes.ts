import {
  type ChatEvent,
  chatRequestSchema,
  conversationListSchema,
  conversationSchema,
  internalTokenSchema,
  orderListSchema,
  profileSchema,
  suggestionsSchema,
} from '@twiggy/contracts';
import {
  AppError,
  bearerFrom,
  type Server,
  type ServiceClient,
  type Verifier,
} from '@twiggy/service-kit';
import type { LanguageModel } from 'ai';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { suggest } from '../application/suggest.ts';
import { runTurn } from '../application/turn.ts';
import { usualOrders } from '../domain/memory.ts';
import { describeTime, systemPrompt } from '../domain/prompt.ts';
import { describeOutside, mealTime } from '../domain/suggestions.ts';
import type { ConversationStore } from '../infrastructure/store.ts';
import { connectToolBox } from '../infrastructure/toolbox.ts';
import type { ReadWeather } from '../infrastructure/weather.ts';

export interface AgentDependencies {
  store: ConversationStore;
  identity: ServiceClient;
  /** Read only, for past orders. Anything that changes an order goes through MCP. */
  orders: ServiceClient;
  verify: Verifier;
  model: LanguageModel | undefined;
  mcpUrl: string;
  fixedClock: string | undefined;
  weather: ReadWeather;
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const byId = z.object({ id: z.uuid() });
const config = { public: true };

export function registerRoutes(app: Server, dependencies: AgentDependencies) {
  const { store, identity, orders, verify } = dependencies;
  const busy = new Set<string>();

  /** Genie takes the user's own token, because it has to act as that user over MCP. */
  async function signIn(request: FastifyRequest) {
    const token = bearerFrom(request.headers.authorization);
    const { jwt } = await identity('/v1/internal/tokens/exchange', {
      method: 'POST',
      body: { token },
      requestId: request.id,
      response: internalTokenSchema,
      idempotent: true,
    });
    const principal = await verify(jwt);
    if (principal.kind !== 'user') throw new AppError('UNAUTHENTICATED', 'A user is required');
    return { token, jwt, userId: principal.userId };
  }

  /** Genie can answer without a memory, so a failure here is logged and passed over. */
  async function pastOrders(jwt: string, request: FastifyRequest) {
    try {
      const found = await orders('/v1/orders', {
        jwt,
        requestId: request.id,
        response: orderListSchema,
      });
      return found.orders;
    } catch (error) {
      request.log.warn({ err: error }, 'past orders could not be read');
      return [];
    }
  }

  /** The real time of day, even where the clock for opening hours is fixed. */
  const mealNow = () => mealTime(new Date(Date.now() + IST_OFFSET_MS).getUTCHours());

  app.get(
    '/v1/suggestions',
    { config, schema: { response: { 200: suggestionsSchema } } },
    async (request) => {
      const user = await signIn(request);
      const profile = await identity('/v1/profile', {
        jwt: user.jwt,
        requestId: request.id,
        response: profileSchema,
      });
      const weather = await dependencies.weather(profile.delivery_location);
      const { toolbox, close } = await connectToolBox(dependencies.mcpUrl, user.token, request.id);
      try {
        const { city, budget } = profile;
        return await suggest(toolbox, { city, budget, meal: mealNow(), weather });
      } finally {
        await close().catch(() => undefined);
      }
    },
  );

  app.post('/v1/chat', { config, schema: { body: chatRequestSchema } }, async (request, reply) => {
    const user = await signIn(request);
    const { conversation_id: existing, message, action } = request.body;
    if (existing) await store.assertOwned(user.userId, existing);
    const profile = await identity('/v1/profile', {
      jwt: user.jwt,
      requestId: request.id,
      response: profileSchema,
    });
    const past = await pastOrders(user.jwt, request);
    const weather = await dependencies.weather(profile.delivery_location);
    const conversationId = existing ?? (await store.create(user.userId, message));
    if (busy.has(conversationId)) {
      throw new AppError('CONVERSATION_BUSY', 'Genie is still answering your last message');
    }

    busy.add(conversationId);
    try {
      const { toolbox, close } = await connectToolBox(dependencies.mcpUrl, user.token, request.id);
      reply.hijack();
      reply.raw.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache, no-transform',
        'x-accel-buffering': 'no',
        'x-request-id': request.id,
      });
      // A closed connection must not stop a turn half way, so writes are simply dropped.
      const emit = (event: ChatEvent) => {
        if (!reply.raw.destroyed) reply.raw.write(`data: ${JSON.stringify(event)}\n\n`);
      };
      const log = (error: unknown, what: string) => request.log.error({ err: error }, what);
      try {
        emit({ type: 'conversation', conversation_id: conversationId });
        const usage = await runTurn(
          {
            conversationId,
            systemPrompt: systemPrompt(
              profile,
              describeTime(new Date(), dependencies.fixedClock),
              usualOrders(past),
              describeOutside(mealNow(), profile.city, weather),
            ),
            pastOrders: past,
            model: dependencies.model,
            toolbox,
            store,
            emit,
            log,
            profile: {
              allergens: [...profile.allergens, ...profile.unverifiable_allergens],
              budget: profile.budget,
            },
            withheld: (reason) => request.log.info({ reason }, 'held back part of a reply'),
          },
          { message, action },
        );
        emit({ type: 'done', usage });
      } catch (error) {
        log(error, 'chat failed');
        emit({ type: 'error', message: 'Something went wrong on our side. Please try again.' });
      } finally {
        reply.raw.end();
        await close().catch(() => undefined);
      }
    } finally {
      busy.delete(conversationId);
    }
  });

  app.get(
    '/v1/conversations',
    { config, schema: { response: { 200: conversationListSchema } } },
    async (request) => ({ conversations: await store.list((await signIn(request)).userId) }),
  );

  app.get(
    '/v1/conversations/:id',
    { config, schema: { params: byId, response: { 200: conversationSchema } } },
    async (request) => store.read((await signIn(request)).userId, request.params.id),
  );

  app.delete(
    '/v1/conversations/:id',
    { config, schema: { params: byId } },
    async (request, reply) => {
      await store.remove((await signIn(request)).userId, request.params.id);
      return reply.status(204).send();
    },
  );
}
