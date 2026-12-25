'use client';

import { ALLERGENS, CITIES, DIETS } from '@twiggy/contracts/vocabulary';
import { Field, Input, inputClass } from '@/components/ui/field';

const DIET_LABELS = {
  veg: 'Vegetarian',
  jain: 'Jain',
  eggetarian: 'Eggetarian',
  nonveg: 'Non-vegetarian',
} as const;

export interface FoodProfile {
  diet: string;
  allergens: string[];
  city: string;
  budget: string;
}

export function ProfileFields({
  value,
  onChange,
}: {
  value: FoodProfile;
  onChange: (next: FoodProfile) => void;
}) {
  const set = (change: Partial<FoodProfile>) => onChange({ ...value, ...change });
  const toggle = (allergen: string, on: boolean) =>
    set({
      allergens: on
        ? [...value.allergens, allergen]
        : value.allergens.filter((entry) => entry !== allergen),
    });

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Diet">
          <select
            className={inputClass}
            value={value.diet}
            onChange={(event) => set({ diet: event.target.value })}
          >
            {DIETS.map((diet) => (
              <option key={diet} value={diet}>
                {DIET_LABELS[diet]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="City">
          <select
            className={inputClass}
            value={value.city}
            onChange={(event) => set({ city: event.target.value })}
          >
            {CITIES.map((city) => (
              <option key={city}>{city}</option>
            ))}
          </select>
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Allergies</legend>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map((allergen) => (
            <label
              key={allergen}
              className="flex cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm has-checked:border-brand has-checked:bg-brand-soft"
            >
              <input
                type="checkbox"
                checked={value.allergens.includes(allergen)}
                onChange={(event) => toggle(allergen, event.target.checked)}
                className="accent-brand"
              />
              {allergen.replace('_', ' ')}
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Budget per order (₹, optional)" hint="Includes delivery fee and tax">
        <Input
          type="number"
          min={1}
          inputMode="numeric"
          value={value.budget}
          onChange={(event) => set({ budget: event.target.value })}
        />
      </Field>
    </>
  );
}
