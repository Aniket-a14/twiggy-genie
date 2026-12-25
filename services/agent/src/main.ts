import { loadConfig, start } from '@twiggy/service-kit';
import { z } from 'zod';
import { buildAgent } from './app.ts';
import { PROVIDERS } from './infrastructure/models.ts';

/** Compose passes unset variables as empty strings. */
const optional = <Schema extends z.ZodType>(schema: Schema) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const config = loadConfig({
  DATABASE_URL: z.url(),
  IDENTITY_URL: z.url(),
  MCP_URL: z.url(),
  ORDER_URL: z.url(),
  OPENING_HOURS_CLOCK: optional(z.string()),
  WEATHER_URL: optional(z.string()),
  LLM_PROVIDER: optional(z.enum(PROVIDERS)),
  LLM_MODEL: optional(z.string()),
  LLM_FALLBACK_PROVIDER: optional(z.enum(PROVIDERS)),
  LLM_FALLBACK_MODEL: optional(z.string()),
  LLM_BACKUP_PROVIDER: optional(z.enum(PROVIDERS)),
  LLM_BACKUP_MODEL: optional(z.string()),
  GOOGLE_GENERATIVE_AI_API_KEY: optional(z.string()),
  GROQ_API_KEY: optional(z.string()),
  OPENROUTER_API_KEY: optional(z.string()),
  CLOUDFLARE_ACCOUNT_ID: optional(z.string()),
  CLOUDFLARE_API_TOKEN: optional(z.string()),
});

await start(await buildAgent(config), config.PORT);
