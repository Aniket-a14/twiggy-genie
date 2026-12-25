'use client';

import { ALLERGENS, CITIES, DIETS } from '@twiggy/contracts/vocabulary';
import { ShieldAlert } from 'lucide-react';
import { Field, Input, inputClass } from '@/components/ui/field';
import { cn } from '@/lib/utils';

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
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
        <legend className="mb-2 flex items-center gap-1.5 font-mono text-xs font-bold text-ink">
          <ShieldAlert className="size-3.5 text-nonveg" aria-hidden="true" />
          <span>Allergies (tick any to block)</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map((allergen) => {
            const checked = value.allergens.includes(allergen);
            return (
              <label
                key={allergen}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-[2px] border px-2.5 py-1.5 font-mono text-xs font-bold transition-colors',
                  checked
                    ? 'border-nonveg bg-bill-pink text-nonveg'
                    : 'border-ink/40 bg-thermal text-ink hover:border-ink hover:bg-bill-yellow/60',
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => toggle(allergen, event.target.checked)}
                  className="accent-nonveg"
                />
                <span>{allergen.replace('_', ' ')}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <Field label="Budget per order (₹, optional)" hint="Includes delivery fee and tax">
        <Input
          type="number"
          min={1}
          inputMode="numeric"
          placeholder="e.g. 500"
          value={value.budget}
          onChange={(event) => set({ budget: event.target.value })}
        />
      </Field>
    </div>
  );
}
