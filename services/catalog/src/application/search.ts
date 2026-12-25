import {
  dishKind,
  type Profile,
  type SearchRequest,
  type SearchResponse,
  toPaise,
  toRupees,
} from '@twiggy/contracts';
import { isSafeToShow, type Restrictions } from '../domain/eligibility.ts';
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
  const words = wordsOf(request.query);
  const contains = (text: string) => words.every((word) => text.toLowerCase().includes(word));
  const everywhere = inCity.map((restaurant) => ({
    restaurant,
    view: restaurantView(restaurant, profile, now),
  }));

  const candidates = everywhere.filter(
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
    request.veg_only || undefined,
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
        (words.length === 0 || namedByQuery || answers(dish, restaurant, words)) &&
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
      : (deadEnd(
          profile.city,
          request,
          everywhere,
          await repository.dishesOf(inCity.map((restaurant) => restaurant.id)),
          restrictions,
        ) ?? nothingFound(profile.city, request)),
  };
}

/**
 * What no other search gets around: a cuisine or food the city does not have, or a limit below
 * its cheapest dish. Without this a model keeps searching until it runs out of steps.
 */
function deadEnd(
  city: string,
  request: SearchRequest,
  inCity: { restaurant: Restaurant; view: { is_open_now: boolean } }[],
  dishes: Dish[],
  restrictions: Restrictions,
): string | undefined {
  const byId = new Map(inCity.map((found) => [found.restaurant.id, found]));
  const safe = dishes.filter((dish) => isSafeToShow(dish, restrictions));
  const facts: string[] = [];

  if (request.cuisine && !inCity.some((f) => matchesCuisine(f.restaurant, request.cuisine))) {
    const cuisines = [...new Set(inCity.map((found) => found.restaurant.cuisine))].sort();
    facts.push(
      `No restaurant in ${city} has the cuisine "${request.cuisine}"; its cuisines are ${cuisines.join(', ')}.`,
    );
  }

  const words = wordsOf(request.query);
  const matched = (dish: Dish) => {
    const restaurant = byId.get(dish.restaurantId)?.restaurant;
    if (!restaurant) return false;
    const name = restaurant.name.toLowerCase();
    return words.every((word) => name.includes(word)) || answers(dish, restaurant, words);
  };
  if (words.length > 0 && !safe.some(matched)) {
    facts.push(
      words.some((word) => dishKind(word))
        ? `No restaurant in ${city} sells "${words.join(' ')}" that suits the saved diet and allergies, at any price.`
        : `Nothing in ${city} that suits the saved diet and allergies is found by "${words.join(' ')}", at any price.`,
    );
  }

  if (request.max_total !== undefined) {
    const open = safe.filter(
      (dish) => request.include_closed || byId.get(dish.restaurantId)?.view.is_open_now,
    );
    const cheapest = Math.min(...open.map((dish) => charge(dish.pricePaise).total));
    if (open.length > 0 && cheapest > toPaise(request.max_total)) {
      facts.push(
        `Nothing open in ${city} that suits the saved diet and allergies costs ₹${request.max_total} or less with fee and tax; the cheapest comes to ₹${toRupees(cheapest)}.`,
      );
    }
  }

  if (facts.length === 0) return undefined;
  return `${facts.join(' ')} Tell the user this: another search for the same thing will find nothing.`;
}

/**
 * Names the filters in force. The caller may not have set all of them (Genie adds the limit the
 * user stated), and without their names an empty result reads as "nothing suits your diet".
 */
function nothingFound(city: string, request: SearchRequest): string {
  const applied = [
    request.veg_only && 'vegetarian dishes only',
    request.query && `name containing "${request.query}"`,
    request.cuisine && `cuisine "${request.cuisine}"`,
    request.max_price !== undefined && `dish price up to ₹${request.max_price}`,
    request.max_total !== undefined && `total with fee and tax up to ₹${request.max_total}`,
    request.min_spice !== undefined && `spice level at least ${request.min_spice}`,
    request.max_spice !== undefined && `spice level at most ${request.max_spice}`,
    request.max_eta_minutes !== undefined && `delivery within ${request.max_eta_minutes} minutes`,
    request.min_rating !== undefined && `rating at least ${request.min_rating}`,
  ].filter(Boolean);
  if (applied.length === 0) return `No restaurant in ${city} is open right now.`;
  return `Nothing open in ${city} fits these filters on top of the saved diet and allergies: ${applied.join(', ')}. Other dishes may fit without them.`;
}

/** Words that say nothing about which dish is meant. */
const FILLER = new Set(
  'a any breakfast dinner dish dishes food for item items lunch meal some something'.split(' '),
);

const wordsOf = (query: string | undefined): string[] =>
  (query ?? '')
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word && !FILLER.has(word));

/** A dish answers a query by its name, by the kind of food asked for, or by being of the cuisine. */
function answers(dish: Dish, restaurant: Restaurant, words: string[]): boolean {
  if (restaurant.cuisine.toLowerCase() === words.join(' ')) return true;
  const name = dish.name.toLowerCase();
  return words.every((word) => {
    if (name.includes(word) || dishKind(word)?.test(name)) return true;
    if (word === 'jain') return dish.jainFriendly;
    if (word === 'veg' || word === 'vegetarian') return dish.vegType === 'veg';
    if (word === 'spicy' || word === 'teekha') return dish.spiceLevel >= 3;
    return false;
  });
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
