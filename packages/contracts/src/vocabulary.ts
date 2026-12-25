import { z } from 'zod';

export const DIETS = ['veg', 'jain', 'eggetarian', 'nonveg'] as const;
export const VEG_TYPES = ['veg', 'egg', 'nonveg'] as const;
export const ALLERGENS = [
  'dairy',
  'gluten',
  'soy',
  'peanut',
  'tree_nut',
  'egg',
  'shellfish',
] as const;
export const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'] as const;

export const dietSchema = z.enum(DIETS);
export const vegTypeSchema = z.enum(VEG_TYPES);
export const allergenSchema = z.enum(ALLERGENS);
export const citySchema = z.enum(CITIES);

export type Diet = z.infer<typeof dietSchema>;
export type VegType = z.infer<typeof vegTypeSchema>;
export type Allergen = z.infer<typeof allergenSchema>;
export type City = z.infer<typeof citySchema>;

const CITY_ALIASES: Record<string, City> = {
  bengaluru: 'Bengaluru',
  bangalore: 'Bengaluru',
  blr: 'Bengaluru',
  mumbai: 'Mumbai',
  bombay: 'Mumbai',
  delhi: 'Delhi',
  'new delhi': 'Delhi',
  hyderabad: 'Hyderabad',
  chennai: 'Chennai',
  madras: 'Chennai',
  pune: 'Pune',
  poona: 'Pune',
};

const ALLERGEN_ALIASES: Record<string, readonly Allergen[]> = {
  dairy: ['dairy'],
  milk: ['dairy'],
  lactose: ['dairy'],
  cheese: ['dairy'],
  butter: ['dairy'],
  ghee: ['dairy'],
  curd: ['dairy'],
  paneer: ['dairy'],
  gluten: ['gluten'],
  wheat: ['gluten'],
  maida: ['gluten'],
  soy: ['soy'],
  soya: ['soy'],
  soybean: ['soy'],
  tofu: ['soy'],
  peanut: ['peanut'],
  groundnut: ['peanut'],
  'tree nut': ['tree_nut'],
  treenut: ['tree_nut'],
  cashew: ['tree_nut'],
  almond: ['tree_nut'],
  walnut: ['tree_nut'],
  pistachio: ['tree_nut'],
  // "Nuts" is ambiguous, so it takes the stricter reading.
  nut: ['peanut', 'tree_nut'],
  egg: ['egg'],
  shellfish: ['shellfish'],
  'shell fish': ['shellfish'],
  prawn: ['shellfish'],
  shrimp: ['shellfish'],
  crab: ['shellfish'],
  lobster: ['shellfish'],
};

const NO_ALLERGEN = new Set(['', 'none', 'no', 'nil', 'na', 'n/a']);

const tidy = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ');

export function normaliseCity(value: string): City | undefined {
  return CITY_ALIASES[tidy(value)];
}

export interface NormalisedAllergens {
  known: Allergen[];
  /** Allergens the dataset has no tag for. They can never be verified as absent. */
  unverifiable: string[];
}

export function normaliseAllergens(values: readonly string[]): NormalisedAllergens {
  const known = new Set<Allergen>();
  const unverifiable = new Set<string>();
  for (const value of values) {
    const key = tidy(value);
    if (NO_ALLERGEN.has(key)) continue;
    const match = ALLERGEN_ALIASES[key] ?? ALLERGEN_ALIASES[key.replace(/s$/, '')];
    if (match) for (const allergen of match) known.add(allergen);
    else unverifiable.add(key);
  }
  return { known: [...known].sort(), unverifiable: [...unverifiable].sort() };
}
