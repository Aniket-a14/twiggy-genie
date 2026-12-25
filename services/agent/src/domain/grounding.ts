/**
 * Holds back a sentence from the model that states what it was never told: a price or a restaurant
 * found in no tool result or message, or advice to save an allergy that is already saved.
 */

/** Sentences and lines, each keeping the space that follows it. */
const BOUNDARY = /(?<=[.!?।]\s|\n)/;
const FINISHED = /(?:[.!?।]\s|\n)$/;
const AMOUNT = /(?:₹|\brs\.?|\binr)\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*rupees\b/gi;
/** "Masala Kitchen 17": two or more capitalised words and a number. */
const NUMBERED_NAME = /\b[A-Z][a-z]*(?: [A-Z][a-z]*)+ \d{1,3}\b/g;
/** "Add soy to your allergy profile", but not "added a dairy-free dish that fits your profile". */
const SAVE_ADVICE =
  /\b(?:add|save|include)(?:ing)?\b(?:(?!\bcart\b)[^.!?])*?\b(?:to|in)\s+your\s+(?:\w+\s+)?profile\b/i;
const ALLERGY = /allerg|soy|gluten|dairy|milk|wheat|nut|egg|shellfish|lactose/i;
/** Fees and limits that are always true here. */
const FIXED_AMOUNTS = [30, 2000];

export type Reason = 'amount' | 'restaurant' | 'saved_allergy';

export interface ReplyFacts {
  /** Anything the model was told: tool results, the user's words, their budget. */
  learn(value: unknown): void;
  problem(sentence: string): Reason | undefined;
}

/** `unsaved` lists allergies the user mentioned that their profile does not hold yet. */
export function replyFacts(unsaved: readonly string[]): ReplyFacts {
  const amounts = new Set<number>(FIXED_AMOUNTS);
  let told = '';

  const numbers = (text: string) =>
    [...text.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map(([found]) => Number(found.replaceAll(',', '')));

  const known = (amount: number) => [...amounts].some((other) => Math.abs(other - amount) < 1);

  /** True when the name, without any capitalised words before it, was seen. */
  const seen = (name: string) => {
    const words = name.split(' ');
    return words
      .slice(0, -2)
      .some((_, start) => told.includes(words.slice(start).join(' ').toLowerCase()));
  };

  return {
    learn(value) {
      if (value === undefined || value === null) return;
      const text = typeof value === 'string' ? value : JSON.stringify(value);
      told += `\n${text.toLowerCase()}`;
      for (const amount of numbers(text)) amounts.add(amount);
    },
    problem(sentence) {
      if (unsaved.length === 0 && SAVE_ADVICE.test(sentence) && ALLERGY.test(sentence)) {
        return 'saved_allergy';
      }
      for (const found of sentence.matchAll(AMOUNT)) {
        if (!known(Number((found[1] ?? found[2] ?? '').replaceAll(',', '')))) return 'amount';
      }
      for (const [name] of sentence.matchAll(NUMBERED_NAME)) {
        if (!seen(name)) return 'restaurant';
      }
      return undefined;
    },
  };
}

/** Checks text as it streams in, releasing each sentence once it is complete. */
export function checkedStream(facts: ReplyFacts, withheld: (reason: Reason) => void) {
  let buffer = '';

  const pass = (sentence: string): string => {
    const reason = facts.problem(sentence);
    if (reason) withheld(reason);
    return reason ? '' : sentence;
  };

  return {
    push(delta: string): string {
      const pieces = (buffer + delta).split(BOUNDARY);
      buffer = FINISHED.test(pieces.at(-1) ?? '') ? '' : (pieces.pop() ?? '');
      return pieces.map(pass).join('');
    },
    flush(): string {
      const rest = buffer;
      buffer = '';
      return rest ? pass(rest) : '';
    },
  };
}

export const checkedText = (facts: ReplyFacts, text: string): string =>
  text
    .split(BOUNDARY)
    .filter((sentence) => !facts.problem(sentence))
    .join('');
