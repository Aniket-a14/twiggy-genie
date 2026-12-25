/**
 * The spending limit a user states in chat, such as "under 300". Read by code, so the limit holds
 * even when the model forgets to pass it on.
 */
const AMOUNT = String.raw`(?:rs\.?|inr|₹|rupees)?\s*(\d{1,3}(?:,\d{2,3})+|\d{2,6})`;
/** Keeps "within 30 minutes" from reading as money. */
const NOT_MONEY = String.raw`(?!\d|,\d|\s*(?:min|km|hour|hr|sec|%|percent))`;

const PATTERNS = [
  new RegExp(
    String.raw`\b(?:under|below|within|less than|not more than|no more than|max(?:imum)?(?: of)?|up ?to|budget(?: is| of)?)\s*${AMOUNT}${NOT_MONEY}`,
    'i',
  ),
  new RegExp(String.raw`${AMOUNT}\s*(?:rupees|rupaye|rs)?\s*(?:ke andar|se kam|tak)\b`, 'i'),
];

export function readLimit(message: string): number | undefined {
  for (const pattern of PATTERNS) {
    const found = pattern.exec(message)?.[1];
    if (found) return Number(found.replaceAll(',', ''));
  }
  return undefined;
}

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
    const limit = readLimit(message.content);
    if (limit !== undefined) return limit;
  }
  return undefined;
}
