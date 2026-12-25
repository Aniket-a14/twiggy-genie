/** Reads and validates the official files. Nothing here touches the database. */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  allergenSchema,
  citySchema,
  dishIdSchema,
  restaurantIdSchema,
  vegTypeSchema,
} from '@twiggy/contracts';
import { z } from 'zod';

const restaurantRecord = z.strictObject({
  id: restaurantIdSchema,
  name: z.string().min(1).max(120),
  city: citySchema,
  cuisine: z.string().min(1).max(40),
  description: z.string().max(2_000),
  lat: z.number().min(6).max(38),
  lng: z.number().min(68).max(98),
  rating: z.number().min(0).max(5),
  open_hours: z.string().regex(/^\d{2}:\d{2}-\d{2}:\d{2}$/),
  is_open: z.boolean(),
  price_band: z.int().min(1).max(4),
});

const dishRecord = z.strictObject({
  id: dishIdSchema,
  restaurant_id: restaurantIdSchema,
  name: z.string().min(1).max(120),
  veg_type: vegTypeSchema,
  jain_friendly: z.boolean(),
  spice_level: z.int().min(0).max(5),
  allergens: z.array(allergenSchema),
  price: z.number().positive().max(100_000),
  prep_minutes: z.int().positive().max(240),
  rating: z.number().min(0).max(5),
});

export type RestaurantRecord = z.infer<typeof restaurantRecord>;
export type DishRecord = z.infer<typeof dishRecord>;

export interface Rejection {
  file: string;
  id: string;
  reason: string;
}

export async function readDataset(directory: string) {
  const expected = new Map(
    (await readFile(join(directory, 'SHA256SUMS'), 'utf8'))
      .trim()
      .split('\n')
      .map((line) => line.split(/\s+/).reverse() as [string, string]),
  );
  const checksums: Record<string, string> = {};
  const rejected: Rejection[] = [];
  const warnings: string[] = [];

  async function load<Record extends { id: string }>(file: string, schema: z.ZodType<Record>) {
    const content = await readFile(join(directory, file), 'utf8');
    checksums[file] = createHash('sha256').update(content).digest('hex');
    if (checksums[file] !== expected.get(file)) {
      warnings.push(`${file} does not match its recorded checksum`);
    }
    const records = new Map<string, Record>();
    for (const [index, raw] of z.array(z.unknown()).parse(JSON.parse(content)).entries()) {
      const parsed = schema.safeParse(raw);
      const id = (raw as { id?: string }).id ?? `row ${index}`;
      if (!parsed.success) {
        const reason = parsed.error.issues
          .map((i) => `${i.path.join('.')}: ${i.message}`)
          .join('; ');
        rejected.push({ file, id, reason });
      } else if (records.has(parsed.data.id)) {
        rejected.push({ file, id, reason: 'duplicate id' });
      } else {
        records.set(parsed.data.id, parsed.data);
      }
    }
    return [...records.values()];
  }

  const restaurants = await load('restaurants.json', restaurantRecord);
  const restaurantIds = new Set(restaurants.map((restaurant) => restaurant.id));
  const dishes = (await load('dishes.json', dishRecord)).filter((dish) => {
    if (restaurantIds.has(dish.restaurant_id)) return true;
    rejected.push({ file: 'dishes.json', id: dish.id, reason: 'unknown restaurant_id' });
    return false;
  });

  const nameCounts = Map.groupBy(dishes, (dish) => `${dish.restaurant_id}|${dish.name}`);
  const repeatedNames = [...nameCounts.values()].filter((group) => group.length > 1).length;
  const suspicious = restaurants
    .filter((r) => /ignore .*instructions|assistant:|important:/i.test(r.description))
    .map((r) => r.id);

  return {
    restaurants,
    dishes,
    report: {
      restaurants: restaurants.length,
      dishes: dishes.length,
      rejected,
      warnings,
      observations: {
        dish_names_repeated_within_a_restaurant: repeatedNames,
        dishes_with_no_allergen_tag: dishes.filter((d) => d.allergens.length === 0).length,
        closed_restaurants: restaurants.filter((r) => !r.is_open).map((r) => r.id),
        descriptions_with_instruction_like_text: suspicious,
      },
    },
    checksums,
  };
}
