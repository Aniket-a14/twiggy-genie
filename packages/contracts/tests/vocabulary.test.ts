import { describe, expect, it } from 'vitest';
import { normaliseAllergens, normaliseCity, toPaise } from '../src/index.ts';

describe('normaliseCity', () => {
  it.each([
    ['Bangalore', 'Bengaluru'],
    [' bengaluru ', 'Bengaluru'],
    ['BOMBAY', 'Mumbai'],
    ['New Delhi', 'Delhi'],
  ])('maps %s to %s', (input, expected) => expect(normaliseCity(input)).toBe(expected));

  it('does not guess an unknown city', () => expect(normaliseCity('Kolkata')).toBeUndefined());
});

describe('normaliseAllergens', () => {
  it.each([
    ['peanuts', ['peanut']],
    ['Peanut', ['peanut']],
    ['tree_nut', ['tree_nut']],
    ['Tree Nuts', ['tree_nut']],
    ['tree-nuts', ['tree_nut']],
    ['nuts', ['peanut', 'tree_nut']],
    ['Milk', ['dairy']],
    ['eggs', ['egg']],
    ['prawns', ['shellfish']],
  ])('maps %s', (input, known) =>
    expect(normaliseAllergens([input])).toEqual({ known, unverifiable: [] }),
  );

  it('keeps allergens the dataset cannot verify instead of dropping them', () =>
    expect(normaliseAllergens(['fish', 'Sesame', 'peanut'])).toEqual({
      known: ['peanut'],
      unverifiable: ['fish', 'sesame'],
    }));

  it('treats "none" as no allergen', () =>
    expect(normaliseAllergens(['none', ''])).toEqual({ known: [], unverifiable: [] }));
});

it('converts rupees without floating point drift', () => expect(toPaise(390.15)).toBe(39015));
