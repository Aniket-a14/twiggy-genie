import { loadConfig, start } from '@twiggy/service-kit';
import { z } from 'zod';
import { buildCatalog } from './app.ts';

const config = loadConfig({
  DATABASE_URL: z.url(),
  IDENTITY_URL: z.url(),
  OPENING_HOURS_CLOCK: z.string().optional(),
});

await start(await buildCatalog(config), config.PORT);
