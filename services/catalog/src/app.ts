import {
  type BaseConfig,
  connect,
  createServer,
  createServiceClient,
  migrate,
  ping,
} from '@twiggy/service-kit';
import { createClock } from './domain/hours.ts';
import { registerRoutes } from './http/routes.ts';
import { createRepository } from './infrastructure/repository.ts';

export interface CatalogConfig extends BaseConfig {
  DATABASE_URL: string;
  IDENTITY_URL: string;
  OPENING_HOURS_CLOCK?: string | undefined;
}

export const migrationsDirectory = new URL('../migrations', import.meta.url).pathname;

export async function buildCatalog(config: CatalogConfig) {
  const database = connect(config.DATABASE_URL);
  await migrate(database, migrationsDirectory);
  const app = await createServer({
    name: 'catalog',
    config,
    checkHealth: () => ping(database),
    healthDetails: () => ({
      opening_hours_clock: config.OPENING_HOURS_CLOCK
        ? `fixed at ${config.OPENING_HOURS_CLOCK} IST`
        : 'real time (IST)',
    }),
  });
  registerRoutes(app, {
    repository: createRepository(database),
    identity: createServiceClient('identity', config.IDENTITY_URL),
    now: createClock(config.OPENING_HOURS_CLOCK),
  });
  app.addHook('onClose', async () => void (await database.$client.end()));
  return app;
}
