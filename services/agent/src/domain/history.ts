import type { ModelMessage } from 'ai';

const KEPT_MESSAGES = 40;
const DETAILED_TURNS = 2;
const OMITTED = 'Earlier result left out. Call the tool again if you need it.';

/**
 * The part of a conversation worth sending to the model. It starts at a user message, so a tool
 * result is never separated from its call, and old results are shortened to save tokens.
 */
export function relevantHistory(messages: ModelMessage[]): ModelMessage[] {
  const recent = messages.slice(-KEPT_MESSAGES);
  const start = recent.findIndex((message) => message.role === 'user');
  if (start < 0) return [];
  const kept = recent.slice(start);
  const turns = kept.flatMap((message, index) => (message.role === 'user' ? [index] : []));
  const detailedFrom = turns.at(-DETAILED_TURNS) ?? 0;

  return kept.map((message, index) => {
    if (index >= detailedFrom || message.role !== 'tool') return message;
    return {
      ...message,
      content: message.content.map((part) =>
        part.type === 'tool-result'
          ? { ...part, output: { type: 'text' as const, value: OMITTED } }
          : part,
      ),
    };
  });
}

/** Tool results as the model sees them: the same facts in fewer tokens, without confirmation ids. */
export function forModel(data: unknown): unknown {
  return JSON.parse(
    JSON.stringify(data, (key, value) => (NOISE.has(key) || value === null ? undefined : value)),
  );
}

const NOISE = new Set([
  'confirmation_id',
  'expires_at',
  'price_band',
  'open_hours',
  'distance_km',
  'travel_minutes',
  'prep_minutes',
  'restaurant_id',
]);
