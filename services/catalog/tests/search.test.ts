import type { Profile, SearchRequest } from '@twiggy/contracts';
import { describe, expect, it } from 'vitest';
import { search } from '../src/application/search.ts';
import type { Dish, Restaurant } from '../src/domain/model.ts';
import type { CatalogRepository } from '../src/infrastructure/repository.ts';

const restaurant: Restaurant = {
  id: 'R001',
  name: 'Test kitchen',
  city: 'Pune',
  cuisine: 'South Indian',
  latitude: 18.5,
  longitude: 73.8,
  rating: 4,
  priceBand: 2,
  openHours: '10:00-23:00',
  opensAt: 600,
  closesAt: 1380,
  isOpen: true,
};
const dish: Dish = {
  id: 'D0001',
  restaurantId: 'R001',
  name: 'Idli Sambar',
  vegType: 'veg',
  jainFriendly: false,
  spiceLevel: 1,
  allergens: [],
  pricePaise: 20_000,
  prepMinutes: 15,
  rating: 4,
};
const repository: CatalogRepository = {
  restaurantsIn: async () => [restaurant],
  restaurant: async () => restaurant,
  dishesOf: async () => [dish],
  dishesById: async () => [dish],
};
const profile: Profile = {
  user_id: '00000000-0000-4000-8000-000000000000',
  name: 'Test',
  email: null,
  diet: 'veg',
  allergens: [],
  unverifiable_allergens: [],
  city: 'Pune',
  budget: null,
  delivery_location: { latitude: 18.52, longitude: 73.85, label: 'Pune city centre' },
  version: 1,
};
const find = (request: Partial<SearchRequest>, now = 1170) =>
  search(repository, profile, { limit: 8, ...request }, now);

describe('an empty search says which filters emptied it', () => {
  it('names a limit the caller may not know it passed', async () => {
    const result = await find({ max_total: 150 });
    expect(result.restaurants).toEqual([]);
    expect(result.notice).toContain('total with fee and tax up to ₹150');
    expect(result.notice).toContain('Other dishes may fit without them');
  });

  it('shows that words are matched against names, not read as a diet', async () => {
    const result = await find({ query: 'jain' });
    expect(result.notice).toContain('name containing "jain"');
  });

  it('says so when everything is closed and no filter was given', async () => {
    const result = await find({}, 60);
    expect(result.notice).toBe('No restaurant in Pune is open right now.');
  });
});

describe('the veg filter', () => {
  const eater: Profile = { ...profile, diet: 'nonveg' };
  const chicken: Dish = { ...dish, id: 'D0002', name: 'Chicken Curry', vegType: 'nonveg' };
  const both: CatalogRepository = { ...repository, dishesOf: async () => [dish, chicken] };
  const names = async (request: Partial<SearchRequest>) => {
    const result = await search(both, eater, { limit: 8, ...request }, 1170);
    return result.restaurants.flatMap((found) => found.matching_dishes.map((match) => match.name));
  };

  it('leaves out other dishes for someone who eats them', async () => {
    expect(await names({})).toContain('Chicken Curry');
    expect(await names({ veg_only: true })).toEqual(['Idli Sambar']);
  });

  it('is named when nothing is left', async () => {
    const meatOnly = { ...repository, dishesOf: async () => [chicken] };
    const result = await search(meatOnly, eater, { limit: 8, veg_only: true }, 1170);
    expect(result.restaurants).toEqual([]);
    expect(result.notice).toContain('vegetarian dishes only');
  });
});

describe('search words', () => {
  const found = async (query: string) => (await find({ query })).total_restaurants;

  it('knows a kind of food, a cuisine and a diet, not only names', async () => {
    expect(await found('idli')).toBe(1);
    expect(await found('south indian')).toBe(1);
    expect(await found('breakfast idli')).toBe(1);
    expect(await found('dessert')).toBe(0);
    expect(await found('jain')).toBe(0);
    expect(await found('spicy')).toBe(0);
  });
});
