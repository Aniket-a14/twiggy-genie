/**
 * Group orders. The host shares a link to their cart and signed-in friends add their own dishes.
 * A friend's dish is checked against the friend's diet and allergies; the host still pays, previews
 * and confirms, so the host's budget and confirmation rules are unchanged.
 */
import { randomBytes } from 'node:crypto';
import {
  type Eater,
  type GroupItemRequest,
  type GroupView,
  profileSchema,
} from '@twiggy/contracts';
import { AppError, type CallContext, notFound } from '@twiggy/service-kit';
import {
  type CartLine,
  type GroupLink,
  isLocked,
  type StoredCart,
} from '../infrastructure/store.ts';
import { type Dependencies, MAX_LINES, MAX_QUANTITY, quoteOf, WRITE_ATTEMPTS } from './carts.ts';
import { overBudget, spendingLimit } from './view.ts';

const LINK_HOURS = 2;
const NAME_LENGTH = 40;

const closed = () => new AppError('NOT_FOUND', 'This shared order is closed');

export function createGroups(dependencies: Dependencies) {
  const { store, identity } = dependencies;
  const quote = quoteOf(dependencies.catalog);

  const profileOf = (context: CallContext) =>
    identity('/v1/profile', { ...context, response: profileSchema });

  /** A name is shown to other people and to a model, so it is kept to one short line. */
  const displayName = (name: string) => name.replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH);

  /** A link holds only while the host's cart is still for the restaurant it was shared for. */
  async function open(code: string): Promise<{ link: GroupLink; cart: StoredCart }> {
    const link = await store.linkByCode(code);
    if (!link || link.expiresAt.getTime() <= Date.now()) throw closed();
    const cart = await store.load(link.ownerId);
    if (cart.restaurantId !== link.restaurantId) throw closed();
    return { link, cart };
  }

  const asLink = (link: GroupLink | undefined) =>
    link && link.expiresAt.getTime() > Date.now()
      ? { code: link.code, expires_at: link.expiresAt.toISOString() }
      : null;

  async function view(userId: string, code: string, context: CallContext): Promise<GroupView> {
    const { link, cart } = await open(code);
    // Prices and names only: the rules that depend on who is asking are applied when adding.
    const priced = await quote(cart.lines, context);
    return {
      host_name: link.hostName,
      is_host: link.ownerId === userId,
      restaurant: { id: priced.restaurant.id, name: priced.restaurant.name },
      items: priced.items.map(({ dish, quantity, line_total }, position) => {
        const eater = cart.lines[position]?.eater;
        return {
          dish_id: dish.id,
          name: dish.name,
          quantity,
          line_total,
          added_by: eater?.name ?? link.hostName,
          mine: eater ? eater.id === userId : link.ownerId === userId,
        };
      }),
      total: priced.total,
      expires_at: link.expiresAt.toISOString(),
    };
  }

  /** The host's cart with one friend's line changed, after that friend's rules have passed. */
  async function planFor(
    eater: Eater,
    link: GroupLink,
    cart: StoredCart,
    request: GroupItemRequest,
    context: CallContext,
  ): Promise<CartLine[]> {
    const mine = (line: CartLine) =>
      line.eater?.id === eater.id && line.dish_id === request.dish_id;
    const current = cart.lines.find(mine)?.quantity ?? 0;
    if (request.quantity === 0 && current === 0) throw notFound('Dish in your part of the order');
    const line = { dish_id: request.dish_id, quantity: request.quantity, eater };
    const lines =
      request.quantity === 0
        ? cart.lines.filter((item) => !mine(item))
        : current === 0
          ? [...cart.lines, line]
          : cart.lines.map((item) => (mine(item) ? line : item));
    // Taking things out is always allowed.
    if (request.quantity <= current) return lines;
    if (lines.length > MAX_LINES) {
      throw new AppError('VALIDATION_FAILED', `A shared order holds at most ${MAX_LINES} lines`);
    }

    const priced = await quote(lines, context).catch((error: unknown) => {
      if (error instanceof AppError && error.code === 'DIFFERENT_RESTAURANT') {
        throw new AppError('DIFFERENT_RESTAURANT', 'This shared order is from one restaurant only');
      }
      throw error;
    });
    const added = priced.items[lines.indexOf(line)];
    // The friend's own city is beside the point: the food goes to the host, whose city is checked
    // at preview.
    const blocked =
      added?.blocked_by[0] ?? priced.blocked_by.find((reason) => reason.code !== 'OUT_OF_CITY');
    if (blocked) throw new AppError(blocked.code, blocked.message);

    const limit = lowest(link.limitPaise, cart.requestLimitPaise);
    if (overBudget(priced.total, limit, cart)) {
      throw new AppError(
        'BUDGET_EXCEEDED',
        `That would take the order to ₹${priced.total}, past the limit ${link.hostName} set`,
        { total: priced.total },
      );
    }
    return lines;
  }

  async function write(
    ownerId: string,
    plan: (cart: StoredCart) => Promise<CartLine[]>,
  ): Promise<void> {
    for (let attempt = 1; attempt <= WRITE_ATTEMPTS; attempt++) {
      const cart = await store.load(ownerId);
      if (isLocked(cart)) throw new AppError('CART_LOCKED', 'This order is being placed right now');
      const lines = await plan(cart);
      const emptied = lines.length === 0;
      const change = {
        restaurantId: emptied ? null : cart.restaurantId,
        requestLimitPaise: emptied ? null : cart.requestLimitPaise,
        approvedTotalPaise: emptied ? null : cart.approvedTotalPaise,
        approvedLimitPaise: emptied ? null : cart.approvedLimitPaise,
        lines,
      };
      if (await store.save(ownerId, cart.version, change)) return;
    }
    throw new AppError('CART_CHANGED', 'The order is changing too quickly. Try again');
  }

  return {
    view,

    async current(userId: string) {
      const [link, cart] = await Promise.all([store.linkOf(userId), store.load(userId)]);
      return { link: link?.restaurantId === cart.restaurantId ? asLink(link) : null };
    },

    /** Makes a new link, closing any earlier one. */
    async share(userId: string, context: CallContext) {
      const cart = await store.load(userId);
      if (!cart.restaurantId) {
        throw new AppError(
          'CART_EMPTY',
          'Add a dish first, then invite friends to that restaurant',
        );
      }
      const profile = await profileOf(context);
      const link = {
        ownerId: userId,
        code: randomBytes(18).toString('base64url'),
        restaurantId: cart.restaurantId,
        hostName: displayName(profile.name),
        limitPaise: spendingLimit(profile.budget, cart.requestLimitPaise),
        expiresAt: new Date(Date.now() + LINK_HOURS * 3_600_000),
      };
      await store.putLink(link);
      return { link: asLink(link) };
    },

    async stop(userId: string) {
      await store.removeLink(userId);
      return { link: null };
    },

    /** A friend sets how many of a dish they want. */
    async setItem(userId: string, code: string, request: GroupItemRequest, context: CallContext) {
      const { link } = await open(code);
      if (link.ownerId === userId) {
        throw new AppError(
          'VALIDATION_FAILED',
          'This is your own order. Add to your cart as usual',
        );
      }
      if (request.quantity > MAX_QUANTITY) {
        throw new AppError('VALIDATION_FAILED', `At most ${MAX_QUANTITY} of one dish`);
      }
      const profile = await profileOf(context);
      const eater: Eater = {
        id: userId,
        name: displayName(profile.name),
        rules: {
          diet: profile.diet,
          allergens: profile.allergens,
          unverifiable: profile.unverifiable_allergens,
        },
      };
      await write(link.ownerId, async (cart) => {
        if (cart.restaurantId !== link.restaurantId) throw closed();
        return planFor(eater, link, cart, request, context);
      });
      return view(userId, code, context);
    },

    /** The host takes out a line a friend added. */
    async removeFriendLine(ownerId: string, friendId: string, dishId: string): Promise<void> {
      await write(ownerId, async (cart) => {
        const lines = cart.lines.filter(
          (line) => !(line.eater?.id === friendId && line.dish_id === dishId),
        );
        if (lines.length === cart.lines.length) throw notFound('Dish in the cart');
        return lines;
      });
    },
  };
}

const lowest = (...limits: (number | null)[]): number | null => {
  const set = limits.filter((limit) => limit !== null);
  return set.length ? Math.min(...set) : null;
};

export type Groups = ReturnType<typeof createGroups>;
