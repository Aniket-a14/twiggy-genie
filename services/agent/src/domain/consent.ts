/**
 * Whether a message answers a yes or no question. Deliberately strict: the whole message has to be
 * an answer, so "yes, but make it two" or "is that yes?" is not consent to anything.
 */
export type Reply = 'yes' | 'no' | 'other';

const YES = [
  'yes',
  'y',
  'yeah',
  'yep',
  'yup',
  'sure',
  'confirm',
  'confirmed',
  'place it',
  'place order',
  'place the order',
  'order it',
  'go ahead',
  'do it',
  'haan',
  'haanji',
  'han',
  // A bare "ha" is left out: it is as likely to be a laugh as a yes.
  'ha ji',
  'ha kar do',
  'theek hai',
  'thik hai',
  'kar do',
  'order karo',
  'order kar do',
  'confirm kar do',
  'confirm karo',
  'हाँ',
  'हां',
  'ठीक है',
];
const NO = [
  'no',
  'n',
  'nope',
  'nah',
  'cancel',
  'cancel it',
  'cancel that',
  'stop',
  'dont',
  'do not',
  'dont place it',
  'do not place it',
  'dont order',
  'not now',
  'wait',
  'leave it',
  'nahi',
  'nahin',
  'mat karo',
  'rehne do',
  'नहीं',
];
/** Words that change nothing either way. "ok" alone is too vague to spend money on. */
const FILLER = ['please', 'pls', 'thanks', 'thank you', 'ok', 'okay', 'ji', 'jee', 'now', 'then'];

const LONGEST = 8;

export function readReply(message: string): Reply {
  if (message.includes('?')) return 'other';
  const words = message
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);
  if (words.length === 0 || words.length > LONGEST) return 'other';
  if (isMadeOf(words, YES)) return 'yes';
  if (isMadeOf(words, NO)) return 'no';
  return 'other';
}

/** True when the words split into answer phrases and filler, with at least one answer. */
function isMadeOf(words: string[], answers: string[]): boolean {
  const reachable = (start: number, answered: boolean): boolean => {
    if (start === words.length) return answered;
    for (let end = start + 1; end <= words.length; end++) {
      const phrase = words.slice(start, end).join(' ');
      if (answers.includes(phrase) && reachable(end, true)) return true;
      if (FILLER.includes(phrase) && reachable(end, answered)) return true;
    }
    return false;
  };
  return reachable(0, false);
}
