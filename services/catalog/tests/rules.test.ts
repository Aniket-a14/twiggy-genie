import { ALLERGENS, DIETS, type VegType } from '@twiggy/contracts';
import { describe, expect, it } from 'vitest';
import { tighten } from '../src/application/dish-filters.ts';
import { dishProblems, isSafeToShow, restaurantProblems } from '../src/domain/eligibility.ts';
import { distanceKm, travelMinutes } from '../src/domain/geo.ts';
import {
  createClock,
  indiaMinutes,
  isWithinHours,
  parseClock,
  parseOpenHours,
} from '../src/domain/hours.ts';
import type { Dish, Restaurant } from '../src/domain/model.ts';
import { charge } from '../src/domain/pricing.ts';

const dish = (over: Partial<Dish> = {}): Dish => ({
  id: 'D0001',
  restaurantId: 'R001',
  name: 'Test dish',
  vegType: 'veg',
  jainFriendly: false,
  spiceLevel: 2,
  allergens: [],
  pricePaise: 20_000,
  prepMinutes: 15,
  rating: 4,
  ...over,
});
const open: Restaurant = {
  id: 'R001',
  name: 'Test kitchen',
  city: 'Pune',
  cuisine: 'Chinese',
  latitude: 18.5,
  longitude: 73.8,
  rating: 4,
  priceBand: 2,
  openHours: '10:00-23:00',
  opensAt: 600,
  closesAt: 1380,
  isOpen: true,
};
const nobody = { city: 'Pune', allergens: [], unverifiableAllergens: [] } as const;
const codes = (problems: { code: string }[]) => problems.map((problem) => problem.code);

describe('diet rules', () => {
  const allowed: Record<(typeof DIETS)[number], VegType[]> = {
    veg: ['veg'],
    jain: [],
    eggetarian: ['veg', 'egg'],
    nonveg: ['veg', 'egg', 'nonveg'],
  };
  for (const diet of DIETS) {
    it.each(['veg', 'egg', 'nonveg'] as const)(`${diet} and %s food`, (vegType) => {
      const result = isSafeToShow(dish({ vegType }), { ...nobody, diet });
      expect(result).toBe(allowed[diet].includes(vegType));
    });
  }
  it('allows a jain only dishes marked jain friendly', () => {
    expect(isSafeToShow(dish({ jainFriendly: true }), { ...nobody, diet: 'jain' })).toBe(true);
  });
  it('never treats a non-vegetarian dish as jain, even if wrongly flagged', () => {
    const bad = dish({ vegType: 'nonveg', jainFriendly: true });
    expect(isSafeToShow(bad, { ...nobody, diet: 'jain' })).toBe(false);
  });
});

describe('allergen rules', () => {
  it.each(ALLERGENS)('blocks a dish containing %s', (allergen) => {
    const restrictions = { ...nobody, diet: 'nonveg', allergens: [allergen] } as const;
    const item = dish({ allergens: [allergen] });
    expect(isSafeToShow(item, restrictions)).toBe(false);
    expect(codes(dishProblems(item, restrictions))).toEqual(['ALLERGEN_CONFLICT']);
  });
  it('blocks ordering, but not browsing, for an allergen the data cannot verify', () => {
    const restrictions = { ...nobody, diet: 'nonveg', unverifiableAllergens: ['fish'] } as const;
    expect(isSafeToShow(dish(), restrictions)).toBe(true);
    expect(codes(dishProblems(dish(), restrictions))).toEqual(['ALLERGEN_UNVERIFIABLE']);
  });
  it('lets a request add restrictions but never remove the profile ones', () => {
    const profile = { ...nobody, diet: 'veg', allergens: ['dairy'] } as const;
    expect(tighten(profile, []).allergens).toEqual(['dairy']);
    expect(tighten(profile, ['peanuts']).allergens).toEqual(['dairy', 'peanut']);
    expect(tighten(profile, ['sesame']).unverifiableAllergens).toEqual(['sesame']);
  });
});

describe('restaurant availability', () => {
  it('accepts an open restaurant in the city', () => {
    expect(restaurantProblems(open, 'Pune', parseClock('19:30'))).toEqual([]);
  });
  it('refuses one marked closed at any hour', () => {
    expect(codes(restaurantProblems({ ...open, isOpen: false }, 'Pune', 720))).toEqual([
      'RESTAURANT_CLOSED',
    ]);
  });
  it('refuses one outside the user city', () => {
    expect(codes(restaurantProblems(open, 'Delhi', 720))).toEqual(['OUT_OF_CITY']);
  });
  it.each([
    ['09:59', false],
    ['10:00', true],
    ['22:59', true],
    ['23:00', false],
  ])('10:00-23:00 at %s', (time, expected) => {
    expect(isWithinHours(600, 1380, parseClock(time))).toBe(expected);
  });
  it.each([
    ['17:59', false],
    ['18:00', true],
    ['00:30', true],
    ['01:59', true],
    ['02:00', false],
  ])('overnight 18:00-02:00 at %s', (time, expected) => {
    const { opensAt, closesAt } = parseOpenHours('18:00-02:00');
    expect(isWithinHours(opensAt, closesAt, parseClock(time))).toBe(expected);
  });
  it('reads the clock in India time, and honours a fixed value', () => {
    expect(indiaMinutes(new Date('2026-12-25T20:00:00Z'))).toBe(parseClock('01:30'));
    expect(createClock('19:30')()).toBe(1170);
    expect(() => createClock('25:00')).toThrow();
  });
});

describe('charges and delivery', () => {
  it('adds the fee and 5% tax, rounding to a paisa', () => {
    expect(charge(25_710)).toEqual({
      subtotal: 25_710,
      deliveryFee: 3_000,
      tax: 1_286,
      total: 29_996,
    });
    expect(charge(0).total).toBe(0);
  });
  it('estimates travel at 20 km/h, rounded up', () => {
    const km = distanceKm(
      { latitude: 18.5, longitude: 73.8 },
      { latitude: 18.59, longitude: 73.8 },
    );
    expect(km).toBeCloseTo(10, 0);
    expect(travelMinutes(10)).toBe(30);
    expect(travelMinutes(0.1)).toBe(1);
  });
});
