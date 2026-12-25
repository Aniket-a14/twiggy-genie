import { type Profile, toRupees } from '@twiggy/contracts';
import { isOpenAt, type Restrictions } from '../domain/eligibility.ts';
import { distanceKm, travelMinutes } from '../domain/geo.ts';
import type { Dish, Restaurant } from '../domain/model.ts';
import { charge } from '../domain/pricing.ts';

export function restrictionsOf(profile: Profile): Restrictions {
  return {
    diet: profile.diet,
    city: profile.city,
    allergens: profile.allergens,
    unverifiableAllergens: profile.unverifiable_allergens,
  };
}

export function restaurantView(restaurant: Restaurant, profile: Profile, now: number) {
  const km = distanceKm(profile.delivery_location, restaurant);
  return {
    id: restaurant.id,
    name: restaurant.name,
    city: restaurant.city,
    cuisine: restaurant.cuisine,
    rating: round(restaurant.rating),
    price_band: restaurant.priceBand,
    open_hours: restaurant.openHours,
    is_open_now: isOpenAt(restaurant, now),
    distance_km: round(km),
    travel_minutes: travelMinutes(km),
  };
}

export function dishView(dish: Dish) {
  return {
    id: dish.id,
    restaurant_id: dish.restaurantId,
    name: dish.name,
    veg_type: dish.vegType,
    jain_friendly: dish.jainFriendly,
    spice_level: dish.spiceLevel,
    allergens: dish.allergens,
    price: toRupees(dish.pricePaise),
    prep_minutes: dish.prepMinutes,
    rating: round(dish.rating),
  };
}

export function dishMatch(dish: Dish, travel: number) {
  return {
    ...dishView(dish),
    eta_minutes: dish.prepMinutes + travel,
    total_for_one: toRupees(charge(dish.pricePaise).total),
  };
}

export const round = (value: number): number => Math.round(value * 10) / 10;
