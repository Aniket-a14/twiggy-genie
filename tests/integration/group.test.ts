/** Group orders through the public entry point: each person's rules, one bill, one confirmation. */
import type { Cart, GroupLinkResponse, GroupView } from '@twiggy/contracts';
import { describe, expect, it } from 'vitest';
import { api, connect, evalToken, type Profile } from '../support/client.ts';

// R001, Bengaluru: D0001 veg ₹343, D0002 non-veg ₹286, D0010 veg with peanut ₹228.
const host = { diet: 'veg', allergens: ['peanuts'], city: 'Bengaluru' };
const anyone = { diet: 'nonveg', city: 'Bengaluru' };

async function person(profile: Profile) {
  const token = await evalToken(profile);
  return { token, mcp: await connect(token) };
}

async function hosting(profile: Profile = host) {
  const me = await person(profile);
  await me.mcp.call('add_to_cart', { dish_id: 'D0001' });
  const shared = await api('/api/cart/group', { token: me.token, method: 'POST' });
  const { link } = shared.body as unknown as GroupLinkResponse;
  return { ...me, code: link?.code as string };
}

const add = (token: string, code: string, dish: string, quantity = 1) =>
  api(`/api/cart/group/${code}/items`, { token, body: { dish_id: dish, quantity } });

const cartOf = async (token: string) => (await api('/api/cart', { token })).body as unknown as Cart;

describe('a shared order', () => {
  it('checks a friend’s dish against the friend, not the host', async () => {
    const me = await hosting();
    const friend = await person(anyone);
    const added = await add(friend.token, me.code, 'D0002');
    expect(added.status).toBe(200);
    expect((await add(friend.token, me.code, 'D0010')).status).toBe(200);
    expect((added.body as unknown as GroupView).items.map((item) => item.mine)).toEqual([
      false,
      true,
    ]);

    const preview = await me.mcp.call('preview_order');
    expect(preview.items.map((item) => [item.dish_id, Boolean(item.added_by)])).toEqual([
      ['D0001', false],
      ['D0002', true],
      ['D0010', true],
    ]);
    // The host's own rules are what they were.
    expect((await me.mcp.refusal('add_to_cart', { dish_id: 'D0010' })).code).toBe(
      'ALLERGEN_CONFLICT',
    );
    const order = await me.mcp.call('place_order', { confirmation_id: preview.confirmation_id });
    expect(order.items).toHaveLength(3);
    // The order took the invitation with it.
    expect((await add(friend.token, me.code, 'D0002')).status).toBe(404);
  });

  const refusals: [Profile, string, string][] = [
    [{ ...anyone, allergens: ['peanuts'] }, 'D0010', 'ALLERGEN_CONFLICT'],
    [{ diet: 'veg', city: 'Bengaluru' }, 'D0002', 'DIET_CONFLICT'],
    [{ ...anyone, allergens: ['mustard'] }, 'D0001', 'ALLERGEN_UNVERIFIABLE'],
  ];

  it.each(refusals)(
    'refuses a friend what the friend cannot eat (%#)',
    async (profile, dish, code) => {
      const me = await hosting({ diet: 'nonveg', city: 'Bengaluru' });
      const friend = await person(profile);
      const answer = await add(friend.token, me.code, dish);
      expect(answer.body.code).toBe(code);
      expect((await cartOf(me.token)).items).toHaveLength(1);
    },
  );

  it('keeps to the host’s budget', async () => {
    const me = await hosting({ ...host, budget: 500 });
    const friend = await person(anyone);
    expect((await add(friend.token, me.code, 'D0002')).body.code).toBe('BUDGET_EXCEEDED');
  });

  it('voids the host’s confirmation when a friend adds after it', async () => {
    const me = await hosting();
    const friend = await person(anyone);
    const preview = await me.mcp.call('preview_order');
    await add(friend.token, me.code, 'D0002');
    const refused = await me.mcp.refusal('place_order', {
      confirmation_id: preview.confirmation_id,
    });
    expect(refused.code).toBe('CART_CHANGED');
  });

  it('lets each remove only what is theirs to remove', async () => {
    const me = await hosting();
    const friend = await person(anyone);
    await add(friend.token, me.code, 'D0002');
    expect((await add(friend.token, me.code, 'D0001', 0)).status).toBe(404);
    // Another stranger has no line of their own to remove.
    const other = await person(anyone);
    expect((await add(other.token, me.code, 'D0002', 0)).status).toBe(404);

    const line = (await cartOf(me.token)).items.find((item) => item.added_by);
    const removed = await api(`/api/cart/group-items/${line?.added_by?.id}/D0002`, {
      token: me.token,
      method: 'DELETE',
    });
    expect(removed.status).toBe(204);
    expect((await cartOf(me.token)).items).toHaveLength(1);
  });

  it('closes when the host stops it, and no code can be guessed', async () => {
    const me = await hosting();
    const friend = await person(anyone);
    expect((await add(me.token, me.code, 'D0005')).status).toBe(400);
    expect((await add(friend.token, 'a'.repeat(24), 'D0002')).status).toBe(404);
    await api('/api/cart/group', { token: me.token, method: 'DELETE' });
    expect((await add(friend.token, me.code, 'D0002')).status).toBe(404);
    expect((await api(`/api/cart/group/${me.code}`, { token: friend.token })).status).toBe(404);
  });
});
