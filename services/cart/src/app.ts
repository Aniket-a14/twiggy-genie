import {
  type BaseConfig,
  connect,
  createServer,
  createServiceClient,
  migrate,
  ping,
} from '@twiggy/service-kit';
import { createCarts } from './application/carts.ts';
import { createGroups } from './application/groups.ts';
import { registerRoutes } from './http/routes.ts';
import { createCartStore } from './infrastructure/store.ts';

export interface CartConfig extends BaseConfig {
  DATABASE_URL: string;
  IDENTITY_URL: string;
  CATALOG_URL: string;
}

export async function buildCart(config: CartConfig) {
  const database = connect(config.DATABASE_URL);
  await migrate(database, new URL('../migrations', import.meta.url).pathname);
  const app = await createServer({ name: 'cart', config, checkHealth: () => ping(database) });
  const store = createCartStore(database);
  const dependencies = {
    store,
    catalog: createServiceClient('catalog', config.CATALOG_URL),
    identity: createServiceClient('identity', config.IDENTITY_URL),
  };
  registerRoutes(app, createCarts(dependencies), createGroups(dependencies), store);
  app.addHook('onClose', async () => void (await database.$client.end()));
  return app;
}
