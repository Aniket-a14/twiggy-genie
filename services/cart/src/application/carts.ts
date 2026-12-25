import {
  type AddToCartRequest,
  type CartSnapshot,
  profileSchema,
  quoteResponseSchema,
  toPaise,
  toRupees,
} from '@twiggy/contracts';
import { AppError, type CallContext, notFound, type ServiceClient } from '@twiggy/service-kit';
import {
  type CartLine,
  type CartStore,
  isLocked,
  type StoredCart,
} from '../infrastructure/store.ts';
import { budgetReason, cartView, emptyCart, overBudget, spendingLimit } from './view.ts';

export const MAX_QUANTITY = 50;
/** The most lines a quote accepts. */
export const MAX_LINES = 30;
export const WRITE_ATTEMPTS = 3;

export interface Dependencies {
  store: CartStore;
  catalog: ServiceClient;
  identity: ServiceClient;
}

export const quoteOf = (catalog: ServiceClient) => (lines: CartLine[], context: CallContext) =>
  catalog('/v1/internal/quote', {
    ...context,
    method: 'POST',
    body: {
      items: lines.map(({ dish_id, quantity, eater }) => ({
        dish_id,
        quantity,
        ...(eater && { rules: eater.rules }),
      })),
    },
    response: quoteResponseSchema,
    idempotent: true,
  });

export function createCarts({ store, catalog, identity }: Dependencies) {
  const quote = quoteOf(catalog);

  async function view(userId: string, context: CallContext): Promise<CartSnapshot> {
    const stored = await store.load(userId);
    if (stored.lines.length === 0) {
      const profile = await identity('/v1/profile', { ...context, response: profileSchema });
      return emptyCart(stored.version, profile.version);
    }
    return cartView(stored, await quote(stored.lines, context));
  }

  /** The cart as it would be after the request, after every rule has passed. */
  async function plan(stored: StoredCart, request: AddToCartRequest, context: CallContext) {
    const kept = request.replace_cart ? [] : stored.lines;
    // Only the owner's own lines are changed here; a friend may have added the same dish.
    const own = (line: CartLine) => !line.eater && line.dish_id === request.dish_id;
    const current = kept.find(own)?.quantity ?? 0;
    const quantity = request.mode === 'set' ? request.quantity : current + request.quantity;
    if (request.mode === 'add' && request.quantity === 0) {
      throw new AppError('VALIDATION_FAILED', 'To remove a dish use mode "set" with quantity 0');
    }
    if (quantity > MAX_QUANTITY) {
      throw new AppError('VALIDATION_FAILED', `A cart holds at most ${MAX_QUANTITY} of one dish`);
    }
    if (quantity === 0 && current === 0 && !request.replace_cart)
      throw notFound('Dish in the cart');

    const line = { dish_id: request.dish_id, quantity };
    const lines =
      quantity === 0
        ? kept.filter((item) => !own(item))
        : current === 0
          ? [...kept, line]
          : kept.map((item) => (own(item) ? line : item));
    if (lines.length > MAX_LINES) {
      throw new AppError('VALIDATION_FAILED', `A cart holds at most ${MAX_LINES} different lines`);
    }

    if (lines.length === 0) {
      const nothing = {
        requestLimitPaise: null,
        approvedTotalPaise: null,
        approvedLimitPaise: null,
      };
      return { restaurantId: null, ...nothing, lines };
    }
    const requestLimitPaise =
      request.max_total === undefined
        ? request.replace_cart
          ? null
          : stored.requestLimitPaise
        : toPaise(request.max_total);

    const priced = await quote(lines, context).catch((error: unknown) => {
      if (error instanceof AppError && error.code === 'DIFFERENT_RESTAURANT') {
        throw new AppError(
          'DIFFERENT_RESTAURANT',
          'The cart holds dishes from another restaurant. Ask the user whether to replace it',
          { cart_restaurant_id: stored.restaurantId },
        );
      }
      throw error;
    });

    let approvedTotalPaise = request.replace_cart ? null : stored.approvedTotalPaise;
    let approvedLimitPaise = request.replace_cart ? null : stored.approvedLimitPaise;
    // Taking things out is always allowed; only putting more in has to pass the rules.
    if (quantity > current) {
      const added = priced.items[lines.indexOf(line)];
      const blocked = added?.blocked_by[0] ?? priced.blocked_by[0];
      if (blocked) throw new AppError(blocked.code, blocked.message);

      const limit = spendingLimit(priced.profile.budget, requestLimitPaise);
      if (request.allow_over_budget) {
        approvedTotalPaise = toPaise(priced.total);
        approvedLimitPaise = limit;
      } else if (
        limit !== null &&
        overBudget(priced.total, limit, { approvedTotalPaise, approvedLimitPaise })
      ) {
        throw new AppError('BUDGET_EXCEEDED', budgetReason(priced.total, limit).message, {
          total: priced.total,
          limit: toRupees(limit),
        });
      }
    }
    const restaurantId = priced.restaurant.id;
    return { restaurantId, requestLimitPaise, approvedTotalPaise, approvedLimitPaise, lines };
  }

  return {
    view,

    async add(userId: string, request: AddToCartRequest, context: CallContext) {
      for (let attempt = 1; attempt <= WRITE_ATTEMPTS; attempt++) {
        const stored = await store.load(userId);
        if (isLocked(stored)) {
          throw new AppError('CART_LOCKED', 'This cart is being ordered right now');
        }
        const change = await plan(stored, request, context);
        if (await store.save(userId, stored.version, change)) {
          if (request.replace_cart) await store.removeLink(userId);
          return view(userId, context);
        }
      }
      throw new AppError('CART_CHANGED', 'The cart is changing too quickly. Try again');
    },

    async clear(userId: string, context: CallContext) {
      const stored = await store.load(userId);
      const cleared = await store.save(userId, stored.version, {
        restaurantId: null,
        requestLimitPaise: null,
        approvedTotalPaise: null,
        approvedLimitPaise: null,
        lines: [],
      });
      if (!cleared) throw new AppError('CART_LOCKED', 'This cart is being changed or ordered');
      await store.removeLink(userId);
      return view(userId, context);
    },
  };
}

export type Carts = ReturnType<typeof createCarts>;
