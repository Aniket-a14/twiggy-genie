'use client';

import type { Order } from '@twiggy/contracts';
import { useEffect, useState } from 'react';
import { api } from './api';

/** The restaurant the user orders from most, the latest winning a tie. */
export function useUsual(): string | undefined {
  const [restaurant, setRestaurant] = useState<string>();

  useEffect(() => {
    api<{ orders: Order[] }>('/api/twiggy/orders')
      .then(({ orders }) => {
        const times = new Map<string, number>();
        // Newest first, so the first to reach the highest count is the latest.
        for (const order of orders) {
          if (order.status === 'CANCELLED') continue;
          const name = order.restaurant.name;
          times.set(name, (times.get(name) ?? 0) + 1);
        }
        setRestaurant([...times].sort((a, b) => b[1] - a[1])[0]?.[0]);
      })
      .catch(() => undefined);
  }, []);

  return restaurant;
}
