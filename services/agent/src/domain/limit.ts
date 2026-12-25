/**
 * The spending limit a user states in chat, such as "under 300". Read by code, so the limit holds
 * even when the model forgets to pass it on.
 */
const AMOUNT = String.raw`(?<marker>rs\.?|inr|₹|rupees)?\s*(?<amount>\d{1,3}(?:,\d{2,3})+|\d{2,6})`;
/** Keeps "within 30 minutes" from reading as money. */
const NOT_MONEY = String.raw`(?!\d|,\d|\s*(?:min|km|kcal|cal|hour|hr|sec|%|percent))`;
/** No order comes to less than this, so a smaller number without a currency is something else. */
const SMALLEST_BARE_AMOUNT = 100;

const PATTERNS = [
  new RegExp(
    String.raw`\b(?:under|below|within|less than|not more than|no more than|max(?:imum)?(?: of)?|up ?to|budget(?: is| of)?|make (?:it|that)(?: under| below)?)\s*${AMOUNT}${NOT_MONEY}`,
    'gi',
  ),
  new RegExp(String.raw`${AMOUNT}\s*(?:rupees|rupaye|rs)?\s*(?:ke andar|se kam|tak)\b`, 'gi'),
];
/** Takes back an earlier limit. The budget saved in the profile still applies. */
const LIFTED =
  /\b(?:no (?:spending |budget |price )?limit|no budget\b|any (?:price|budget|amount)|(?:forget|remove|ignore|drop|lift) (?:the |my |that )?(?:(?:₹|rs\.? ?)?\d+ )?(?:budget|limit))/gi;

/** What the message says last about a limit: an amount, `null` for none, or nothing at all. */
function statedLimit(message: string): number | null | undefined {
  const said: { at: number; limit: number | null }[] = [];
  for (const pattern of PATTERNS) {
    for (const found of message.matchAll(pattern)) {
      const limit = Number(found.groups?.amount?.replaceAll(',', ''));
      if (found.groups?.marker || limit >= SMALLEST_BARE_AMOUNT) {
        said.push({ at: found.index, limit });
      }
    }
  }
  for (const found of message.matchAll(LIFTED)) said.push({ at: found.index, limit: null });
  return said.sort((a, b) => a.at - b.at).at(-1)?.limit;
}

export const readLimit = (message: string): number | undefined => statedLimit(message) ?? undefined;

export interface SaidMessage {
  role: string;
  content: unknown;
}

/** The latest limit stated since the last order was placed. */
export function currentLimit(messages: SaidMessage[], orderPlaced: string): number | undefined {
  for (const message of messages.toReversed()) {
    if (typeof message.content !== 'string') continue;
    if (message.role === 'assistant' && message.content.startsWith(orderPlaced)) return undefined;
    if (message.role !== 'user') continue;
    const limit = statedLimit(message.content);
    if (limit !== undefined) return limit ?? undefined;
  }
  return undefined;
}
