/** Words people use for a kind of food, and the dish names that belong to it. */
export const DISH_KINDS: { words: string[]; name: RegExp }[] = [
  {
    words: ['dessert', 'desserts', 'sweet', 'sweets', 'meetha', 'mithai'],
    name: /jamun|rasmalai|brownie|custard|chikki/i,
  },
  { words: ['chaat', 'snack', 'snacks'], name: /chaat|pani puri|bhel|dabeli|vada pav/i },
  { words: ['chinese'], name: /noodles|manchurian|fried rice|kung pao|chilli paneer|schezwan/i },
  { words: ['seafood'], name: /fish|prawn|crab/i },
  { words: ['chawal'], name: /rice|biryani|khichdi/i },
  { words: ['anda'], name: /egg/i },
  { words: ['murgh', 'murg'], name: /chicken/i },
];

export const dishKind = (word: string): RegExp | undefined =>
  DISH_KINDS.find((kind) => kind.words.includes(word))?.name;
