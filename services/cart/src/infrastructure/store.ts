import type { Eater } from '@twiggy/contracts';
import { AppError, type Database } from '@twiggy/service-kit';
import { and, asc, eq, isNull, lt, or, sql } from 'drizzle-orm';
import { integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

const carts = pgTable('carts', {
  userId: uuid('user_id').primaryKey(),
  version: integer('version').notNull().default(0),
  restaurantId: text('restaurant_id'),
  requestLimitPaise: integer('request_limit_paise'),
  approvedTotalPaise: integer('approved_total_paise'),
  approvedLimitPaise: integer('approved_limit_paise'),
  lockedBy: uuid('locked_by'),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

const cartItems = pgTable('cart_items', {
  userId: uuid('user_id').notNull(),
  dishId: text('dish_id').notNull(),
  quantity: integer('quantity').notNull(),
  position: integer('position').notNull(),
  eater: jsonb('eater').$type<Eater>(),
});

const groupLinks = pgTable('group_links', {
  ownerId: uuid('owner_id').primaryKey(),
  code: text('code').notNull(),
  restaurantId: text('restaurant_id').notNull(),
  hostName: text('host_name').notNull(),
  limitPaise: integer('limit_paise'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});
export type GroupLink = typeof groupLinks.$inferSelect;

export interface CartLine {
  dish_id: string;
  quantity: number;
  /** A friend in a shared order. Absent for the cart owner's own dishes. */
  eater?: Eater | undefined;
}

export interface StoredCart {
  version: number;
  restaurantId: string | null;
  requestLimitPaise: number | null;
  approvedTotalPaise: number | null;
  /** The limit in force when that approval was given. */
  approvedLimitPaise: number | null;
  lockedBy: string | null;
  lockedUntil: Date | null;
  lines: CartLine[];
}

export type CartChange = Pick<
  StoredCart,
  'restaurantId' | 'requestLimitPaise' | 'approvedTotalPaise' | 'approvedLimitPaise' | 'lines'
>;

const LOCK_SECONDS = 30;

export const isLocked = (cart: StoredCart): boolean =>
  cart.lockedUntil !== null && cart.lockedUntil.getTime() > Date.now();

export function createCartStore(database: Database) {
  const unlocked = () => or(isNull(carts.lockedUntil), lt(carts.lockedUntil, sql`now()`));

  async function load(userId: string): Promise<StoredCart> {
    const [cart] = await database.select().from(carts).where(eq(carts.userId, userId));
    const rows = cart
      ? await database
          .select()
          .from(cartItems)
          .where(eq(cartItems.userId, userId))
          .orderBy(asc(cartItems.position))
      : [];
    const lines = rows.map((row) => ({
      dish_id: row.dishId,
      quantity: row.quantity,
      ...(row.eater && { eater: row.eater }),
    }));
    return {
      version: cart?.version ?? 0,
      restaurantId: cart?.restaurantId ?? null,
      requestLimitPaise: cart?.requestLimitPaise ?? null,
      approvedTotalPaise: cart?.approvedTotalPaise ?? null,
      approvedLimitPaise: cart?.approvedLimitPaise ?? null,
      lockedBy: cart?.lockedBy ?? null,
      lockedUntil: cart?.lockedUntil ?? null,
      lines,
    };
  }

  /** Writes only if nobody changed or locked the cart since it was read. */
  async function save(userId: string, expectedVersion: number, change: CartChange) {
    return database.transaction(async (tx) => {
      await tx.insert(carts).values({ userId }).onConflictDoNothing();
      const updated = await tx
        .update(carts)
        .set({
          version: expectedVersion + 1,
          restaurantId: change.restaurantId,
          requestLimitPaise: change.requestLimitPaise,
          approvedTotalPaise: change.approvedTotalPaise,
          approvedLimitPaise: change.approvedLimitPaise,
          lockedBy: null,
          lockedUntil: null,
          updatedAt: new Date(),
        })
        .where(and(eq(carts.userId, userId), eq(carts.version, expectedVersion), unlocked()))
        .returning({ version: carts.version });
      if (updated.length === 0) return false;
      await tx.delete(cartItems).where(eq(cartItems.userId, userId));
      if (change.lines.length > 0) {
        await tx.insert(cartItems).values(
          change.lines.map((line, position) => ({
            userId,
            dishId: line.dish_id,
            quantity: line.quantity,
            position,
            eater: line.eater ?? null,
          })),
        );
      }
      return true;
    });
  }

  return {
    load,
    save,

    async linkByCode(code: string): Promise<GroupLink | undefined> {
      const [link] = await database.select().from(groupLinks).where(eq(groupLinks.code, code));
      return link;
    },

    async linkOf(ownerId: string): Promise<GroupLink | undefined> {
      const [link] = await database
        .select()
        .from(groupLinks)
        .where(eq(groupLinks.ownerId, ownerId));
      return link;
    },

    async putLink(link: GroupLink): Promise<void> {
      await database
        .insert(groupLinks)
        .values(link)
        .onConflictDoUpdate({ target: groupLinks.ownerId, set: link });
    },

    async removeLink(ownerId: string): Promise<void> {
      await database.delete(groupLinks).where(eq(groupLinks.ownerId, ownerId));
    },

    async lock(userId: string, version: number, lockId: string): Promise<void> {
      const locked = await database
        .update(carts)
        .set({
          lockedBy: lockId,
          lockedUntil: sql`now() + make_interval(secs => ${LOCK_SECONDS})`,
        })
        .where(
          and(
            eq(carts.userId, userId),
            eq(carts.version, version),
            or(unlocked(), eq(carts.lockedBy, lockId)),
          ),
        )
        .returning({ version: carts.version });
      if (locked.length === 0) {
        throw new AppError('CART_CHANGED', 'The cart changed after the preview. Preview it again');
      }
    },

    async release(userId: string, lockId: string): Promise<void> {
      await database
        .update(carts)
        .set({ lockedBy: null, lockedUntil: null })
        .where(and(eq(carts.userId, userId), eq(carts.lockedBy, lockId)));
    },

    /** Empties an ordered cart. Does nothing if it has moved on, so retries are harmless. */
    async consume(userId: string, version: number): Promise<void> {
      await database.transaction(async (tx) => {
        const cleared = await tx
          .update(carts)
          .set({
            version: version + 1,
            restaurantId: null,
            requestLimitPaise: null,
            approvedTotalPaise: null,
            approvedLimitPaise: null,
            lockedBy: null,
            lockedUntil: null,
            updatedAt: new Date(),
          })
          .where(and(eq(carts.userId, userId), eq(carts.version, version)))
          .returning({ version: carts.version });
        if (cleared.length === 0) return;
        await tx.delete(cartItems).where(eq(cartItems.userId, userId));
        await tx.delete(groupLinks).where(eq(groupLinks.ownerId, userId));
      });
    },
  };
}

export type CartStore = ReturnType<typeof createCartStore>;
