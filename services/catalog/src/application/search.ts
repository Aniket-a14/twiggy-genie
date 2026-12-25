import { type Profile, type SearchRequest, type SearchResponse, toPaise } from '@twiggy/contracts';
import type { Dish, Restaurant } from '../domain/model.ts';
import { charge } from '../domain/pricing.ts';
import type { CatalogRepository } from '../infrastructure/repository.ts';
import { matchesFilters, tighten, unverifiableNotice } from './dish-filters.ts';
import { dishMatch, restaurantView, restrictionsOf } from './views.ts';

const DISHES_PER_RESTAURANT = 3;

export async function search(
  repository: CatalogRepository,
  profile: Profile,
  request: SearchRequest,
  now: number,
): Promise<SearchResponse> {
  const inCity = await repository.restaurantsIn(profile.city);
  const restrictions = tighten(restrictionsOf(profile), request.exclude_allergens);
  const words = (request.query ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  const contains = (text: string) => words.every((word) => text.toLowerCase().includes(word));

  const candidates = inCity
    .map((restaurant) => ({ restaurant, view: restaurantView(restaurant, profile, now) }))
    .filter(
      ({ restaurant, view }) =>
        (request.include_closed || view.is_open_now) &&
        matchesCuisine(restaurant, request.cuisine) &&
        (request.min_rating === undefined || view.rating >= request.min_rating),
    );
  const allDishes = candidates.length
    ? await repository.dishesOf(candidates.map(({ restaurant }) => restaurant.id))
    : [];
  const byRestaurant = Map.groupBy(allDishes, (dish) => dish.restaurantId);

  const filtersDishes = [
    request.max_price,
    request.max_total,
    request.min_spice,
    request.max_spice,
    request.max_eta_minutes,
  ].some((value) => value !== undefined);

  const results = candidates.flatMap(({ restaurant, view }) => {
    const namedByQuery = words.length > 0 && contains(restaurant.name);
    const matching = (byRestaurant.get(restaurant.id) ?? []).filter(
      (dish) =>
        matchesFilters(dish, restrictions, request) &&
        (words.length === 0 || namedByQuery || contains(dish.name)) &&
        (request.max_total === undefined ||
          charge(dish.pricePaise).total <= toPaise(request.max_total)) &&
        (request.max_eta_minutes === undefined ||
          dish.prepMinutes + view.travel_minutes <= request.max_eta_minutes),
    );
    if (matching.length === 0 && (filtersDishes || words.length > 0) && !namedByQuery) return [];
    return [
      {
        ...view,
        matching_dish_count: matching.length,
        matching_dishes: bestOf(matching).map((dish) => dishMatch(dish, view.travel_minutes)),
      },
    ];
  });

  results.sort(
    (a, b) =>
      Number(b.matching_dish_count > 0) - Number(a.matching_dish_count > 0) ||
      b.rating - a.rating ||
      a.travel_minutes - b.travel_minutes,
  );

  return {
    city: profile.city,
    restaurants: results.slice(0, request.limit),
    total_restaurants: results.length,
    available_cuisines: [...new Set(inCity.map((restaurant) => restaurant.cuisine))].sort(),
    notice: results.length
      ? unverifiableNotice(restrictions)
      : `Nothing in ${profile.city} matches all of these filters together with the saved diet and allergens.`,
  };
}

const matchesCuisine = (restaurant: Restaurant, cuisine: string | undefined) =>
  !cuisine || restaurant.cuisine.toLowerCase().includes(cuisine.trim().toLowerCase());

/** The best rated, cheaper first, one per dish name so the list has variety. */
function bestOf(dishes: Dish[]): Dish[] {
  const sorted = [...dishes].sort(
    (a, b) => b.rating - a.rating || a.pricePaise - b.pricePaise || a.id.localeCompare(b.id),
  );
  const names = new Map<string, Dish>();
  for (const dish of sorted) {
    const name = dish.name.replace(/\s*\(.*\)$/, '');
    if (!names.has(name)) names.set(name, dish);
  }
  return [...names.values()].slice(0, DISHES_PER_RESTAURANT);
}
