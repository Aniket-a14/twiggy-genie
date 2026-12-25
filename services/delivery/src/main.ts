import {
  createServer,
  createServiceAuth,
  createServiceClient,
  loadConfig,
  start,
} from '@twiggy/service-kit';
import { z } from 'zod';
import { createSimulator } from './simulator.ts';

const POLL_MS = 2_000;
/** Unhealthy if no poll has succeeded for this long. */
const STALE_MS = 60_000;

const config = loadConfig({
  IDENTITY_URL: z.url(),
  ORDER_URL: z.url(),
  DELIVERY_SERVICE_SECRET: z.string().min(32),
  ORDER_STAGE_SECONDS: z.coerce.number().int().min(1).max(3600).default(30),
});

let lastSuccess = Date.now();
const app = await createServer({
  name: 'delivery',
  config,
  checkHealth: async () => {
    if (Date.now() - lastSuccess > STALE_MS) throw new Error('simulator stalled');
  },
});

const tick = createSimulator(
  createServiceClient('order', config.ORDER_URL),
  createServiceAuth(
    createServiceClient('identity', config.IDENTITY_URL),
    'delivery',
    config.DELIVERY_SERVICE_SECRET,
  ),
  config.ORDER_STAGE_SECONDS,
);

let stopped = false;
async function run() {
  if (stopped) return;
  try {
    const advanced = await tick();
    lastSuccess = Date.now();
    if (advanced) app.log.info({ advanced }, 'orders advanced');
  } catch (error) {
    app.log.warn({ err: error }, 'simulator tick failed');
  }
  setTimeout(run, POLL_MS).unref();
}

await start(app, config.PORT, async () => {
  stopped = true;
});
void run();
