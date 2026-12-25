/**
 * Genie against the running stack. The model is scripted so the test is repeatable; the tools,
 * rules and orders are real.
 */
import type { ChatEvent, ChatRequest } from '@twiggy/contracts';
import type { ModelMessage } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { describe, expect, it } from 'vitest';
import type { TurnStore } from '../../services/agent/src/application/ports.ts';
import { runTurn } from '../../services/agent/src/application/turn.ts';
import type { Pending } from '../../services/agent/src/domain/pending.ts';
import { connectToolBox } from '../../services/agent/src/infrastructure/toolbox.ts';
import { api, BASE_URL, connect, evalToken } from '../support/client.ts';

const profile = { diet: 'veg', allergens: ['peanuts'], city: 'Bengaluru', budget: 500 };

type Step = { tool: string; args?: object };

async function genie() {
  const token = await evalToken(profile);
  const { toolbox, close } = await connectToolBox(`${BASE_URL}/mcp`, token, 'genie-integration');
  const saved: ModelMessage[] = [];
  const events: ChatEvent[] = [];
  let pending: Pending | undefined;
  let script: Step[] = [];

  const store: TurnStore = {
    history: async () => [...saved],
    append: async (_id, messages) => void saved.push(...messages),
    takePending: async () => {
      const taken = pending;
      pending = undefined;
      return taken;
    },
    putPending: async (_id, next) => {
      pending = next;
    },
    recordToolCall: async () => undefined,
    recordUsage: async () => undefined,
  };

  let calls = 0;
  const model = new MockLanguageModelV4({
    doStream: async () => ({ stream: ReadableStream.from(respond(script.shift(), ++calls)) }),
  });

  return {
    token,
    events,
    close,
    pending: () => pending,
    said: () => events.flatMap((event) => (event.type === 'text' ? [event.delta] : [])).join(''),
    async send(message: string, steps: Step[] = [], action?: ChatRequest['action']) {
      script = steps;
      events.length = 0;
      await runTurn(
        {
          conversationId: 'integration',
          systemPrompt: 'test',
          model,
          toolbox,
          store,
          emit: (event) => events.push(event),
          log: (error) => {
            throw error;
          },
        },
        { message, action },
      );
    },
  };
}

function* respond(step: Step | undefined, n: number) {
  const usage = {
    inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 1, text: 1, reasoning: 0 },
  };
  if (!step) {
    yield { type: 'text-start' as const, id: 't' };
    yield { type: 'text-delta' as const, id: 't', delta: 'Done.' };
    yield { type: 'text-end' as const, id: 't' };
    yield { type: 'finish' as const, usage, finishReason: { unified: 'stop' as const, raw: '' } };
    return;
  }
  yield {
    type: 'tool-call' as const,
    toolCallId: `call-${n}`,
    toolName: step.tool,
    input: JSON.stringify(step.args ?? {}),
  };
  yield {
    type: 'finish' as const,
    usage,
    finishReason: { unified: 'tool-calls' as const, raw: '' },
  };
}

describe('Genie over MCP', () => {
  it('asks at each gate and orders only after a yes', async () => {
    const chat = await genie();
    const outside = await connect(chat.token);

    await chat.send('a masala dosa please', [
      { tool: 'search_restaurants', args: { cuisine: 'South Indian' } },
      { tool: 'add_to_cart', args: { dish_id: 'D0001' } },
      { tool: 'preview_order' },
    ]);
    expect(chat.said()).toContain('₹390.15');
    expect(chat.pending()?.kind).toBe('place');

    // Asking for two breaks the ₹500 budget, so code asks before the model can go on.
    await chat.send('make it two', [
      { tool: 'add_to_cart', args: { dish_id: 'D0001', quantity: 2, mode: 'set' } },
    ]);
    expect(chat.pending()?.kind).toBe('over_budget');
    expect((await outside.call('view_cart')).items[0]?.quantity).toBe(1);
    await chat.send('yes');
    expect((await outside.call('view_cart')).items[0]?.quantity).toBe(2);

    // A dish from another restaurant needs permission to empty the cart.
    const search = (await outside.call('search_restaurants', { max_total: 300, limit: 20 })) as {
      restaurants: { id: string; matching_dishes: { id: string }[] }[];
    };
    const elsewhere = search.restaurants.find((restaurant) => restaurant.id !== 'R001');
    await chat.send('swap it for something from somewhere else', [
      { tool: 'add_to_cart', args: { dish_id: elsewhere?.matching_dishes[0]?.id } },
    ]);
    expect(chat.pending()?.kind).toBe('replace_cart');
    await chat.send('yes please');
    expect((await outside.call('view_cart')).restaurant?.id).toBe(elsewhere?.id);

    // The button: the preview comes from code, with no model step scripted.
    await chat.send('Check out my cart', [], 'checkout');
    expect(chat.pending()?.kind).toBe('place');
    await chat.send('yes');
    const placed = chat.events.find((event) => event.type === 'result');
    const order = placed?.type === 'result' ? (placed.data as { order_id: string }) : undefined;
    expect((await outside.call('track_order', { order_id: order?.order_id })).status).toBeDefined();
    await chat.close();
  });
});

describe('Genie over HTTP', () => {
  async function send(token: string, body: object) {
    const response = await fetch(`${BASE_URL}/agent/chat`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const events = (await response.text())
      .split('\n\n')
      .flatMap((block) => (block.startsWith('data: ') ? [JSON.parse(block.slice(6))] : []));
    return { status: response.status, events: events as ChatEvent[] };
  }

  it('streams, keeps history private to its owner and lets them delete it', async () => {
    const mine = await evalToken(profile);
    const theirs = await evalToken(profile);
    // The Confirm button with nothing pending is answered by code, so no model is needed.
    const { status, events } = await send(mine, { message: 'Yes, place it', action: 'confirm' });
    expect(status).toBe(200);
    expect(events.map((event) => event.type)).toEqual(['conversation', 'text', 'done']);
    const [first] = events;
    const id = first?.type === 'conversation' ? first.conversation_id : '';

    expect((await api(`/agent/conversations/${id}`, { token: mine })).status).toBe(200);
    expect((await api(`/agent/conversations/${id}`, { token: theirs })).status).toBe(404);
    expect((await send(theirs, { conversation_id: id, message: 'yes' })).status).toBe(404);
    const removal = { token: theirs, method: 'DELETE' };
    expect((await api(`/agent/conversations/${id}`, removal)).status).toBe(404);
    expect((await api(`/agent/conversations/${id}`, { ...removal, token: mine })).status).toBe(204);
    expect((await api(`/agent/conversations/${id}`, { token: mine })).status).toBe(404);
  });

  it('requires a valid token', async () => {
    expect((await send('twg_not-a-real-token', { message: 'hi' })).status).toBe(401);
  });
});
