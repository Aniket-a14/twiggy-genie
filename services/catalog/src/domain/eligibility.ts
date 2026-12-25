/**
 * The only place that decides whether a user may order something.
 * Cart and order never repeat these rules; they ask for a quote.
 */
import type { Allergen, BlockReason, City, Diet } from '@twiggy/contracts';
import { isWithinHours } from './hours.ts';
import type { Dish, Restaurant } from './model.ts';

export interface Restrictions {
  diet: Diet;
  city: City;
  allergens: readonly Allergen[];
  /** Declared allergens the data has no tag for, so no dish can be shown to be free of them. */
  unverifiableAllergens: readonly string[];
}

const ALLOWED_BY_DIET: Record<Diet, (dish: Dish) => boolean> = {
  veg: (dish) => dish.vegType === 'veg',
  eggetarian: (dish) => dish.vegType !== 'nonveg',
  jain: (dish) => dish.vegType === 'veg' && dish.jainFriendly,
  nonveg: () => true,
};

export function isOpenAt(restaurant: Restaurant, now: number): boolean {
  return restaurant.isOpen && isWithinHours(restaurant.opensAt, restaurant.closesAt, now);
}

export function restaurantProblems(restaurant: Restaurant, city: City, now: number): BlockReason[] {
  const problems: BlockReason[] = [];
  if (restaurant.city !== city) {
    problems.push({
      code: 'OUT_OF_CITY',
      message: `${restaurant.name} is in ${restaurant.city}, which does not deliver to ${city}`,
    });
  }
  if (!isOpenAt(restaurant, now)) {
    problems.push({
      code: 'RESTAURANT_CLOSED',
      message: `${restaurant.name} is closed and is not taking orders`,
    });
  }
  return problems;
}

/** Whether the dish may be shown to this user at all. */
export function isSafeToShow(dish: Dish, restrictions: Restrictions): boolean {
  return (
    ALLOWED_BY_DIET[restrictions.diet](dish) &&
    !dish.allergens.some((allergen) => restrictions.allergens.includes(allergen))
  );
}

/** Everything that stops this dish being ordered. */
export function dishProblems(dish: Dish, restrictions: Restrictions): BlockReason[] {
  const problems: BlockReason[] = [];
  if (!ALLOWED_BY_DIET[restrictions.diet](dish)) {
    problems.push({
      code: 'DIET_CONFLICT',
      message: `${dish.name} is not suitable for a ${restrictions.diet} diet`,
    });
  }
  const conflicts = dish.allergens.filter((allergen) => restrictions.allergens.includes(allergen));
  if (conflicts.length > 0) {
    problems.push({
      code: 'ALLERGEN_CONFLICT',
      message: `${dish.name} contains ${conflicts.join(', ').replaceAll('_', ' ')}`,
    });
  }
  if (restrictions.unverifiableAllergens.length > 0) {
    problems.push({
      code: 'ALLERGEN_UNVERIFIABLE',
      message: `Ordering is blocked: the menu data cannot confirm that any dish is free of ${restrictions.unverifiableAllergens.join(', ')}`,
    });
  }
  return problems;
}
