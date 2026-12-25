/** An outside assistant's order waits for the user, who answers with a token the assistant lacks. */
import { describe, expect, it } from 'vitest';
import { api, connect, evalToken, type Profile } from '../support/client.ts';

const profile: Profile = { diet: 'veg', city: 'Bengaluru' };

async function assistantFor(user: string) {
  const made = await api('/api/profile/assistant-token', { token: user, method: 'POST' });
  expect(made.status).toBe(201);
  const token = made.body.token as string;
  return { token, mcp: await connect(token) };
}

async function asking() {
  const user = await evalToken(profile);
  const assistant = await assistantFor(user);
  await assistant.mcp.call('add_to_cart', { dish_id: 'D0001' });
  const { confirmation_id: id } = await assistant.mcp.call('preview_order');
  const place = { confirmation_id: id };
  return { user, assistant, place };
}

const waiting = async (token: string) =>
  (await api('/api/orders/approvals', { token })).body.approvals as {
    approval_id: string;
    restaurant_name: string;
    total: number;
  }[];

const answer = (token: string, id: string, action: 'approve' | 'reject') =>
  api(`/api/orders/approvals/${id}/${action}`, { token, method: 'POST' });

describe('an assistant’s order', () => {
  it('is not placed until the user approves it', async () => {
    const { user, assistant, place } = await asking();
    expect((await assistant.mcp.refusal('place_order', place)).code).toBe('APPROVAL_REQUIRED');
    // Asking again changes nothing, whatever the assistant says the user agreed to.
    const again = { ...place, approve_high_value: true };
    expect((await assistant.mcp.refusal('place_order', again)).code).toBe('APPROVAL_REQUIRED');

    const [request] = await waiting(user);
    expect(request).toMatchObject({ total: 390.15 });
    expect((await answer(user, request?.approval_id ?? '', 'approve')).status).toBe(204);
    expect((await assistant.mcp.call('place_order', place)).status).toBe('PLACED');
    expect(await waiting(user)).toEqual([]);
  });

  it('is dropped when the user rejects it', async () => {
    const { user, assistant, place } = await asking();
    await assistant.mcp.refusal('place_order', place);
    const [request] = await waiting(user);
    await answer(user, request?.approval_id ?? '', 'reject');
    expect((await assistant.mcp.refusal('place_order', place)).code).toBe('CONFIRMATION_INVALID');
  });

  it('cannot be approved by another user', async () => {
    const { user, assistant, place } = await asking();
    await assistant.mcp.refusal('place_order', place);
    const [request] = await waiting(user);
    const stranger = await evalToken(profile);
    expect((await answer(stranger, request?.approval_id ?? '', 'approve')).status).toBe(404);
    expect((await assistant.mcp.refusal('place_order', place)).code).toBe('APPROVAL_REQUIRED');
  });

  it('leaves the assistant no way around: its token opens only the MCP server', async () => {
    const { user, assistant } = await asking();
    const token = assistant.token;
    for (const path of ['/api/orders/approvals', '/api/profile', '/api/cart', '/api/orders']) {
      expect((await api(path, { token })).status).toBe(401);
    }
    const more = await api('/api/profile/assistant-token', { token, method: 'POST' });
    expect(more.status).toBe(401);
    const chat = await api('/agent/chat', { token, body: { message: 'yes' } });
    expect(chat.status).toBe(401);

    await api('/api/profile/assistant-token', { token: user, method: 'DELETE' });
    await expect(connect(token)).rejects.toThrow();
  });

  it('does not change how the user’s own token orders', async () => {
    const own = await connect(await evalToken(profile));
    await own.call('add_to_cart', { dish_id: 'D0001' });
    const { confirmation_id: id } = await own.call('preview_order');
    expect((await own.call('place_order', { confirmation_id: id })).status).toBe('PLACED');
  });
});
