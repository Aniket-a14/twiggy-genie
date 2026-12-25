/** Everything Genie says about money and orders is written here by code, not by the model. */
import type { Cart, Order, Preview, ToolName } from '@twiggy/contracts';

export const rupee = (amount: number): string => `₹${amount.toLocaleString('en-IN')}`;

const lines = (items: Preview['items']) =>
  items
    .map((item) => {
      const friend = item.added_by ? ` (added by ${item.added_by.name})` : '';
      return `- ${item.quantity} × ${item.name}${friend}: ${rupee(item.line_total)}`;
    })
    .join('\n');

const charges = (value: { subtotal: number; delivery_fee: number; tax: number; total: number }) =>
  `Food ${rupee(value.subtotal)} + delivery ${rupee(value.delivery_fee)} + tax ${rupee(value.tax)} = **${rupee(value.total)}**`;

export function previewSummary(preview: Preview): string {
  const second = preview.requires_high_value_approval
    ? '\nThis is above ₹2,000, so I will ask you to confirm a second time.'
    : '';
  return [
    `Here is your order from **${preview.restaurant.name}**:`,
    '',
    lines(preview.items),
    '',
    charges(preview),
    `Arrives in about ${preview.eta_minutes} minutes at ${preview.delivery_address}. Cash on delivery.`,
    '',
    `Shall I place it? Reply **yes**, or tell me what to change.${second}`,
  ].join('\n');
}

export const askHighValue = (total: number): string =>
  `Just to be sure: this order is **${rupee(total)}**, which is above ₹2,000. Reply **yes** again to place it.`;

export const ORDER_PLACED = 'Done, your order is placed.';

export const orderPlaced = (order: Order): string =>
  `${ORDER_PLACED} Total ${rupee(order.total)}, arriving in about ${order.eta_minutes} minutes. Order id: ${order.order_id}`;

export function askOverBudget(dish: string, details: Record<string, unknown>): string {
  const amounts =
    typeof details.total === 'number' && typeof details.limit === 'number'
      ? `your total would be **${rupee(details.total)}**, above your limit of ${rupee(details.limit)}`
      : 'you would be over your budget';
  return `If I add ${dish}, ${amounts}. Reply **yes** to add it anyway, or tell me what to change.`;
}

export const askReplaceCart = (dish: string, restaurant: string | undefined): string =>
  `Your cart has dishes from ${restaurant ?? 'another restaurant'}, and one order can only come from one place. Reply **yes** to empty the cart and add ${dish}, or tell me what to do instead.`;

const listed = (words: readonly string[]) => words.join(', ').replaceAll('_', ' ');

/** Why nothing will be ordered when the menu data cannot answer the question. */
export const cannotCheck = (words: readonly string[]): string =>
  `You mentioned ${listed(words)}. The menu data does not say whether dishes contain it, so I will not add or order anything here. Save it in your profile so this is always enforced.`;

export const allergyStop = (dish: string, words: readonly string[]): string =>
  `I have not set up the order: ${dish} contains ${listed(words)}, which you told me to avoid. Shall I take it out or find something else?`;

export const allergyRemoved = (dish: string, words: readonly string[]): string =>
  `I did not keep ${dish}: it contains ${listed(words)}, which you told me to avoid.`;

export const removedFromCart = (dishes: readonly string[]): string =>
  `I took ${listed(dishes)} out of your cart.`;

export const cannotCheckOut = (reason: string): string => `I cannot check out yet. ${reason}`;

export function cartUpdated(cart: Cart): string {
  if (cart.items.length === 0) return 'Your cart is now empty.';
  return `Added. Your cart:\n\n${lines(cart.items)}\n\n${charges(cart)}\n\nShould I check out, or would you like something else?`;
}

export const declined = {
  place: 'Okay, I have not placed the order. Your cart is as it was.',
  high_value: 'Okay, I have not placed the order. Your cart is as it was.',
  over_budget: 'Okay, I have not added it.',
  replace_cart: 'Okay, I have kept your cart as it was.',
} as const;

export const UNFINISHED = 'I did not manage to finish that. Could you put it another way?';
export const SEE_CARDS = 'Here is what I found. The details are on the cards above.';

export const NOTHING_PENDING =
  'There is nothing waiting for your confirmation. Tell me what you would like and I will show a fresh summary.';

/** One line for the visible tool trace. */
export function toolSummary(tool: ToolName, data: unknown): string {
  const value = data as Record<string, unknown>;
  switch (tool) {
    case 'search_restaurants': {
      const found = value.total_restaurants as number;
      return `${found} restaurant${found === 1 ? '' : 's'} found`;
    }
    case 'get_menu': {
      const dishes = (value.dishes as unknown[]).length;
      const hidden = value.hidden_dish_count as number;
      return `${dishes} suitable dishes${hidden ? `, ${hidden} hidden` : ''}`;
    }
    case 'add_to_cart':
    case 'view_cart': {
      const cart = data as Cart;
      const count = cart.items.reduce((sum, item) => sum + item.quantity, 0);
      return count ? `${count} in cart, ${rupee(cart.total)}` : 'Cart is empty';
    }
    case 'preview_order':
      return `Total ${rupee((data as Preview).total)}, about ${(data as Preview).eta_minutes} min`;
    case 'place_order':
      return `Order placed, ${rupee((data as Order).total)}`;
    case 'track_order':
      return `Status: ${(data as Order).status.toLowerCase().replaceAll('_', ' ')}`;
    case 'cancel_order':
      return 'Order cancelled';
  }
}
