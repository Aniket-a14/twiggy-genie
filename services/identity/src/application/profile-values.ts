import {
  type City,
  type evalTokenRequestSchema,
  normaliseAllergens,
  normaliseCity,
  toPaise,
} from '@twiggy/contracts';
import { AppError } from '@twiggy/service-kit';
import type { z } from 'zod';

type NewProfile = z.infer<typeof evalTokenRequestSchema>;

export function requireCity(value: string): City {
  const city = normaliseCity(value);
  if (!city) {
    throw new AppError('UNKNOWN_CITY', 'Twiggy does not deliver in that city', {
      supported: ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'],
    });
  }
  return city;
}

export function allergenColumns(values: readonly string[]) {
  const { known, unverifiable } = normaliseAllergens(values);
  return { allergens: known, unverifiableAllergens: unverifiable };
}

export function toProfileRow(profile: NewProfile) {
  return {
    diet: profile.diet,
    city: requireCity(profile.city),
    budgetPaise: profile.budget == null ? null : toPaise(profile.budget),
    ...allergenColumns(profile.allergens ?? []),
  };
}
