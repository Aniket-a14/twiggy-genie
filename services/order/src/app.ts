import {
  type BaseConfig,
  connect,
  createServer,
  createServiceAuth,
  createServiceClient,
  migrate,
  ping,
} from '@twiggy/service-kit';
import { createCheckout } from './application/checkout.ts';
import { createOrders } from './application/orders.ts';
import { createOutbox } from './application/outbox.ts';
import { registerRoutes } from './http/routes.ts';
import { createEventBus } from './infrastructure/events.ts';

export interface OrderConfig extends BaseConfig {
  DATABASE_URL: string;
  IDENTITY_URL: string;
  CART_URL: string;
  REDIS_URL: string;
  ORDER_SERVICE_SECRET: string;
}

const OUTBOX_INTERVAL_MS = 5_000;

export async function buildOrder(config: OrderConfig) {
  const database = connect(config.DATABASE_URL);
  await migrate(database, new URL('../migrations', import.meta.url).pathname);
  const app = await createServer({ name: 'order', config, checkHealth: () => ping(database) });

  const events = await createEventBus(config.REDIS_URL);
  const cart = createServiceClient('cart', config.CART_URL);
  const serviceToken = createServiceAuth(
    createServiceClient('identity', config.IDENTITY_URL),
    'order',
    config.ORDER_SERVICE_SECRET,
  );
  const outbox = createOutbox(database, cart, serviceToken);
  registerRoutes(app, {
    checkout: createCheckout({ database, cart, outbox, publish: events.publish }),
    orders: createOrders(database, events.publish),
    events,
  });

  const retry = setInterval(() => {
    outbox.flush().catch((error) => app.log.warn({ err: error }, 'outbox retry failed'));
  }, OUTBOX_INTERVAL_MS);
  app.addHook('onClose', async () => {
    clearInterval(retry);
    events.close();
    await database.$client.end();
  });
  return app;
}
