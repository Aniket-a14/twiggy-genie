import { z } from 'zod';
import { addToCartRequestSchema, cartSchema } from './cart.ts';
import {
  menuRequestSchema,
  menuResponseSchema,
  searchRequestSchema,
  searchResponseSchema,
} from './catalog.ts';
import {
  orderIdSchema,
  orderSchema,
  placeOrderRequestSchema,
  previewResponseSchema,
} from './order.ts';

const noInput = z.object({});
const byOrder = z.object({ order_id: orderIdSchema });

/** The MCP tool contract. External assistants and Genie use exactly these. */
export const TOOLS = {
  search_restaurants: {
    title: 'Search restaurants',
    description:
      "Find open restaurants in the user's city together with matching dishes. Results already respect the user's saved diet and allergens.",
    input: searchRequestSchema,
    output: searchResponseSchema,
    readOnly: true,
  },
  get_menu: {
    title: 'Get menu',
    description:
      "List a restaurant's dishes that suit the user's saved diet and allergens. Unsafe dishes are left out and counted.",
    input: menuRequestSchema,
    output: menuResponseSchema,
    readOnly: true,
  },
  add_to_cart: {
    title: 'Add to cart',
    description:
      'Add a dish, change its quantity, or remove it. Rejected if it conflicts with diet, allergens, opening hours or budget. A cart holds one restaurant.',
    input: addToCartRequestSchema,
    output: cartSchema,
    readOnly: false,
  },
  view_cart: {
    title: 'View cart',
    description: 'Show the current cart with charges, delivery estimate and any problems.',
    input: noInput,
    output: cartSchema,
    readOnly: true,
  },
  preview_order: {
    title: 'Preview order',
    description:
      'Check the cart and return the full summary with a single-use confirmation_id. Show the summary to the user and wait for a clear yes. This does not place the order.',
    input: noInput,
    output: previewResponseSchema,
    readOnly: false,
  },
  place_order: {
    title: 'Place order',
    description:
      'Place the previewed order. Call only after the user has explicitly agreed to the preview. Needs a valid confirmation_id; any cart change makes it invalid. APPROVAL_REQUIRED means the user must first approve it on the Orders page of the website; then call again with the same id.',
    input: placeOrderRequestSchema,
    output: orderSchema,
    readOnly: false,
  },
  track_order: {
    title: 'Track order',
    description: 'Show the status, history and delivery estimate of one of the user’s orders.',
    input: byOrder,
    output: orderSchema,
    readOnly: true,
  },
  cancel_order: {
    title: 'Cancel order',
    description:
      'Cancel one of the user’s orders. Possible only before the restaurant starts preparing it.',
    input: byOrder,
    output: orderSchema,
    readOnly: false,
  },
} as const;

export type ToolName = keyof typeof TOOLS;
export const TOOL_NAMES = Object.keys(TOOLS) as ToolName[];
