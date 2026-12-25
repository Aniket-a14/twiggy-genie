import {
  type BaseConfig,
  connect,
  createServer,
  createSigner,
  migrate,
  ping,
} from '@twiggy/service-kit';
import { createAccounts } from './application/accounts.ts';
import { createProfiles } from './application/profiles.ts';
import { registerRoutes } from './http/routes.ts';

export interface IdentityConfig extends BaseConfig {
  DATABASE_URL: string;
  JWT_PRIVATE_KEY: string;
  ORDER_SERVICE_SECRET: string;
  DELIVERY_SERVICE_SECRET: string;
}

export async function buildIdentity(config: IdentityConfig) {
  const database = connect(config.DATABASE_URL);
  await migrate(database, new URL('../migrations', import.meta.url).pathname);
  const app = await createServer({ name: 'identity', config, checkHealth: () => ping(database) });
  registerRoutes(app, {
    accounts: createAccounts(database),
    profiles: createProfiles(database),
    sign: await createSigner(config.JWT_PRIVATE_KEY),
    serviceSecrets: {
      order: config.ORDER_SERVICE_SECRET,
      delivery: config.DELIVERY_SERVICE_SECRET,
    },
  });
  app.addHook('onClose', async () => void (await database.$client.end()));
  return app;
}
