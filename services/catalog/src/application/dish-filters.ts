import { type Allergen, normaliseAllergens, toPaise } from '@twiggy/contracts';
import type { Restrictions } from '../domain/eligibility.ts';
import { isSafeToShow } from '../domain/eligibility.ts';
import type { Dish } from '../domain/model.ts';

export interface DishFilters {
  veg_only?: boolean | undefined;
  max_price?: number | undefined;
  min_spice?: number | undefined;
  max_spice?: number | undefined;
  exclude_allergens?: string[] | undefined;
}

/** A request can only tighten the profile's restrictions, never loosen them. */
export function tighten(restrictions: Restrictions, extra: readonly string[] = []): Restrictions {
  const { known, unverifiable } = normaliseAllergens(extra);
  return {
    ...restrictions,
    allergens: [...new Set<Allergen>([...restrictions.allergens, ...known])],
    unverifiableAllergens: [...new Set([...restrictions.unverifiableAllergens, ...unverifiable])],
  };
}

export function matchesFilters(dish: Dish, restrictions: Restrictions, filters: DishFilters) {
  return (
    isSafeToShow(dish, restrictions) &&
    (!filters.veg_only || dish.vegType === 'veg') &&
    (filters.max_price === undefined || dish.pricePaise <= toPaise(filters.max_price)) &&
    (filters.min_spice === undefined || dish.spiceLevel >= filters.min_spice) &&
    (filters.max_spice === undefined || dish.spiceLevel <= filters.max_spice)
  );
}

export function unverifiableNotice(restrictions: Restrictions): string | null {
  if (restrictions.unverifiableAllergens.length === 0) return null;
  return `The menu data cannot confirm that any dish is free of ${restrictions.unverifiableAllergens.join(', ')}, so ordering is blocked. These dishes are for browsing only.`;
}
