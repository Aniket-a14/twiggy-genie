'use client';

import type { Order, OrderStatus } from '@twiggy/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

export interface OrderUpdate {
  key: string;
  restaurant: string;
  status: OrderStatus;
  /** How many chat turns were on screen when this arrived, so it stays in its place. */
  after: number;
}

const FINISHED: OrderStatus[] = ['DELIVERED', 'CANCELLED'];

/**
 * Status changes of the user's orders, pushed into the chat. The server's events say only that
 * something changed, so the orders are read again and compared: that also covers changes missed
 * while the event stream was reconnecting.
 */
export function useOrderUpdates(turnCount: number): OrderUpdate[] {
  const [updates, setUpdates] = useState<OrderUpdate[]>([]);
  const known = useRef<Map<string, OrderStatus>>(undefined);
  const turns = useRef(turnCount);
  turns.current = turnCount;

  const check = useCallback(() => {
    api<{ orders: Order[] }>('/api/twiggy/orders')
      .then(({ orders }) => {
        const before = known.current;
        known.current = new Map(orders.map((order) => [order.order_id, order.status]));
        const changed = orders.filter((order) => {
          // First look: say where the orders still under way stand.
          if (!before) return !FINISHED.includes(order.status);
          const last = before.get(order.order_id);
          // A newly placed order already has its own slip in the chat.
          return last === undefined ? order.status !== 'PLACED' : last !== order.status;
        });
        if (changed.length === 0) return;
        setUpdates((now) => [
          ...now,
          ...changed
            .map((order) => ({
              key: `${order.order_id}:${order.status}`,
              restaurant: order.restaurant.name,
              status: order.status,
              after: turns.current,
            }))
            .filter((update) => !now.some((shown) => shown.key === update.key)),
        ]);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    check();
    const stream = new EventSource('/api/twiggy/orders/events');
    stream.addEventListener('order', check);
    stream.addEventListener('open', check);
    return () => stream.close();
  }, [check]);

  return updates;
}
