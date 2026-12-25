import { MockLanguageModelV4 } from 'ai/test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configuredModel, type Model, withFallback } from '../src/infrastructure/models.ts';

type Part =
  Awaited<ReturnType<Model['doStream']>>['stream'] extends ReadableStream<infer P> ? P : never;

const text = (delta: string): Part => ({ type: 'text-delta', id: 't', delta });
const failure: Part = { type: 'error', error: new Error('overloaded') };

const streaming = (parts: Part[]) =>
  new MockLanguageModelV4({ doStream: async () => ({ stream: ReadableStream.from(parts) }) });

async function answer(primary: Model, firstOutputMs?: number) {
  const fallbacks: unknown[] = [];
  const model = withFallback(
    primary,
    streaming([text('from the second')]),
    (error) => fallbacks.push(error),
    firstOutputMs,
  );
  const { stream } = await model.doStream({ prompt: [] });
  const parts: Part[] = [];
  for await (const part of stream) parts.push(part);
  return {
    said: parts.flatMap((part) => (part.type === 'text-delta' ? [part.delta] : [])).join(''),
    fallbacks: fallbacks.length,
  };
}

describe('the second model', () => {
  it('is not used when the first one answers', async () => {
    expect(await answer(streaming([text('first'), text(' answer')]))).toEqual({
      said: 'first answer',
      fallbacks: 0,
    });
  });

  it('takes over when the first stream fails before saying anything', async () => {
    expect(await answer(streaming([{ type: 'stream-start', warnings: [] }, failure]))).toEqual({
      said: 'from the second',
      fallbacks: 1,
    });
  });

  it('takes over when the first one stays silent', async () => {
    const silent = new MockLanguageModelV4({ doStream: () => new Promise(() => undefined) });
    expect(await answer(silent, 20)).toEqual({ said: 'from the second', fallbacks: 1 });
  });

  it('does not take over half way through an answer', async () => {
    expect((await answer(streaming([text('half'), failure]))).fallbacks).toBe(0);
  });
});

/** What an OpenAI-compatible endpoint streams for a one-word answer. */
const events = `data: ${JSON.stringify({
  id: 'c1',
  model: '@cf/openai/gpt-oss-120b',
  choices: [{ index: 0, delta: { content: 'hello' }, finish_reason: 'stop' }],
})}\n\ndata: [DONE]\n\n`;

describe('the configured chain', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('tries all three models in order and ends at Cloudflare', async () => {
    const asked: string[] = [];
    vi.stubGlobal('fetch', async (input: string | URL) => {
      const url = new URL(input);
      asked.push(url.host);
      if (url.host !== 'api.cloudflare.com') return new Response('{}', { status: 429 });
      asked.push(url.pathname);
      return new Response(events, { headers: { 'content-type': 'text/event-stream' } });
    });
    const failures: unknown[] = [];
    const model = configuredModel(
      {
        LLM_PROVIDER: 'google',
        LLM_MODEL: 'first',
        GOOGLE_GENERATIVE_AI_API_KEY: 'test',
        LLM_FALLBACK_PROVIDER: 'groq',
        LLM_FALLBACK_MODEL: 'second',
        GROQ_API_KEY: 'test',
        LLM_BACKUP_PROVIDER: 'cloudflare',
        LLM_BACKUP_MODEL: '@cf/openai/gpt-oss-120b',
        CLOUDFLARE_ACCOUNT_ID: 'account',
        CLOUDFLARE_API_TOKEN: 'test',
      },
      (error) => failures.push(error),
    );
    if (!model) throw new Error('no model');
    const { stream } = await model.doStream({ prompt: [] });
    let said = '';
    for await (const part of stream) if (part.type === 'text-delta') said += part.delta;

    expect(said).toBe('hello');
    expect(failures).toHaveLength(2);
    expect(asked).toEqual([
      'generativelanguage.googleapis.com',
      'api.groq.com',
      'api.cloudflare.com',
      '/client/v4/accounts/account/ai/v1/chat/completions',
    ]);
  });

  it('sends Cloudflare an empty string, not null, for a message that only calls a tool', async () => {
    let sent: { max_tokens?: number; messages: { role: string; content: unknown }[] } | undefined;
    vi.stubGlobal('fetch', async (_input: unknown, init: RequestInit) => {
      sent = JSON.parse(String(init.body));
      return new Response(events, { headers: { 'content-type': 'text/event-stream' } });
    });
    const model = configuredModel(
      {
        LLM_PROVIDER: 'cloudflare',
        LLM_MODEL: '@cf/openai/gpt-oss-120b',
        CLOUDFLARE_ACCOUNT_ID: 'account',
        CLOUDFLARE_API_TOKEN: 'test',
      },
      () => undefined,
    );
    await model?.doStream({
      prompt: [
        {
          role: 'assistant',
          content: [{ type: 'tool-call', toolCallId: '1', toolName: 'view_cart', input: {} }],
        },
      ],
    });
    expect(sent?.messages[0]?.content).toBe('');
    expect(sent).toMatchObject({ max_tokens: 2048 });
  });

  it('leaves out a model whose credentials are missing', () => {
    const config = { LLM_PROVIDER: 'cloudflare' as const, LLM_MODEL: 'any' };
    expect(configuredModel(config, () => undefined)).toBeUndefined();
  });
});
