import { z } from 'zod';
import { rupees } from './money.ts';
import { allergenSchema, citySchema, dietSchema } from './vocabulary.ts';

/** Free text on purpose: values are normalised, and unknown ones are kept so ordering can be blocked. */
const allergenInput = z.array(z.string().max(40)).max(20);
const cityInput = z.string().min(1).max(60);
const budgetInput = z.number().min(1).max(1_000_000);

export const evalTokenRequestSchema = z.object({
  diet: dietSchema,
  allergens: allergenInput.nullish(),
  city: cityInput,
  budget: budgetInput.nullish(),
});
export const evalTokenResponseSchema = z.object({ token: z.string() });

export const registerRequestSchema = evalTokenRequestSchema.extend({
  name: z.string().trim().min(1).max(80),
  email: z.email().max(254),
  password: z.string().min(10).max(128),
});
export const loginRequestSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(128),
});
export const sessionSchema = z.object({ token: z.string(), expires_at: z.iso.datetime() });

export const locationSchema = z.object({
  label: z.string(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const profileSchema = z.object({
  user_id: z.uuid(),
  name: z.string(),
  email: z.string().nullable(),
  diet: dietSchema,
  allergens: z.array(allergenSchema),
  unverifiable_allergens: z.array(z.string()),
  city: citySchema,
  budget: rupees.nullable(),
  delivery_location: locationSchema,
  /** Rises on every change that can affect whether an order is allowed. */
  version: z.int(),
});
export type Profile = z.infer<typeof profileSchema>;

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    diet: dietSchema,
    allergens: allergenInput,
    city: cityInput,
    budget: budgetInput.nullable(),
  })
  .partial();
export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;

export const addressInputSchema = z.object({
  label: z.string().trim().min(1).max(40),
  line: z.string().trim().min(3).max(200),
  city: cityInput,
  latitude: z.number().min(6).max(38).optional(),
  longitude: z.number().min(68).max(98).optional(),
  is_default: z.boolean().default(false),
});
export const addressSchema = z.object({
  id: z.uuid(),
  label: z.string(),
  line: z.string(),
  city: citySchema,
  latitude: z.number(),
  longitude: z.number(),
  is_default: z.boolean(),
});
export const addressListSchema = z.object({ addresses: z.array(addressSchema) });

export const tokenExchangeRequestSchema = z.object({
  token: z.string().min(1).max(200),
  /** Only the MCP server says who it is, and only it accepts an assistant's token. */
  audience: z.literal('mcp').optional(),
});
export const serviceTokenRequestSchema = z.object({
  service: z.string().max(40),
  secret: z.string().max(200),
});
export const internalTokenSchema = z.object({ jwt: z.string(), expires_in: z.int() });
