/** The configured model, with up to two more to fall back on, in order, when it fails. */
import { createGoogle } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { wrapLanguageModel } from 'ai';

export const PROVIDERS = ['google', 'groq', 'openrouter', 'cloudflare'] as const;
export type Provider = (typeof PROVIDERS)[number];

export interface ModelConfig {
  LLM_PROVIDER?: Provider | undefined;
  LLM_MODEL?: string | undefined;
  LLM_FALLBACK_PROVIDER?: Provider | undefined;
  LLM_FALLBACK_MODEL?: string | undefined;
  LLM_BACKUP_PROVIDER?: Provider | undefined;
  LLM_BACKUP_MODEL?: string | undefined;
  GOOGLE_GENERATIVE_AI_API_KEY?: string | undefined;
  GROQ_API_KEY?: string | undefined;
  OPENROUTER_API_KEY?: string | undefined;
  CLOUDFLARE_ACCOUNT_ID?: string | undefined;
  CLOUDFLARE_API_TOKEN?: string | undefined;
}

export type Model = Extract<
  Parameters<typeof wrapLanguageModel>[0]['model'],
  { specificationVersion: 'v4' }
>;

/** Room for the model to reason and then answer. Cloudflare stops at 256 tokens unless told. */
const CLOUDFLARE_MAX_TOKENS = 2048;

/** Cloudflare also refuses the `content: null` an assistant message with only tool calls has. */
function forCloudflare(body: Record<string, unknown>): Record<string, unknown> {
  const messages = body.messages as { content?: unknown }[];
  return {
    ...body,
    // The provider sends the key with no value when the caller sets no limit.
    max_tokens: body.max_tokens ?? CLOUDFLARE_MAX_TOKENS,
    messages: messages.map((message) =>
      message.content === null ? { ...message, content: '' } : message,
    ),
  };
}

function build(config: ModelConfig, provider?: Provider, modelId?: string): Model | undefined {
  if (!provider || !modelId) return undefined;
  if (provider === 'google') {
    const apiKey = config.GOOGLE_GENERATIVE_AI_API_KEY;
    return apiKey ? createGoogle({ apiKey })(modelId) : undefined;
  }
  if (provider === 'groq') {
    const apiKey = config.GROQ_API_KEY;
    return apiKey ? createGroq({ apiKey })(modelId) : undefined;
  }
  if (provider === 'cloudflare') {
    const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: apiKey } = config;
    if (!account || !apiKey) return undefined;
    return createOpenAICompatible({
      name: 'cloudflare',
      baseURL: `https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1`,
      apiKey,
      includeUsage: true,
      transformRequestBody: forCloudflare,
    })(modelId);
  }
  const apiKey = config.OPENROUTER_API_KEY;
  return apiKey ? createOpenRouter({ apiKey })(modelId) : undefined;
}

/** How long the first model may stay silent before the second one is asked. */
const FIRST_OUTPUT_MS = 20_000;
/** Once one of these has been passed on, switching models would repeat or contradict it. */
const OUTPUT = new Set(['text-delta', 'tool-input-start', 'tool-call', 'finish']);

type StreamResult = Awaited<ReturnType<Model['doStream']>>;
type Part = StreamResult['stream'] extends ReadableStream<infer P> ? P : never;

/** The parts already read, followed by the rest of the stream. */
function replay(held: Part[], reader: ReadableStreamDefaultReader<Part>): ReadableStream<Part> {
  return new ReadableStream<Part>({
    async pull(controller) {
      const next = held.shift();
      if (next) return controller.enqueue(next);
      const { done, value } = await reader.read();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel: (reason) => reader.cancel(reason),
  });
}

export function withFallback(
  primary: Model,
  fallback: Model,
  onFallback: (error: unknown) => void,
  firstOutputMs = FIRST_OUTPUT_MS,
): Model {
  return wrapLanguageModel({
    model: primary,
    middleware: {
      specificationVersion: 'v4',
      async wrapStream({ model, params }) {
        const slow = new AbortController();
        const timer = setTimeout(
          () => slow.abort(new Error('The model took too long to answer')),
          firstOutputMs,
        );
        const abortSignal = params.abortSignal
          ? AbortSignal.any([params.abortSignal, slow.signal])
          : slow.signal;
        const gaveUp = new Promise<never>((_resolve, reject) => {
          abortSignal.addEventListener('abort', () => reject(abortSignal.reason), { once: true });
        });
        gaveUp.catch(() => undefined);
        try {
          const result = await Promise.race([model.doStream({ ...params, abortSignal }), gaveUp]);
          const reader = result.stream.getReader();
          const held: Part[] = [];
          for (;;) {
            const { done, value } = await Promise.race([reader.read(), gaveUp]);
            if (done) break;
            if (value.type === 'error') throw value.error;
            held.push(value);
            if (OUTPUT.has(value.type)) break;
          }
          return { ...result, stream: replay(held, reader) };
        } catch (error) {
          if (params.abortSignal?.aborted) throw error;
          onFallback(error);
          return fallback.doStream(params);
        } finally {
          clearTimeout(timer);
        }
      },
    },
  });
}

export function configuredModel(
  config: ModelConfig,
  onFallback: (error: unknown) => void,
): Model | undefined {
  const chain = [
    build(config, config.LLM_PROVIDER, config.LLM_MODEL),
    build(config, config.LLM_FALLBACK_PROVIDER, config.LLM_FALLBACK_MODEL),
    build(config, config.LLM_BACKUP_PROVIDER, config.LLM_BACKUP_MODEL),
  ].filter((model) => model !== undefined);
  return chain.reduceRight<Model | undefined>(
    (next, model) => (next ? withFallback(model, next, onFallback) : model),
    undefined,
  );
}
