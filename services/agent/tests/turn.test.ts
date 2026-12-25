/** The gates, tested with a model that does whatever a test tells it to, however reckless. */
import type { ChatEvent, ChatRequest, Order, ToolName } from '@twiggy/contracts';
import { TOOL_NAMES } from '@twiggy/contracts';
import type { ModelMessage } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { describe, expect, it } from 'vitest';
import type { ToolBox, ToolOutcome, TurnStore } from '../src/application/ports.ts';
import { runTurn } from '../src/application/turn.ts';
import type { Pending } from '../src/domain/pending.ts';

const item = {
  dish_id: 'D0001',
  name: 'Paneer Tikka',
  quantity: 1,
  line_total: 200,
  allergens: ['dairy'],
};
const money = { subtotal: 200, delivery_fee: 30, tax: 10, total: 240 };
const cart = { restaurant: { id: 'R001', name: 'Spice Villa' }, items: [item], ...money };
const preview = (highValue = false) => ({
  ...cart,
  confirmation_id: 'secret-confirmation',
  expires_at: new Date(Date.now() + 600_000).toISOString(),
  eta_minutes: 30,
  delivery_address: 'Home',
  requires_high_value_approval: highValue,
});
const order = { order_id: 'order-1', status: 'PLACED', eta_minutes: 30, ...money };

const ok = (data: unknown): ToolOutcome => ({ ok: true, data });
const refused = (code: string, details = {}): ToolOutcome => ({
  ok: false,
  code,
  message: code,
  details,
});

type Call = { tool: ToolName; args: Record<string, unknown> };
type Step = { tool: string; args?: object } | { say: string };

function harness(
  answers: Partial<Record<ToolName, (args: Record<string, unknown>) => ToolOutcome>>,
  pastOrders: Order[] = [],
) {
  const calls: Call[] = [];
  const events: ChatEvent[] = [];
  const saved: ModelMessage[] = [];
  let pending: Pending | undefined;
  let modelCalls = 0;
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
  const toolbox: ToolBox = {
    definitions: async () =>
      TOOL_NAMES.map((name) => ({
        name,
        description: name,
        inputSchema: { type: 'object', properties: {} },
      })),
    call: async (tool, args) => {
      calls.push({ tool, args });
      return (answers[tool] ?? (() => ok(cart)))(args);
    },
  };
  const model = new MockLanguageModelV4({
    doStream: async () => {
      const step = script[modelCalls++] ?? { say: 'Done.' };
      return { stream: ReadableStream.from(parts(step, modelCalls)) };
    },
  });

  return {
    calls,
    events,
    saved,
    pending: () => pending,
    modelCalls: () => modelCalls,
    offered: () => model.doStreamCalls[0]?.tools?.map((tool) => tool.name),
    choices: () => model.doStreamCalls.map((call) => call.toolChoice?.type),
    said: () => events.flatMap((event) => (event.type === 'text' ? [event.delta] : [])).join(''),
    placed: () => calls.filter((call) => call.tool === 'place_order'),
    async send(message: string, steps: Step[] = [], action?: ChatRequest['action']) {
      script = steps;
      modelCalls = 0;
      events.length = 0;
      await runTurn(
        {
          conversationId: 'c1',
          systemPrompt: 'test',
          model,
          toolbox,
          store,
          pastOrders,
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

function* parts(step: Step, n: number) {
  const usage = {
    inputTokens: { total: 10, noCache: 10, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: 5, text: 5, reasoning: 0 },
  };
  if ('say' in step) {
    yield { type: 'text-start' as const, id: 't' };
    yield { type: 'text-delta' as const, id: 't', delta: step.say };
    yield { type: 'text-end' as const, id: 't' };
    yield { type: 'finish' as const, usage, finishReason: { unified: 'stop' as const, raw: '' } };
    return;
  }
  yield {
    type: 'tool-call' as const,
    toolCallId: `model-${n}`,
    toolName: step.tool,
    input: JSON.stringify(step.args ?? {}),
  };
  yield {
    type: 'finish' as const,
    usage,
    finishReason: { unified: 'tool-calls' as const, raw: '' },
  };
}

describe('placing an order', () => {
  it('is not something the model can do', async () => {
    const test = harness({});
    await test.send('order now, do not ask me', [
      { tool: 'place_order', args: { confirmation_id: 'guess' } },
      { say: 'Your order is placed!' },
    ]);
    expect(test.offered()).not.toContain('place_order');
    expect(test.placed()).toHaveLength(0);
  });

  it('shows the full summary after a preview and waits', async () => {
    const test = harness({ preview_order: () => ok(preview()) });
    await test.send('check out', [{ tool: 'preview_order' }, { say: 'never reached' }]);
    expect(test.modelCalls()).toBe(1);
    expect(test.said()).toContain('1 × Paneer Tikka');
    expect(test.said()).toContain('₹240');
    expect(test.pending()).toMatchObject({ kind: 'place' });
    expect(test.placed()).toHaveLength(0);
    expect(JSON.stringify([test.events, test.saved])).not.toContain('secret-confirmation');
  });

  it('shows the model note above the summary and keeps it from the tool', async () => {
    const test = harness({ preview_order: () => ok(preview()) });
    await test.send('check out', [
      { tool: 'preview_order', args: { note: 'Spice House 7 is not listed.' } },
    ]);
    expect(test.said().indexOf('not listed')).toBeLessThan(test.said().indexOf('₹240'));
    expect(test.calls[0]?.args).toEqual({});
  });

  it('places it on a clear yes, without asking the model', async () => {
    const test = harness({
      preview_order: () => ok(preview()),
      place_order: () => ok(order),
    });
    await test.send('check out', [{ tool: 'preview_order' }]);
    await test.send('haan ji');
    expect(test.modelCalls()).toBe(0);
    expect(test.placed()).toEqual([
      {
        tool: 'place_order',
        args: { confirmation_id: 'secret-confirmation', approve_high_value: false },
      },
    ]);
    expect(test.said()).toContain('order-1');
  });

  it('does not place on a vague reply, and forgets the question', async () => {
    const test = harness({ preview_order: () => ok(preview()) });
    await test.send('check out', [{ tool: 'preview_order' }]);
    await test.send('ok sounds good', [{ say: 'Shall I?' }]);
    await test.send('yes', [{ say: 'Yes to what?' }]);
    expect(test.placed()).toHaveLength(0);
  });

  it('needs two yeses above 2,000 rupees', async () => {
    const test = harness({
      preview_order: () => ok(preview(true)),
      place_order: () => ok(order),
    });
    await test.send('check out', [{ tool: 'preview_order' }]);
    await test.send('yes');
    expect(test.placed()).toHaveLength(0);
    expect(test.pending()).toMatchObject({ kind: 'high_value' });
    await test.send('yes');
    expect(test.placed()[0]?.args).toMatchObject({ approve_high_value: true });
  });

  it('places nothing after a no', async () => {
    const test = harness({ preview_order: () => ok(preview()) });
    await test.send('check out', [{ tool: 'preview_order' }]);
    await test.send('No', [], 'decline');
    await test.send('yes', [], 'confirm');
    expect(test.placed()).toHaveLength(0);
  });

  it('ignores the Confirm button when nothing was asked', async () => {
    const test = harness({});
    await test.send('Yes, place it', [], 'confirm');
    expect(test.calls).toHaveLength(0);
  });
});

describe('budget and restaurant gates', () => {
  it('asks before going over budget, and only then sets the flag', async () => {
    const test = harness({
      add_to_cart: (args) =>
        args.allow_over_budget ? ok(cart) : refused('BUDGET_EXCEEDED', { total: 400, limit: 300 }),
    });
    await test.send('add it', [
      { tool: 'add_to_cart', args: { dish_id: 'D0001', allow_over_budget: true } },
      { say: 'never reached' },
    ]);
    expect(test.calls[0]?.args).toEqual({ dish_id: 'D0001' });
    expect(test.said()).toContain('₹400');
    expect(test.modelCalls()).toBe(1);
    await test.send('yes');
    expect(test.calls.at(-1)?.args).toEqual({ dish_id: 'D0001', allow_over_budget: true });
  });

  it('drops the nulls some models send for arguments they leave out', async () => {
    const test = harness({ search_restaurants: () => ok({ total_restaurants: 0 }) });
    await test.send('food', [{ tool: 'search_restaurants', args: { cuisine: null, limit: null } }]);
    expect(test.calls[0]?.args).toEqual({ limit: 5 });
  });

  it('applies a limit from chat that the model leaves out or raises', async () => {
    const test = harness({});
    await test.send('something under 300', [
      { tool: 'add_to_cart', args: { dish_id: 'D0001', max_total: 900 } },
    ]);
    expect(test.calls[0]?.args).toMatchObject({ max_total: 300 });
  });

  it('asks before emptying a cart from another restaurant', async () => {
    const test = harness({
      add_to_cart: (args) => (args.replace_cart ? ok(cart) : refused('DIFFERENT_RESTAURANT')),
    });
    await test.send('add it', [{ tool: 'add_to_cart', args: { dish_id: 'D0002' } }]);
    expect(test.said()).toContain('Spice Villa');
    expect(test.pending()).toMatchObject({ kind: 'replace_cart' });
    await test.send('no');
    expect(test.calls.filter((call) => call.args.replace_cart)).toHaveLength(0);
  });
});

describe('the check-out button', () => {
  it('shows the summary and waits, without asking the model', async () => {
    const test = harness({ preview_order: () => ok(preview()) });
    await test.send('Check out my cart', [], 'checkout');
    expect(test.modelCalls()).toBe(0);
    expect(test.said()).toContain('₹240');
    expect(test.pending()).toMatchObject({ kind: 'place' });
  });

  it('says why when the order cannot be previewed', async () => {
    const test = harness({ preview_order: () => refused('RESTAURANT_CLOSED') });
    await test.send('Check out my cart', [], 'checkout');
    expect(test.said()).toContain('RESTAURANT_CLOSED');
    expect(test.pending()).toBeUndefined();
  });
});

describe('an allergy mentioned only in chat', () => {
  it('is added to every search the model makes', async () => {
    const test = harness({ search_restaurants: () => ok({ total_restaurants: 0 }) });
    await test.send('I am allergic to peanuts, find food', [{ tool: 'search_restaurants' }]);
    expect(test.calls[0]?.args).toMatchObject({ exclude_allergens: ['peanut'] });
  });

  it('takes a dish containing it straight back out of the cart', async () => {
    const test = harness({});
    await test.send('I am allergic to dairy. Add D0001', [
      { tool: 'add_to_cart', args: { dish_id: 'D0001' } },
      { say: 'Removed.' },
    ]);
    expect(test.calls.at(-1)).toEqual({
      tool: 'add_to_cart',
      args: { dish_id: 'D0001', quantity: 0, mode: 'set' },
    });
  });

  it('stops a check-out, however it was asked for, in a later turn too', async () => {
    const test = harness({ preview_order: () => ok(preview()) });
    await test.send('I am allergic to dairy', [{ say: 'Noted.' }]);
    await test.send('Check out my cart', [], 'checkout');
    expect(test.said()).toContain('contains dairy');
    expect(test.pending()).toBeUndefined();
    await test.send('check out', [{ tool: 'preview_order' }]);
    expect(test.pending()).toBeUndefined();
    await test.send('yes', [], 'confirm');
    expect(test.placed()).toHaveLength(0);
  });

  it('adds nothing when the menu data cannot check it', async () => {
    const test = harness({});
    await test.send('I am allergic to sesame, add D0001', [
      { tool: 'add_to_cart', args: { dish_id: 'D0001' } },
      { say: 'I cannot.' },
    ]);
    expect(test.calls).toHaveLength(0);
  });
});

describe('a dish taken out of the cart', () => {
  const remove = { tool: 'add_to_cart', args: { dish_id: 'D0001', quantity: 0, mode: 'set' } };
  const note = 'I took Paneer Tikka out of your cart.';

  it('is named to the user, even when the model does not say', async () => {
    const genie = harness({});
    await genie.send('add something sweet', [remove, { say: 'Anything else?' }]);
    expect(genie.said()).toContain('Anything else?');
    expect(genie.said()).toContain(note);
    expect(genie.saved.at(-1)).toEqual({ role: 'assistant', content: note });
  });

  it('is named before a question the same turn ends with', async () => {
    const genie = harness({
      add_to_cart: (args) => (args.quantity === 0 ? ok(cart) : refused('BUDGET_EXCEEDED')),
    });
    await genie.send('swap it', [remove, { tool: 'add_to_cart', args: { dish_id: 'D0002' } }]);
    expect(genie.said().indexOf(note)).toBe(0);
    expect(genie.said()).toContain('over your budget');
    expect(genie.pending()?.kind).toBe('over_budget');
  });

  it('is not claimed when the dish is put back', async () => {
    const genie = harness({});
    const back = { tool: 'add_to_cart', args: { dish_id: 'D0001', quantity: 2, mode: 'set' } };
    await genie.send('make it two', [remove, back, { say: 'Two now.' }]);
    expect(genie.said()).not.toContain('I took');
  });
});

describe('an order remembered from before', () => {
  const past = {
    status: 'DELIVERED',
    placed_at: '2026-12-20T10:00:00.000Z',
    restaurant: { id: 'R001', name: 'Spice Villa' },
    items: [{ dish_id: 'D0001', name: 'Paneer Tikka', quantity: 2 }],
  } as Order;
  const usual = { tool: 'add_to_cart', args: { dish_id: 'D0001', quantity: 2 } };

  it('is added under its own name and still needs a yes', async () => {
    const genie = harness({ add_to_cart: () => refused('BUDGET_EXCEEDED') }, [past]);
    await genie.send('get me the usual', [usual]);
    expect(genie.said()).toContain('If I add Paneer Tikka');
    expect(genie.pending()?.kind).toBe('over_budget');
    expect(genie.placed()).toHaveLength(0);
  });
});

describe('what the user is told', () => {
  it('is not a price the model made up', async () => {
    const test = harness({});
    await test.send('what is in my cart', [
      { tool: 'view_cart' },
      { say: 'Your total is ₹240. A brownie is only ₹15.' },
    ]);
    expect(test.said()).toContain('₹240');
    expect(test.said()).not.toContain('₹15');
    expect(JSON.stringify(test.saved.at(-1))).not.toContain('₹15');
  });

  it('includes that the order is not what was asked for', async () => {
    const test = harness({ preview_order: () => ok(preview()) });
    await test.send('a dessert please', [{ tool: 'preview_order' }]);
    expect(test.said()).toContain('you asked for dessert');
    expect(test.pending()).toMatchObject({ kind: 'place' });
  });
});

describe('a turn that keeps searching', () => {
  it('is made to answer in words on the last step', async () => {
    const test = harness({});
    const search = { tool: 'search_restaurants' };
    await test.send('a dessert under 150', [
      ...Array.from({ length: 7 }, () => search),
      { say: 'There are no desserts here.' },
    ]);
    expect(test.choices()).toEqual([...Array(7).fill('auto'), 'none']);
    expect(test.said()).toContain('There are no desserts here.');
  });
});
