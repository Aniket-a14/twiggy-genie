/** Talks to the running stack only through its public entry point, as an outside client would. */
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import type { Cart, Order, Preview, ToolName } from '@twiggy/contracts';

export const BASE_URL = process.env.TWIGGY_URL ?? 'http://127.0.0.1:8080';

export interface Profile {
  diet: string;
  allergens?: string[];
  city: string;
  budget?: number;
}

export async function api(
  path: string,
  init: { token?: string; method?: string; body?: unknown } = {},
) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
    headers: {
      ...(init.body !== undefined && { 'content-type': 'application/json' }),
      ...(init.token && { authorization: `Bearer ${init.token}` }),
    },
    body: init.body === undefined ? null : JSON.stringify(init.body),
  });
  const text = await response.text();
  return {
    status: response.status,
    headers: response.headers,
    body: (text ? JSON.parse(text) : undefined) as Record<string, unknown>,
  };
}

export async function evalToken(profile: Profile): Promise<string> {
  const { status, body } = await api('/api/eval/token', { body: profile });
  if (status !== 200) throw new Error(`eval token failed: ${status} ${JSON.stringify(body)}`);
  return body.token as string;
}

interface Outputs {
  view_cart: Cart;
  add_to_cart: Cart;
  preview_order: Preview;
  place_order: Order;
  track_order: Order;
  cancel_order: Order;
  search_restaurants: Record<string, unknown>;
  get_menu: Record<string, unknown>;
}

export interface Failure {
  code: string;
  message: string;
}

export async function connect(token: string, versionMode: 'auto' | 'legacy' = 'auto') {
  const client = new Client(
    { name: 'twiggy-tests', version: '1.0.0' },
    { versionNegotiation: { mode: versionMode } },
  );
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`${BASE_URL}/mcp`), {
      requestInit: { headers: { authorization: `Bearer ${token}` } },
    }),
  );

  async function raw(name: ToolName, args: object = {}) {
    const result = await client.callTool({ name, arguments: args as Record<string, unknown> });
    const [first] = result.content as { type: string; text: string }[];
    return { isError: Boolean(result.isError), text: first?.text ?? '', result };
  }

  return {
    client,
    raw,
    /** Expects success. */
    async call<Name extends ToolName>(name: Name, args: object = {}): Promise<Outputs[Name]> {
      const { isError, text, result } = await raw(name, args);
      if (isError) throw new Error(`${name} failed: ${text}`);
      return result.structuredContent as Outputs[Name];
    },
    /** Expects the tool to refuse, and returns why. */
    async refusal(name: ToolName, args: object = {}): Promise<Failure> {
      const { isError, text } = await raw(name, args);
      if (!isError) throw new Error(`${name} should have been refused, got: ${text.slice(0, 300)}`);
      try {
        return JSON.parse(text) as Failure;
      } catch {
        return { code: 'INVALID_ARGUMENTS', message: text };
      }
    },
  };
}

export const userWith = async (profile: Profile) => connect(await evalToken(profile));
