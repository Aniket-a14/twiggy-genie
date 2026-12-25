import { loadConfig, start } from '@twiggy/service-kit';
import { z } from 'zod';
import { buildIdentity } from './app.ts';

const config = loadConfig({
  DATABASE_URL: z.url(),
  JWT_PRIVATE_KEY: z.string().min(1),
  ORDER_SERVICE_SECRET: z.string().min(32),
  DELIVERY_SERVICE_SECRET: z.string().min(32),
});

await start(await buildIdentity(config), config.PORT);
