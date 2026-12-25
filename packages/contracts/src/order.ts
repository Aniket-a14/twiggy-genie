import { z } from 'zod';
import { cartItemSchema } from './cart.ts';
import { restaurantIdSchema } from './catalog.ts';
import { rupees } from './money.ts';

export const ORDER_STATUSES = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const;
export const orderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

const orderedItemSchema = cartItemSchema.omit({ blocked_by: true });
const charges = {
  subtotal: rupees,
  delivery_fee: rupees,
  tax: rupees,
  total: rupees,
};

export const previewResponseSchema = z.object({
  confirmation_id: z.string().describe('Single use. Pass to place_order after the user agrees'),
  expires_at: z.iso.datetime(),
  restaurant: z.object({ id: restaurantIdSchema, name: z.string() }),
  items: z.array(orderedItemSchema),
  ...charges,
  eta_minutes: z.int(),
  delivery_address: z.string(),
  payment_method: z.literal('CASH_ON_DELIVERY'),
  requires_high_value_approval: z
    .boolean()
    .describe('True above 2,000 rupees: ask the user a second time before placing'),
});
export type Preview = z.infer<typeof previewResponseSchema>;

export const placeOrderRequestSchema = z.object({
  confirmation_id: z.string().min(1).max(100).describe('From preview_order'),
  approve_high_value: z
    .boolean()
    .default(false)
    .describe('Only true after the user separately agreed to an order above 2,000 rupees'),
});

/** An order an outside assistant asked to place, waiting for the user's answer. */
export const approvalSummarySchema = z.object({
  restaurant_name: z.string(),
  items: z.array(z.object({ name: z.string(), quantity: z.int(), line_total: rupees })),
  total: rupees,
  delivery_address: z.string(),
});
export const approvalIdSchema = z.string().regex(/^[0-9a-f]{64}$/);
export const approvalSchema = approvalSummarySchema.extend({
  approval_id: approvalIdSchema,
  expires_at: z.iso.datetime(),
});
export type Approval = z.infer<typeof approvalSchema>;
export const approvalListSchema = z.object({ approvals: z.array(approvalSchema) });

export const orderIdSchema = z.uuid().describe('Order id from place_order');
export const orderSchema = z.object({
  order_id: orderIdSchema,
  status: orderStatusSchema,
  restaurant: z.object({ id: restaurantIdSchema, name: z.string() }),
  items: z.array(orderedItemSchema),
  ...charges,
  delivery_address: z.string(),
  payment_method: z.literal('CASH_ON_DELIVERY'),
  eta_minutes: z.int(),
  estimated_delivery_at: z.iso.datetime(),
  placed_at: z.iso.datetime(),
  can_cancel: z.boolean(),
  history: z.array(z.object({ status: orderStatusSchema, at: z.iso.datetime() })),
});
export type Order = z.infer<typeof orderSchema>;
export const orderListSchema = z.object({ orders: z.array(orderSchema) });

export const dueOrdersSchema = z.object({
  orders: z.array(z.object({ order_id: z.uuid(), status: orderStatusSchema })),
});
export const advanceRequestSchema = z.object({ from: orderStatusSchema });
export const orderEventSchema = z.object({
  user_id: z.uuid(),
  order_id: z.uuid(),
  status: orderStatusSchema,
  at: z.iso.datetime(),
});
export type OrderEvent = z.infer<typeof orderEventSchema>;
export const ORDER_EVENTS_CHANNEL = 'twiggy:order-events';
