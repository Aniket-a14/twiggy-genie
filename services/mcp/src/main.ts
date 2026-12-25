import { loadConfig, start } from '@twiggy/service-kit';
import { z } from 'zod';
import { buildMcp } from './app.ts';

const config = loadConfig({
  IDENTITY_URL: z.url(),
  CATALOG_URL: z.url(),
  CART_URL: z.url(),
  ORDER_URL: z.url(),
});

await start(await buildMcp(config), config.PORT);
