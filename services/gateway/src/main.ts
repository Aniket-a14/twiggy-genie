import { loadConfig, start } from '@twiggy/service-kit';
import { z } from 'zod';
import { buildGateway } from './app.ts';

const config = loadConfig({
  REDIS_URL: z.url(),
  IDENTITY_URL: z.url(),
  CATALOG_URL: z.url(),
  CART_URL: z.url(),
  ORDER_URL: z.url(),
  MCP_URL: z.url(),
  AGENT_URL: z.url(),
  EVAL_TOKENS_PER_MINUTE: z.coerce.number().int().positive().default(60),
});

await start(await buildGateway(config), config.PORT);
