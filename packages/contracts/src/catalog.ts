import { z } from 'zod';
import { errorCodeSchema } from './errors.ts';
import { profileSchema } from './identity.ts';
import { rupees } from './money.ts';
import { allergenSchema, citySchema, dietSchema, vegTypeSchema } from './vocabulary.ts';

export const restaurantIdSchema = z.string().regex(/^R\d{3,6}$/, 'Expected an id such as R001');
export const dishIdSchema = z.string().regex(/^D\d{4,7}$/, 'Expected an id such as D0001');
export const quantitySchema = z.int().min(1).max(50);

export const dishSchema = z.object({
  id: dishIdSchema,
  restaurant_id: restaurantIdSchema,
  name: z.string(),
  veg_type: vegTypeSchema,
  jain_friendly: z.boolean(),
  spice_level: z.int().min(0).max(5),
  allergens: z.array(allergenSchema),
  price: rupees,
  prep_minutes: z.int(),
  rating: z.number(),
});
export type Dish = z.infer<typeof dishSchema>;

export const restaurantSchema = z.object({
  id: restaurantIdSchema,
  name: z.string(),
  city: citySchema,
  cuisine: z.string(),
  rating: z.number(),
  price_band: z.int(),
  open_hours: z.string(),
  is_open_now: z.boolean(),
  distance_km: z.number(),
  travel_minutes: z.int(),
});
export type Restaurant = z.infer<typeof restaurantSchema>;

const filters = {
  veg_only: z
    .boolean()
    .optional()
    .describe('Only vegetarian dishes. The profile diet is enforced whether or not this is set'),
  max_price: rupees.optional().describe('Highest price of a single dish, in rupees'),
  min_spice: z.int().min(0).max(5).optional().describe('0 is mild, 5 is hottest'),
  max_spice: z.int().min(0).max(5).optional(),
  exclude_allergens: z
    .array(z.string().max(40))
    .max(20)
    .optional()
    .describe('Extra allergens to avoid for this request, on top of the profile'),
};

export const searchRequestSchema = z.object({
  query: z
    .string()
    .max(100)
    .optional()
    .describe(
      'Words from a dish or restaurant name, or a kind of food: dessert, meetha, chaat, spicy, jain. Finds them in every restaurant. Not for allergies',
    ),
  cuisine: z.string().max(40).optional().describe('For example Chinese, Biryani, Desserts'),
  ...filters,
  max_total: rupees
    .optional()
    .describe('Highest final amount for one portion, including delivery fee and tax'),
  max_eta_minutes: z.number().int().positive().max(240).optional(),
  min_rating: z.number().min(0).max(5).optional(),
  include_closed: z.boolean().optional(),
  limit: z.int().min(1).max(20).default(8),
});
export type SearchRequest = z.infer<typeof searchRequestSchema>;

export const dishMatchSchema = dishSchema.extend({
  eta_minutes: z.int(),
  total_for_one: rupees.describe('Final amount for one portion, including fee and tax'),
});
export const searchResponseSchema = z.object({
  city: citySchema,
  restaurants: z.array(
    restaurantSchema.extend({
      matching_dish_count: z.int(),
      matching_dishes: z.array(dishMatchSchema).describe('Best few dishes that are safe to order'),
    }),
  ),
  total_restaurants: z.int(),
  available_cuisines: z.array(z.string()),
  notice: z.string().nullable().describe('Explains an empty or restricted result'),
});
export type SearchResponse = z.infer<typeof searchResponseSchema>;

export const menuRequestSchema = z.object({
  restaurant_id: restaurantIdSchema,
  ...filters,
});
export type MenuRequest = z.infer<typeof menuRequestSchema>;
export const menuResponseSchema = z.object({
  restaurant: restaurantSchema,
  dishes: z.array(dishMatchSchema),
  hidden_dish_count: z.int().describe('Dishes left out for diet, allergens or your filters'),
  notice: z.string().nullable(),
});
export type MenuResponse = z.infer<typeof menuResponseSchema>;

export const blockReasonSchema = z.object({ code: errorCodeSchema, message: z.string() });
export type BlockReason = z.infer<typeof blockReasonSchema>;

/** A quote is the single authoritative answer on safety, availability, price and ETA. */
/** The rules one person's dish must pass, when it is not the account holder who will eat it. */
export const eaterRulesSchema = z.object({
  diet: dietSchema,
  allergens: z.array(allergenSchema),
  unverifiable: z.array(z.string()),
});
export const quoteRequestSchema = z.object({
  items: z
    .array(
      z.object({
        dish_id: dishIdSchema,
        quantity: quantitySchema,
        rules: eaterRulesSchema.optional(),
      }),
    )
    .min(1)
    .max(30),
});
export const quoteResponseSchema = z.object({
  restaurant: restaurantSchema,
  items: z.array(
    z.object({
      dish: dishSchema,
      quantity: quantitySchema,
      line_total: rupees,
      blocked_by: z.array(blockReasonSchema),
    }),
  ),
  blocked_by: z.array(blockReasonSchema).describe('Problems with the restaurant or city'),
  subtotal: rupees,
  delivery_fee: rupees,
  tax: rupees,
  total: rupees,
  eta_minutes: z.int(),
  profile: profileSchema,
});
export type Quote = z.infer<typeof quoteResponseSchema>;
