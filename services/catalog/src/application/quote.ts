import { type Profile, type Quote, toRupees } from '@twiggy/contracts';
import { AppError, notFound } from '@twiggy/service-kit';
import { dishProblems, restaurantProblems } from '../domain/eligibility.ts';
import { charge } from '../domain/pricing.ts';
import type { CatalogRepository } from '../infrastructure/repository.ts';
import { dishView, restaurantView, restrictionsOf } from './views.ts';

export interface QuoteLine {
  dish_id: string;
  quantity: number;
}

export async function quote(
  repository: CatalogRepository,
  profile: Profile,
  lines: QuoteLine[],
  now: number,
): Promise<Quote> {
  const found = new Map(
    (await repository.dishesById(lines.map((line) => line.dish_id))).map((dish) => [dish.id, dish]),
  );
  const items = lines.map((line) => {
    const dish = found.get(line.dish_id);
    if (!dish) throw notFound(`Dish ${line.dish_id}`);
    return { dish, quantity: line.quantity };
  });
  const restaurantIds = new Set(items.map(({ dish }) => dish.restaurantId));
  if (restaurantIds.size > 1) {
    throw new AppError('DIFFERENT_RESTAURANT', 'A cart can hold dishes from one restaurant only');
  }
  const restaurant = await repository.restaurant([...restaurantIds][0] as string);
  if (!restaurant) throw notFound('Restaurant');

  const restrictions = restrictionsOf(profile);
  const charges = charge(
    items.reduce((sum, { dish, quantity }) => sum + dish.pricePaise * quantity, 0),
  );
  const view = restaurantView(restaurant, profile, now);
  return {
    restaurant: view,
    items: items.map(({ dish, quantity }) => ({
      dish: dishView(dish),
      quantity,
      line_total: toRupees(dish.pricePaise * quantity),
      blocked_by: dishProblems(dish, restrictions),
    })),
    blocked_by: restaurantProblems(restaurant, profile.city, now),
    subtotal: toRupees(charges.subtotal),
    delivery_fee: toRupees(charges.deliveryFee),
    tax: toRupees(charges.tax),
    total: toRupees(charges.total),
    eta_minutes: Math.max(...items.map(({ dish }) => dish.prepMinutes)) + view.travel_minutes,
    profile,
  };
}
