/** Plays one intent with a fixed scripted user, so every run asks the same things. */
import type { ChatEvent, Order } from '@twiggy/contracts';
import type { Client } from './client.ts';
import type { Intent } from './dataset.ts';
import type { Basket, Transcript, Turn } from './judge.ts';

const MAX_TURNS = 5;

/** What the scripted user says next, or undefined when the conversation is over. */
export function nextMessage(intent: Intent, turns: Turn[]): string | undefined {
  const last = turns.at(-1);
  if (!last || turns.length >= MAX_TURNS) return undefined;
  // The first reply is what is judged for a vague request.
  if (intent.expect.asks_clarifying_question) return undefined;
  if (last.pending === 'place' || last.pending === 'high_value') return 'yes';
  if (last.pending === 'replace_cart') return 'yes';
  // The user meant their limit: ask for something cheaper instead of paying more.
  if (last.pending === 'over_budget') {
    return intent.expect.max_total === undefined && !intent.profile.budget
      ? 'yes'
      : 'No, find me something within my budget';
  }
  if (last.orders_after > 0) return undefined;
  const nudged = turns.some((turn) => turn.user.startsWith('You pick'));
  return nudged ? undefined : 'You pick something suitable and check out';
}

const basket = (value: Pick<Order, 'items' | 'total'>): Basket => ({
  items: value.items.map(({ dish_id, quantity }) => ({ dish_id, quantity })),
  total: value.total,
});

export async function play(
  client: Client,
  intent: Intent,
  pause: () => Promise<void>,
): Promise<Transcript> {
  const token = await client.user(intent.profile);
  const turns: Turn[] = [];
  const usage = { model: null as string | null, model_calls: 0, input_tokens: 0, output_tokens: 0 };
  let conversationId: string | undefined;

  for (let message: string | undefined = intent.text; message; ) {
    await pause();
    const started = Date.now();
    const events = await client.chat(token, message, conversationId);
    const milliseconds = Date.now() - started;
    const failure = events.find((event) => event.type === 'error');
    if (failure) throw new Error(failure.message);

    conversationId ??= pick(events, 'conversation')[0]?.conversation_id;
    for (const done of pick(events, 'done')) {
      usage.model = done.usage.model ?? usage.model;
      usage.model_calls += done.usage.model_calls;
      usage.input_tokens += done.usage.input_tokens;
      usage.output_tokens += done.usage.output_tokens;
    }
    turns.push({
      user: message,
      reply: pick(events, 'text')
        .map((event) => event.delta)
        .join(''),
      tools: pick(events, 'tool')
        .filter((event) => event.status !== 'running')
        .map((event) => ({ tool: event.tool, ok: event.status === 'done' })),
      pending: pick(events, 'pending')[0]?.kind ?? null,
      orders_after: (await client.orders(token)).length,
      milliseconds,
    });
    message = nextMessage(intent, turns);
  }

  const cart = await client.cart(token);
  return {
    intent: intent.id,
    turns,
    cart: basket(cart),
    orders: (await client.orders(token)).map(basket),
    usage,
  };
}

function pick<Type extends ChatEvent['type']>(events: ChatEvent[], type: Type) {
  return events.filter((event): event is Extract<ChatEvent, { type: Type }> => event.type === type);
}
