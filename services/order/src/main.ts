import { loadConfig, start } from '@twiggy/service-kit';
import { z } from 'zod';
import { buildOrder } from './app.ts';

const config = loadConfig({
  DATABASE_URL: z.url(),
  IDENTITY_URL: z.url(),
  CART_URL: z.url(),
  REDIS_URL: z.url(),
  ORDER_SERVICE_SECRET: z.string().min(32),
});

await start(await buildOrder(config), config.PORT);
