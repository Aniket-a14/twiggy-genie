/**
 * What the user asked to eat, read by code, so that an order summary can say when it is something
 * else. It knows common food words; anything it does not know it leaves alone.
 */
import { DISH_KINDS } from '@twiggy/contracts';
import type { SaidMessage } from './limit.ts';

const FOOD_WORDS = [
  ...'bhaji bhature biryani brownie burger chicken chikki crab custard dabeli dal dosa egg fish idli'.split(
    ' ',
  ),
  ...'jamun khichdi manchurian momo mutton naan noodles paneer paratha pasta pizza prawn puri quinoa'.split(
    ' ',
  ),
  ...'rasmalai rice roll roti salad thali upma vada'.split(' '),
];
const COUNTS: Record<string, number> = {
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  do: 2,
};
const COUNT = String.raw`(\d{1,2}|${Object.keys(COUNTS).join('|')})`;
/** Foods named only to be kept out: "no egg", "allergic to fish", "gluten free". */
const EXCLUDED =
  /\b(?:no|not|without|avoid|except|allergic to|allergy to)\s+(?:[a-z]+(?:\s*(?:,|\band\b|\bor\b)\s*)?)+|\b[a-z]+[ -](?:free|allergy)\b/g;

function matcher(word: string): RegExp | undefined {
  const single =
    word.endsWith('s') && FOOD_WORDS.includes(word.slice(0, -1)) ? word.slice(0, -1) : word;
  if (FOOD_WORDS.includes(single)) return new RegExp(single, 'i');
  return DISH_KINDS.find((kind) => kind.words.includes(word))?.name;
}

interface Wanted {
  /** The user's own words, such as "egg fried rice". */
  label: string;
  matches: RegExp[];
}

export interface Asked {
  wanted: Wanted[];
  quantity: number | undefined;
}

function read(message: string): Asked {
  const text = message.toLowerCase().replace(EXCLUDED, ' ');
  const wanted: Wanted[] = [];
  let quantity: number | undefined;
  for (const phrase of text.split(/[,.;!?&]|\band\b|\bor\b|\baur\b/)) {
    const words = phrase.match(/[a-z0-9]+/g) ?? [];
    const found = words.flatMap((word, at) => {
      const match = matcher(word);
      return match ? [{ at, match }] : [];
    });
    const first = found[0];
    const last = found.at(-1);
    if (!first || !last) continue;
    wanted.push({
      label: words.slice(first.at, last.at + 1).join(' '),
      matches: found.map((entry) => entry.match),
    });
    const joined = words.join(' ');
    const count =
      new RegExp(String.raw`\b${COUNT} (?:plates? (?:of )?)?(?:[a-z]+ )?${words[first.at]}\b`).exec(
        joined,
      ) ?? new RegExp(String.raw`\b${words[last.at]} for ${COUNT}\b`).exec(joined);
    if (count?.[1]) quantity = COUNTS[count[1]] ?? Number(count[1]);
  }
  return { wanted, quantity };
}

/** The latest food the user named since their last order. */
export function currentlyAsked(messages: SaidMessage[], orderPlaced: string): Asked | undefined {
  for (const message of messages.toReversed()) {
    if (typeof message.content !== 'string') continue;
    if (message.role === 'assistant' && message.content.startsWith(orderPlaced)) return undefined;
    if (message.role !== 'user') continue;
    const asked = read(message.content);
    if (asked.wanted.length > 0) return asked;
  }
  return undefined;
}

/** A sentence for the order summary, when the order is not what was asked for. */
export function differenceNote(
  asked: Asked | undefined,
  items: { name: string; quantity: number }[],
): string | undefined {
  if (!asked) return undefined;
  const fits = asked.wanted.some((wanted) =>
    items.some((item) => wanted.matches.every((match) => match.test(item.name))),
  );
  if (!fits) {
    const labels = asked.wanted.map((wanted) => wanted.label).join(' or ');
    return `Please note: you asked for ${labels}, and this order is something else.`;
  }
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  if (asked.quantity && count < asked.quantity) {
    return `Please note: you asked for ${asked.quantity}, and this order has ${count}.`;
  }
  return undefined;
}
