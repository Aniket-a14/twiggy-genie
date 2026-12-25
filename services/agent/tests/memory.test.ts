import type { Order } from '@twiggy/contracts';
import { describe, expect, it } from 'vitest';
import { usualOrders } from '../src/domain/memory.ts';

const order = (dish: string, at: number, status: Order['status'] = 'DELIVERED') =>
  ({
    status,
    placed_at: `2026-12-${String(at).padStart(2, '0')}T10:00:00.000Z`,
    restaurant: { id: 'R001', name: 'Spice Villa' },
    items: [{ dish_id: dish, name: `Dish ${dish}`, quantity: 1 }],
  }) as Order;

describe('the usual order', () => {
  it('is empty for someone who has not ordered', () => {
    expect(usualOrders([])).toBe('');
    expect(usualOrders([order('D0001', 1, 'CANCELLED')])).toBe('');
  });

  it('puts the most repeated basket first and marks the latest', () => {
    const lines = usualOrders([order('D0002', 9), order('D0001', 1), order('D0001', 2)]).split(
      '\n',
    );
    expect(lines).toEqual([
      '- ordered 2 times: 1 × Dish D0001 [D0001] from Spice Villa [R001]',
      '- ordered once, the most recent order: 1 × Dish D0002 [D0002] from Spice Villa [R001]',
    ]);
  });

  it('keeps the latest order even when many are ordered more often', () => {
    const often = [1, 2, 3, 4, 5, 6].flatMap((n) => [order(`D000${n}`, n), order(`D000${n}`, n)]);
    const text = usualOrders([...often, order('D0009', 20)]);
    expect(text.split('\n')).toHaveLength(6);
    expect(text).toContain('D0009');
  });
});
