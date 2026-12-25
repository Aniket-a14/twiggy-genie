import type { MenuRequest, MenuResponse, Profile } from '@twiggy/contracts';
import { notFound } from '@twiggy/service-kit';
import { restaurantProblems } from '../domain/eligibility.ts';
import type { CatalogRepository } from '../infrastructure/repository.ts';
import { matchesFilters, tighten, unverifiableNotice } from './dish-filters.ts';
import { dishMatch, restaurantView, restrictionsOf } from './views.ts';

export async function menu(
  repository: CatalogRepository,
  profile: Profile,
  request: MenuRequest,
  now: number,
): Promise<MenuResponse> {
  const restaurant = await repository.restaurant(request.restaurant_id);
  if (!restaurant) throw notFound('Restaurant');
  const restrictions = tighten(restrictionsOf(profile), request.exclude_allergens);
  const all = await repository.dishesOf([restaurant.id]);
  const shown = all.filter((dish) => matchesFilters(dish, restrictions, request));
  const view = restaurantView(restaurant, profile, now);
  const notices = [
    ...restaurantProblems(restaurant, profile.city, now).map((problem) => problem.message),
    unverifiableNotice(restrictions),
  ].filter(Boolean);
  return {
    restaurant: view,
    dishes: shown.map((dish) => dishMatch(dish, view.travel_minutes)),
    hidden_dish_count: all.length - shown.length,
    notice: notices.length ? notices.join(' ') : null,
  };
}
