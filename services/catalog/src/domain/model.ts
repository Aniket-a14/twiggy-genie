import type { Allergen, City, VegType } from '@twiggy/contracts';

export interface Restaurant {
  id: string;
  name: string;
  city: City;
  cuisine: string;
  latitude: number;
  longitude: number;
  rating: number;
  priceBand: number;
  openHours: string;
  opensAt: number;
  closesAt: number;
  isOpen: boolean;
}

export interface Dish {
  id: string;
  restaurantId: string;
  name: string;
  vegType: VegType;
  jainFriendly: boolean;
  spiceLevel: number;
  allergens: Allergen[];
  pricePaise: number;
  prepMinutes: number;
  rating: number;
}
