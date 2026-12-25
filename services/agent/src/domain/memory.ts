/** What Genie remembers of someone: the baskets they have ordered, the most repeated first. */
import type { Order } from '@twiggy/contracts';

const REMEMBERED = 6;

interface Basket {
  times: number;
  lastOrdered: string;
  text: string;
}

const describe = (order: Order): string => {
  const items = order.items
    // What friends added to a shared order is not this user's taste.
    .filter((item) => !item.added_by)
    .map((item) => `${item.quantity} × ${item.name} [${item.dish_id}]`)
    .sort()
    .join(', ');
  return `${items} from ${order.restaurant.name} [${order.restaurant.id}]`;
};

/** `orders` may be in any order. Cancelled ones say nothing about what someone likes. */
export function usualOrders(orders: readonly Order[]): string {
  const baskets = new Map<string, Basket>();
  for (const order of orders) {
    if (order.status === 'CANCELLED' || order.items.every((item) => item.added_by)) continue;
    const text = describe(order);
    const seen = baskets.get(text);
    baskets.set(text, {
      text,
      times: (seen?.times ?? 0) + 1,
      lastOrdered: [seen?.lastOrdered ?? '', order.placed_at].sort().at(-1) as string,
    });
  }
  const all = [...baskets.values()];
  if (all.length === 0) return '';
  const latest = all.reduce((a, b) => (b.lastOrdered > a.lastOrdered ? b : a));
  all.sort((a, b) => b.times - a.times || b.lastOrdered.localeCompare(a.lastOrdered));
  const shown = all.slice(0, REMEMBERED);
  // "The same as last time" has to work even when the last order is a rare one.
  if (!shown.includes(latest)) shown[shown.length - 1] = latest;
  return shown
    .map((basket) => {
      const count = basket.times === 1 ? 'once' : `${basket.times} times`;
      const mark = basket === latest ? ', the most recent order' : '';
      return `- ordered ${count}${mark}: ${basket.text}`;
    })
    .join('\n');
}
