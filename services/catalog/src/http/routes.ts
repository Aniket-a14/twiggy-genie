import {
  dishIdSchema,
  dishSchema,
  menuRequestSchema,
  menuResponseSchema,
  profileSchema,
  quoteRequestSchema,
  quoteResponseSchema,
  restaurantIdSchema,
  searchRequestSchema,
  searchResponseSchema,
} from '@twiggy/contracts';
import {
  bearerFrom,
  currentUser,
  notFound,
  type Server,
  type ServiceClient,
} from '@twiggy/service-kit';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { menu } from '../application/menu.ts';
import { quote } from '../application/quote.ts';
import { search } from '../application/search.ts';
import { dishView } from '../application/views.ts';
import type { CatalogRepository } from '../infrastructure/repository.ts';

export interface Dependencies {
  repository: CatalogRepository;
  identity: ServiceClient;
  now: () => number;
}

/** Query strings arrive as text. These turn them into the typed request. */
const number = z.coerce.number().optional();
const list = z
  .string()
  .max(400)
  .transform((value) => value.split(',').filter(Boolean))
  .optional();
const dishFilterQuery = {
  max_price: number,
  min_spice: number,
  max_spice: number,
  exclude_allergens: list,
};
const searchQuery = z.object({
  query: z.string().optional(),
  cuisine: z.string().optional(),
  ...dishFilterQuery,
  max_total: number,
  max_eta_minutes: number,
  min_rating: number,
  include_closed: z.stringbool().optional(),
  limit: number,
});

export function registerRoutes(app: Server, { repository, identity, now }: Dependencies) {
  const security = [{ bearer: [] }];
  const profileOf = (request: FastifyRequest) => {
    currentUser(request);
    return identity('/v1/profile', {
      jwt: bearerFrom(request.headers.authorization),
      requestId: request.id,
      response: profileSchema,
    });
  };

  app.get(
    '/v1/restaurants',
    { schema: { security, querystring: searchQuery, response: { 200: searchResponseSchema } } },
    async (request) =>
      search(repository, await profileOf(request), searchRequestSchema.parse(request.query), now()),
  );

  app.get(
    '/v1/restaurants/:id/menu',
    {
      schema: {
        security,
        params: z.object({ id: restaurantIdSchema }),
        querystring: z.object(dishFilterQuery),
        response: { 200: menuResponseSchema },
      },
    },
    async (request) =>
      menu(
        repository,
        await profileOf(request),
        menuRequestSchema.parse({ ...request.query, restaurant_id: request.params.id }),
        now(),
      ),
  );

  app.get(
    '/v1/dishes/:id',
    {
      schema: { security, params: z.object({ id: dishIdSchema }), response: { 200: dishSchema } },
    },
    async (request) => {
      currentUser(request);
      const [dish] = await repository.dishesById([request.params.id]);
      if (!dish) throw notFound('Dish');
      return dishView(dish);
    },
  );

  app.post(
    '/v1/internal/quote',
    { schema: { security, body: quoteRequestSchema, response: { 200: quoteResponseSchema } } },
    async (request) => quote(repository, await profileOf(request), request.body.items, now()),
  );
}
