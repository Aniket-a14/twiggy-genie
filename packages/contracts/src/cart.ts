import { z } from 'zod';
import {
  blockReasonSchema,
  dishIdSchema,
  eaterRulesSchema,
  quantitySchema,
  restaurantIdSchema,
} from './catalog.ts';
import { rupees } from './money.ts';
import { allergenSchema, vegTypeSchema } from './vocabulary.ts';

export const addToCartRequestSchema = z.object({
  dish_id: dishIdSchema,
  quantity: z.int().min(0).max(50).default(1).describe('Portions. With mode "set", 0 removes it'),
  mode: z
    .enum(['add', 'set'])
    .default('add')
    .describe('"add" increases the quantity; "set" makes it exactly this quantity'),
  max_total: rupees
    .positive()
    .optional()
    .describe('Limit the user gave for this order, on the final amount including fee and tax'),
  allow_over_budget: z
    .boolean()
    .default(false)
    .describe('Only true after the user has explicitly agreed to go over their budget'),
  replace_cart: z
    .boolean()
    .default(false)
    .describe('Empty the cart first. Needed to switch restaurant; ask the user before using it'),
});
export type AddToCartRequest = z.infer<typeof addToCartRequestSchema>;

export const cartItemSchema = z.object({
  dish_id: dishIdSchema,
  name: z.string(),
  quantity: quantitySchema,
  unit_price: rupees,
  line_total: rupees,
  veg_type: vegTypeSchema,
  jain_friendly: z.boolean(),
  spice_level: z.int(),
  allergens: z.array(allergenSchema),
  blocked_by: z.array(blockReasonSchema),
  added_by: z
    .object({ id: z.uuid(), name: z.string() })
    .optional()
    .describe('Set when a friend added this to a shared order. Absent for your own dishes'),
});

export const cartSchema = z.object({
  version: z.int(),
  restaurant: z.object({ id: restaurantIdSchema, name: z.string() }).nullable(),
  items: z.array(cartItemSchema),
  subtotal: rupees,
  delivery_fee: rupees,
  tax: rupees,
  total: rupees,
  eta_minutes: z.int().nullable(),
  delivery_address: z.string().nullable(),
  spending_limit: rupees.nullable().describe('The stricter of profile budget and request limit'),
  can_order: z.boolean(),
  problems: z.array(blockReasonSchema),
});
export type Cart = z.infer<typeof cartSchema>;

/** What the order service receives: the cart plus the profile version it was checked against. */
export const cartSnapshotSchema = cartSchema.extend({ profile_version: z.int() });
export type CartSnapshot = z.infer<typeof cartSnapshotSchema>;

export const cartLockRequestSchema = z.object({ version: z.int(), lock_id: z.uuid() });
export const cartReleaseRequestSchema = z.object({ lock_id: z.uuid() });
export const cartConsumeRequestSchema = z.object({ user_id: z.uuid(), version: z.int() });

/** A friend in a shared order, as stored with each line they add. */
export const eaterSchema = z.object({ id: z.uuid(), name: z.string(), rules: eaterRulesSchema });
export type Eater = z.infer<typeof eaterSchema>;

export const groupCodeSchema = z.string().regex(/^[\w-]{16,64}$/);
export const groupLinkSchema = z.object({
  link: z.object({ code: groupCodeSchema, expires_at: z.iso.datetime() }).nullable(),
});
export type GroupLinkResponse = z.infer<typeof groupLinkSchema>;

export const groupItemRequestSchema = z.object({
  dish_id: dishIdSchema,
  quantity: z.int().min(0).max(50).describe('How many the friend wants in all. 0 removes it'),
});
export type GroupItemRequest = z.infer<typeof groupItemRequestSchema>;

export const groupViewSchema = z.object({
  host_name: z.string(),
  is_host: z.boolean(),
  restaurant: z.object({ id: restaurantIdSchema, name: z.string() }),
  items: z.array(
    z.object({
      dish_id: dishIdSchema,
      name: z.string(),
      quantity: quantitySchema,
      line_total: rupees,
      added_by: z.string(),
      mine: z.boolean(),
    }),
  ),
  total: rupees,
  expires_at: z.iso.datetime(),
});
export type GroupView = z.infer<typeof groupViewSchema>;
