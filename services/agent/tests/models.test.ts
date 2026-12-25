import { MockLanguageModelV4 } from 'ai/test';
import { describe, expect, it } from 'vitest';
import { type Model, withFallback } from '../src/infrastructure/models.ts';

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
