/** The configured model, with an optional second provider for when the first one fails. */
import { createGoogle } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { wrapLanguageModel } from 'ai';

export const PROVIDERS = ['google', 'groq', 'openrouter'] as const;
export type Provider = (typeof PROVIDERS)[number];

export interface ModelConfig {
  LLM_PROVIDER?: Provider | undefined;
  LLM_MODEL?: string | undefined;
  LLM_FALLBACK_PROVIDER?: Provider | undefined;
  LLM_FALLBACK_MODEL?: string | undefined;
  GOOGLE_GENERATIVE_AI_API_KEY?: string | undefined;
  GROQ_API_KEY?: string | undefined;
  OPENROUTER_API_KEY?: string | undefined;
}

export type Model = Extract<
  Parameters<typeof wrapLanguageModel>[0]['model'],
  { specificationVersion: 'v4' }
>;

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
  const apiKey = config.OPENROUTER_API_KEY;
  return apiKey ? createOpenRouter({ apiKey })(modelId) : undefined;
}

export function withFallback(
  primary: Model,
  fallback: Model,
  onFallback: (error: unknown) => void,
): Model {
  return wrapLanguageModel({
    model: primary,
    middleware: {
      specificationVersion: 'v4',
      async wrapStream({ doStream, params }) {
        try {
          return await doStream();
        } catch (error) {
          if (params.abortSignal?.aborted) throw error;
          onFallback(error);
          return fallback.doStream(params);
        }
      },
    },
  });
}

export function configuredModel(
  config: ModelConfig,
  onFallback: (error: unknown) => void,
): Model | undefined {
  const primary = build(config, config.LLM_PROVIDER, config.LLM_MODEL);
  const fallback = build(config, config.LLM_FALLBACK_PROVIDER, config.LLM_FALLBACK_MODEL);
  if (primary && fallback) return withFallback(primary, fallback, onFallback);
  return primary ?? fallback;
}
