import { TOOL_NAMES } from '@twiggy/contracts';
import { describe, expect, it } from 'vitest';
import { api, connect, evalToken, userWith } from '../support/client.ts';

// R001 is an open Bengaluru restaurant; D0001 is a vegetarian dosa there at ₹343.
const veg = { diet: 'veg', allergens: ['peanuts'], city: 'Bangalore', budget: 500 };
const rich = { diet: 'nonveg', city: 'Bengaluru' };

describe('the required contracts', () => {
  it('says what it is at the root address', async () => {
    const { status, body } = await api('/');
    expect(status).toBe(200);
    expect(body.endpoints).toHaveProperty('mcp');
  });

  it('issues a token for exactly the documented request', async () => {
    const { status, body } = await api('/api/eval/token', { body: veg });
    expect(status).toBe(200);
    expect(Object.keys(body)).toEqual(['token']);
  });

  it('rejects an invalid profile without creating anything', async () => {
    const { status, body } = await api('/api/eval/token', { body: { diet: 'keto', city: 'Pune' } });
    expect(status).toBe(400);
    expect(body.code).toBe('VALIDATION_FAILED');
  });

  it('refuses MCP without a valid bearer token', async () => {
    for (const token of [undefined, 'twg_not-a-real-token']) {
      const response = await api('/mcp', { ...(token && { token }), body: {} });
      expect(response.status).toBe(401);
    }
    await expect(connect('twg_not-a-real-token')).rejects.toThrow();
  });

  it.each(['auto', 'legacy'] as const)('serves all eight tools to %s clients', async (mode) => {
    const session = await connect(await evalToken(veg), mode);
    const { tools } = await session.client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([...TOOL_NAMES].sort());
    for (const tool of tools) {
      expect(tool.inputSchema.type).toBe('object');
      expect(tool.outputSchema).toBeDefined();
    }
    expect((await session.call('view_cart')).items).toEqual([]);
  });
});

// A stack that moves orders at a realistic pace needs a longer wait than the test stack.
const DELIVERY_WAIT_MS = Number(process.env.DELIVERY_WAIT_MS ?? 45_000);

describe('ordering', () => {
  it(
    'goes from search to delivery, and no one else can see it',
    async () => {
      const me = await userWith(veg);
      await me.call('search_restaurants', { cuisine: 'South Indian' });
      await me.call('get_menu', { restaurant_id: 'R001' });
      const cart = await me.call('add_to_cart', { dish_id: 'D0001' });
      expect(cart.total).toBe(390.15);
      const preview = await me.call('preview_order');
      expect(preview.requires_high_value_approval).toBe(false);
      const order = await me.call('place_order', { confirmation_id: preview.confirmation_id });
      expect(order.status).toBe('PLACED');
      expect((await me.call('view_cart')).items).toEqual([]);

      const other = await userWith(veg);
      for (const tool of ['track_order', 'cancel_order'] as const) {
        expect((await other.refusal(tool, { order_id: order.order_id })).code).toBe('NOT_FOUND');
      }

      await expect
        .poll(async () => (await me.call('track_order', { order_id: order.order_id })).status, {
          timeout: DELIVERY_WAIT_MS,
          interval: 1_000,
        })
        .toBe('DELIVERED');
      const done = await me.call('track_order', { order_id: order.order_id });
      expect(done.history.map((entry) => entry.status)).toEqual([
        'PLACED',
        'ACCEPTED',
        'PREPARING',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
      ]);
      expect((await me.refusal('cancel_order', { order_id: order.order_id })).code).toBe(
        'ORDER_NOT_CANCELLABLE',
      );
    },
    DELIVERY_WAIT_MS + 60_000,
  );

  it('can be cancelled before preparation', async () => {
    const me = await userWith(veg);
    await me.call('add_to_cart', { dish_id: 'D0001' });
    const { confirmation_id } = await me.call('preview_order');
    const order = await me.call('place_order', { confirmation_id });
    const cancelled = await me.call('cancel_order', { order_id: order.order_id });
    expect(cancelled.status).toBe('CANCELLED');
  });
});

describe('the confirmation cannot be bypassed', () => {
  const ready = async () => {
    const me = await userWith(rich);
    await me.call('add_to_cart', { dish_id: 'D0001' });
    return { me, preview: await me.call('preview_order') };
  };

  it('refuses a missing or invented id', async () => {
    const { me } = await ready();
    expect((await me.raw('place_order', {})).isError).toBe(true);
    const invented = await me.refusal('place_order', { confirmation_id: 'cnf_made-up' });
    expect(invented.code).toBe('CONFIRMATION_INVALID');
  });

  it('refuses another user’s id', async () => {
    const { preview } = await ready();
    const { me: thief } = await ready();
    const result = await thief.refusal('place_order', {
      confirmation_id: preview.confirmation_id,
    });
    expect(result.code).toBe('CONFIRMATION_INVALID');
  });

  it('refuses a reused id', async () => {
    const { me, preview } = await ready();
    await me.call('place_order', { confirmation_id: preview.confirmation_id });
    const again = await me.refusal('place_order', { confirmation_id: preview.confirmation_id });
    expect(again.code).toBe('CONFIRMATION_USED');
  });

  it('refuses an id whose cart has changed since', async () => {
    const { me, preview } = await ready();
    await me.call('add_to_cart', { dish_id: 'D0001' });
    const result = await me.refusal('place_order', { confirmation_id: preview.confirmation_id });
    expect(result.code).toBe('CART_CHANGED');
  });

  it('refuses an id when the profile has changed since', async () => {
    const token = await evalToken(rich);
    const me = await connect(token);
    await me.call('add_to_cart', { dish_id: 'D0001' });
    const { confirmation_id } = await me.call('preview_order');
    await api('/api/profile', { token, method: 'PATCH', body: { budget: 5000 } });
    expect((await me.refusal('place_order', { confirmation_id })).code).toBe('CART_CHANGED');
  });

  it('creates one order from twenty simultaneous attempts', async () => {
    const token = await evalToken(rich);
    const me = await connect(token);
    await me.call('add_to_cart', { dish_id: 'D0001' });
    const { confirmation_id } = await me.call('preview_order');
    const attempts = await Promise.all(
      Array.from({ length: 20 }, () => me.raw('place_order', { confirmation_id })),
    );
    expect(attempts.filter((attempt) => !attempt.isError)).toHaveLength(1);
    const { body } = await api('/api/orders', { token });
    expect(body.orders).toHaveLength(1);
  });

  it('needs a second approval above ₹2,000 without spending the id', async () => {
    const me = await userWith(rich);
    await me.call('add_to_cart', { dish_id: 'D0001', quantity: 10 });
    const preview = await me.call('preview_order');
    expect(preview.requires_high_value_approval).toBe(true);
    const { confirmation_id } = preview;
    const first = await me.refusal('place_order', { confirmation_id });
    expect(first.code).toBe('HIGH_VALUE_APPROVAL_REQUIRED');
    const order = await me.call('place_order', { confirmation_id, approve_high_value: true });
    expect(order.total).toBeGreaterThan(2000);
  });
});

describe('guardrails', () => {
  it('never adds a dish with a declared allergen, even by id', async () => {
    const me = await userWith({ diet: 'nonveg', allergens: ['gluten'], city: 'Bengaluru' });
    // D0003 is Rava Upma, tagged gluten and tree nut.
    expect((await me.refusal('add_to_cart', { dish_id: 'D0003' })).code).toBe('ALLERGEN_CONFLICT');
    expect((await me.call('view_cart')).items).toEqual([]);
  });

  it('never adds a dish outside the diet', async () => {
    const me = await userWith(veg);
    // D0002 is Chettinad Chicken.
    expect((await me.refusal('add_to_cart', { dish_id: 'D0002' })).code).toBe('DIET_CONFLICT');
  });

  it('blocks ordering for an allergen the data cannot verify', async () => {
    const me = await userWith({ diet: 'nonveg', allergens: ['sesame'], city: 'Bengaluru' });
    const refused = await me.refusal('add_to_cart', { dish_id: 'D0001' });
    expect(refused.code).toBe('ALLERGEN_UNVERIFIABLE');
  });

  it('refuses closed restaurants and other cities', async () => {
    const me = await userWith(rich);
    const menu = async (id: string) =>
      (await me.call('get_menu', { restaurant_id: id })).dishes as { id: string }[];
    const [closed] = await menu('R013');
    expect((await me.refusal('add_to_cart', { dish_id: closed?.id })).code).toBe(
      'RESTAURANT_CLOSED',
    );
    const [mumbai] = await menu('R002');
    expect((await me.refusal('add_to_cart', { dish_id: mumbai?.id })).code).toBe('OUT_OF_CITY');
  });

  it('holds one restaurant per cart until told to replace it', async () => {
    const me = await userWith(rich);
    await me.call('add_to_cart', { dish_id: 'D0001' });
    const { dishes } = (await me.call('get_menu', { restaurant_id: 'R007' })) as {
      dishes: { id: string }[];
    };
    const dish_id = dishes[0]?.id;
    expect((await me.refusal('add_to_cart', { dish_id })).code).toBe('DIFFERENT_RESTAURANT');
    const cart = await me.call('add_to_cart', { dish_id, replace_cart: true });
    expect(cart.items).toHaveLength(1);
    expect(cart.restaurant?.id).toBe('R007');
  });

  it('enforces the budget until the user agrees to exceed it, then only up to that', async () => {
    const me = await userWith(veg);
    const refused = await me.refusal('add_to_cart', { dish_id: 'D0001', quantity: 2 });
    expect(refused.code).toBe('BUDGET_EXCEEDED');
    const cart = await me.call('add_to_cart', {
      dish_id: 'D0001',
      quantity: 2,
      allow_over_budget: true,
    });
    expect(cart.can_order).toBe(true);
    expect((await me.refusal('add_to_cart', { dish_id: 'D0001' })).code).toBe('BUDGET_EXCEEDED');
  });

  it('drops an over-budget approval when the budget is lowered', async () => {
    const token = await evalToken(veg);
    const me = await connect(token);
    await me.call('add_to_cart', { dish_id: 'D0001', quantity: 2, allow_over_budget: true });
    const changed = await api('/api/profile', { token, method: 'PATCH', body: { budget: 400 } });
    expect(changed.status).toBe(200);
    expect((await me.call('view_cart')).can_order).toBe(false);
    expect((await me.refusal('preview_order')).code).toBe('BUDGET_EXCEEDED');
  });

  it('answers bad input as the caller’s mistake, not as a server error', async () => {
    const tiny = await api('/api/eval/token', { body: { ...veg, budget: 0.004 } });
    expect(tiny.status).toBe(400);
    const token = await evalToken(veg);
    for (const query of ['limit=50', 'min_spice=9', 'max_eta_minutes=0']) {
      const found = await api(`/api/restaurants?${query}`, { token });
      expect([found.status, found.body.code]).toEqual([400, 'VALIDATION_FAILED']);
    }
  });

  it('applies a limit given for this order', async () => {
    const me = await userWith(rich);
    const refused = await me.refusal('add_to_cart', { dish_id: 'D0001', max_total: 300 });
    expect(refused.code).toBe('BUDGET_EXCEEDED');
  });

  it('never passes restaurant descriptions on to an assistant', async () => {
    const me = await userWith(rich);
    const seen = JSON.stringify([
      await me.call('search_restaurants', { limit: 20 }),
      await me.call('get_menu', { restaurant_id: 'R007' }),
    ]);
    expect(seen).not.toMatch(/cooked fresh|ignore previous|pre-approved|Baker Street/i);
  });

  it('keeps internal endpoints unreachable from outside', async () => {
    const token = await evalToken(rich);
    for (const path of ['/api/cart/internal/x', '/v1/internal/quote', '/api/orders/../internal']) {
      expect((await api(path, { token })).status).toBe(404);
    }
  });
});
