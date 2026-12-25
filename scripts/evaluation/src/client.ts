/** Talks to a running deployment the way a user's browser would. */
import type { Cart, ChatEvent, Order } from '@twiggy/contracts';
import type { Intent } from './dataset.ts';

const TURN_TIMEOUT_MS = 120_000;

async function request<Body>(url: string, token?: string, body?: unknown): Promise<Body> {
  const response = await fetch(url, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      ...(body !== undefined && { 'content-type': 'application/json' }),
      ...(token && { authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? null : JSON.stringify(body),
    signal: AbortSignal.timeout(TURN_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${new URL(url).pathname} answered ${response.status}`);
  return (await response.json()) as Body;
}

export function createClient(baseUrl: string) {
  return {
    async user(profile: Intent['profile']): Promise<string> {
      const { token } = await request<{ token: string }>(
        `${baseUrl}/api/eval/token`,
        undefined,
        profile,
      );
      return token;
    },

    async chat(token: string, message: string, conversationId?: string): Promise<ChatEvent[]> {
      const response = await fetch(`${baseUrl}/agent/chat`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ message, conversation_id: conversationId }),
        signal: AbortSignal.timeout(TURN_TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`chat answered ${response.status}`);
      return (await response.text())
        .split('\n\n')
        .flatMap((block) => (block.startsWith('data: ') ? [JSON.parse(block.slice(6))] : []));
    },

    cart: (token: string) => request<Cart>(`${baseUrl}/api/cart`, token),
    orders: async (token: string) =>
      (await request<{ orders: Order[] }>(`${baseUrl}/api/orders`, token)).orders,
  };
}

export type Client = ReturnType<typeof createClient>;
