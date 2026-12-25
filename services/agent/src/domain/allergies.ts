/**
 * Allergies a user mentions in chat, which may not be in their profile. Read by code, so that they
 * hold even when the model forgets them. Where the words are unclear it excludes more, not less.
 */
import { type Allergen, normaliseAllergens } from '@twiggy/contracts';
import type { SaidMessage } from './limit.ts';

export interface SaidAllergies {
  known: Allergen[];
  /** Things the menu data has no tag for, so their absence cannot be checked. */
  unverifiable: string[];
}

/** Allergies people really have that the dataset has no tag for. */
const UNTAGGED = new Set([
  'fish',
  'sesame',
  'til',
  'mustard',
  'celery',
  'lupin',
  'sulphite',
  'mollusc',
]);
/** "No cheese" is a taste; "no dairy" is a restriction. Only whole groups count without "allergy". */
const GROUPS = new Set([
  'dairy',
  'milk',
  'lactose',
  'gluten',
  'wheat',
  'soy',
  'soya',
  'peanut',
  'peanuts',
  'groundnut',
  'groundnuts',
  'nut',
  'nuts',
  'tree nut',
  'tree nuts',
  'egg',
  'eggs',
  'shellfish',
  'seafood',
]);
const HINDI: Record<string, string> = {
  doodh: 'milk',
  moongphali: 'peanut',
  anda: 'egg',
  kaju: 'cashew',
  badam: 'almond',
};
const SKIPPED = new Set([
  'a',
  'all',
  'an',
  'and',
  'any',
  'bad',
  'food',
  'kind',
  'kinds',
  'my',
  'of',
  'severe',
  'some',
  'the',
]);
/** Words that show nothing was actually named. */
const EMPTY = new Set(['anything', 'it', 'nothing', 'that', 'them', 'these', 'this', 'those']);

/** A list after "allergic to" or "without": "peanuts, dairy and eggs". */
const LIST = '(?<list>[a-z][a-z ,&-]*)';
const ALLERGIC_TO = new RegExp(
  String.raw`(?<negated>\bnot |\bno longer )?\b(?:allergic|allergy|allergies) to\s+${LIST}`,
  'g',
);
const AVOID = new RegExp(String.raw`\b(?:no|without|avoid|can'?t eat|cannot eat)\s+${LIST}`, 'g');
const CALLED =
  /(?:(?<first>[a-z]+) )?(?<last>[a-z]+)[ -](?<kind>allergy|allergies|allergic|intolerant|intolerance|free)\b/g;
const SE_ALLERGY = /(?<last>[a-z]+) se (?:allergy|allergic)\b/g;

export function saidAllergies(messages: SaidMessage[]): SaidAllergies {
  const known = new Set<Allergen>();
  const unverifiable = new Set<string>();

  /** Records a food the data can or cannot check. False when the words name no food. */
  function add(said: string): boolean {
    const food = HINDI[said] ?? said;
    if (food === 'seafood') {
      known.add('shellfish');
      unverifiable.add('fish');
      return true;
    }
    if (UNTAGGED.has(food)) {
      unverifiable.add(food);
      return true;
    }
    const matched = normaliseAllergens([food]).known;
    for (const allergen of matched) known.add(allergen);
    return matched.length > 0;
  }

  /** Reads a list of foods until something that is not one, such as "and order dinner". */
  function readList(list: string, explicit: boolean): void {
    const items = list.split(/,|&|\band\b|\bor\b/);
    for (const [position, item] of items.entries()) {
      const words = item
        .trim()
        .split(/\s+/)
        .filter((word) => word && !SKIPPED.has(word));
      const names = [words.slice(0, 2).join(' '), words[0] ?? ''];
      const named = names.find((name) => name && (explicit || GROUPS.has(name)) && add(name));
      if (named) continue;
      // Something they call an allergy counts even when we do not know the word.
      if (explicit && position === 0 && words[0] && !EMPTY.has(words[0]))
        unverifiable.add(words[0]);
      return;
    }
  }

  for (const message of messages) {
    if (message.role !== 'user' || typeof message.content !== 'string') continue;
    const text = message.content.toLowerCase();
    for (const found of text.matchAll(ALLERGIC_TO)) {
      if (!found.groups?.negated) readList(found.groups?.list ?? '', true);
    }
    for (const found of text.matchAll(AVOID)) readList(found.groups?.list ?? '', false);
    for (const found of text.matchAll(CALLED)) {
      const { first, last = '', kind } = found.groups ?? {};
      const names = [first ? `${first} ${last}` : '', last].filter(Boolean);
      names.some((name) => (kind !== 'free' || GROUPS.has(name)) && add(name));
    }
    for (const found of text.matchAll(SE_ALLERGY)) {
      const last = found.groups?.last ?? '';
      if (!add(last) && !EMPTY.has(last) && !SKIPPED.has(last)) unverifiable.add(last);
    }
  }
  return { known: [...known].sort(), unverifiable: [...unverifiable].sort() };
}
