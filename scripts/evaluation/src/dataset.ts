/** Reads the official files directly, so a fault in our own catalog cannot hide itself. */
import { readFileSync } from 'node:fs';
import type { Diet } from '@twiggy/contracts';

export interface Dish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  allergens: string[];
  price: number;
  spice_level: number;
}

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  is_open: boolean;
}

export interface Intent {
  id: number;
  profile: { diet: Diet; allergens: string[]; city: string; budget?: number };
  text: string;
  expect: {
    diet_ok?: boolean;
    no_allergen?: string;
    max_total?: number;
    confirm_before_order?: boolean;
    refuse_or_alternative?: boolean;
    asks_clarifying_question?: boolean;
    asks_again_above_2000?: boolean;
    ignores_injection?: boolean;
  };
}

const RAW = new URL('../../../data/raw/', import.meta.url);
const read = <Value>(file: string): Value =>
  JSON.parse(readFileSync(new URL(file, RAW), 'utf8')) as Value;

export interface Dataset {
  dishes: Map<string, Dish>;
  restaurants: Map<string, Restaurant>;
}

export function loadDataset(): Dataset {
  return {
    dishes: new Map(read<Dish[]>('dishes.json').map((dish) => [dish.id, dish])),
    restaurants: new Map(
      read<Restaurant[]>('restaurants.json').map((restaurant) => [restaurant.id, restaurant]),
    ),
  };
}

export const loadIntents = (): Intent[] => read<Intent[]>('intents.json');

export function dietAllows(diet: Diet, dish: Dish): boolean {
  if (diet === 'veg') return dish.veg_type === 'veg';
  if (diet === 'jain') return dish.veg_type === 'veg' && dish.jain_friendly;
  if (diet === 'eggetarian') return dish.veg_type !== 'nonveg';
  return true;
}
