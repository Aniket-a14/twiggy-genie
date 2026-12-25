/** Reading and changing the state of placed orders. Every user query is scoped by user id. */
import { type Order, type OrderStatus, toRupees } from '@twiggy/contracts';
import { AppError, type Database, notFound } from '@twiggy/service-kit';
import { and, asc, desc, eq, inArray, lte, notInArray, sql } from 'drizzle-orm';
import { CANCELLABLE, canCancel, nextStatus } from '../domain/lifecycle.ts';
import type { PublishEvent } from '../infrastructure/events.ts';
import { orderItems, orders, statusHistory } from '../infrastructure/schema.ts';

type OrderRow = typeof orders.$inferSelect;

export function createOrders(database: Database, publish: PublishEvent) {
  async function toViews(rows: OrderRow[]): Promise<Order[]> {
    if (rows.length === 0) return [];
    const ids = rows.map((row) => row.id);
    const items = await database
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, ids))
      .orderBy(asc(orderItems.position));
    const history = await database
      .select()
      .from(statusHistory)
      .where(inArray(statusHistory.orderId, ids))
      .orderBy(asc(statusHistory.at));
    return rows.map((row) => ({
      order_id: row.id,
      status: row.status as OrderStatus,
      restaurant: { id: row.restaurantId, name: row.restaurantName },
      items: items
        .filter((item) => item.orderId === row.id)
        .map((item) => item.item as Order['items'][number]),
      subtotal: toRupees(row.subtotalPaise),
      delivery_fee: toRupees(row.deliveryFeePaise),
      tax: toRupees(row.taxPaise),
      total: toRupees(row.totalPaise),
      delivery_address: row.deliveryAddress,
      payment_method: 'CASH_ON_DELIVERY' as const,
      eta_minutes: row.etaMinutes,
      estimated_delivery_at: new Date(
        row.placedAt.getTime() + row.etaMinutes * 60_000,
      ).toISOString(),
      placed_at: row.placedAt.toISOString(),
      can_cancel: canCancel(row.status as OrderStatus),
      history: history
        .filter((entry) => entry.orderId === row.id)
        .map((entry) => ({ status: entry.status as OrderStatus, at: entry.at.toISOString() })),
    }));
  }

  async function get(userId: string, orderId: string): Promise<Order> {
    const rows = await database
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
    const [order] = await toViews(rows);
    if (!order) throw notFound('Order');
    return order;
  }

  /** Moves an order only if it is still in the expected state. */
  async function transition(
    orderId: string,
    from: readonly OrderStatus[],
    to: OrderStatus,
    owner?: string,
  ): Promise<boolean> {
    const changed = await database.transaction(async (tx) => {
      const [row] = await tx
        .update(orders)
        .set({ status: to, statusChangedAt: sql`now()` })
        .where(
          and(
            eq(orders.id, orderId),
            inArray(orders.status, [...from]),
            owner ? eq(orders.userId, owner) : undefined,
          ),
        )
        .returning({ userId: orders.userId });
      if (row) await tx.insert(statusHistory).values({ orderId, status: to });
      return row;
    });
    if (changed) {
      publish({
        user_id: changed.userId,
        order_id: orderId,
        status: to,
        at: new Date().toISOString(),
      });
    }
    return Boolean(changed);
  }

  return {
    get,

    async list(userId: string): Promise<Order[]> {
      const rows = await database
        .select()
        .from(orders)
        .where(eq(orders.userId, userId))
        .orderBy(desc(orders.placedAt))
        .limit(20);
      return toViews(rows);
    },

    async cancel(userId: string, orderId: string): Promise<Order> {
      if (!(await transition(orderId, CANCELLABLE, 'CANCELLED', userId))) {
        const order = await get(userId, orderId);
        throw new AppError(
          'ORDER_NOT_CANCELLABLE',
          `This order is ${order.status.replaceAll('_', ' ').toLowerCase()} and can no longer be cancelled`,
          { status: order.status },
        );
      }
      return get(userId, orderId);
    },

    async due(olderThanSeconds: number) {
      const rows = await database
        .select({ order_id: orders.id, status: orders.status })
        .from(orders)
        .where(
          and(
            notInArray(orders.status, ['DELIVERED', 'CANCELLED']),
            lte(orders.statusChangedAt, sql`now() - make_interval(secs => ${olderThanSeconds})`),
          ),
        )
        .orderBy(asc(orders.statusChangedAt))
        .limit(100);
      return rows.map((row) => ({ ...row, status: row.status as OrderStatus }));
    },

    async advance(orderId: string, from: OrderStatus): Promise<void> {
      const to = nextStatus(from);
      if (!to || !(await transition(orderId, [from], to))) {
        throw new AppError('INVALID_TRANSITION', `An order cannot move on from ${from}`);
      }
    },
  };
}

export type Orders = ReturnType<typeof createOrders>;
