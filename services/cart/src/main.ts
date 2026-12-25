import { loadConfig, start } from '@twiggy/service-kit';
import { z } from 'zod';
import { buildCart } from './app.ts';

const config = loadConfig({
  DATABASE_URL: z.url(),
  IDENTITY_URL: z.url(),
  CATALOG_URL: z.url(),
});

await start(await buildCart(config), config.PORT);
