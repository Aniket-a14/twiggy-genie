import {
  type BaseConfig,
  connect,
  createServer,
  createServiceClient,
  createVerifier,
  migrate,
  ping,
} from '@twiggy/service-kit';
import { registerRoutes } from './http/routes.ts';
import { configuredModel, type ModelConfig } from './infrastructure/models.ts';
import { createConversationStore } from './infrastructure/store.ts';
import { createWeather } from './infrastructure/weather.ts';

export interface AgentConfig extends BaseConfig, ModelConfig {
  DATABASE_URL: string;
  IDENTITY_URL: string;
  MCP_URL: string;
  ORDER_URL: string;
  WEATHER_URL?: string | undefined;
  OPENING_HOURS_CLOCK?: string | undefined;
}

const PURGE_EVERY_MS = 60 * 60 * 1000;

export async function buildAgent(config: AgentConfig) {
  const database = connect(config.DATABASE_URL);
  await migrate(database, new URL('../migrations', import.meta.url).pathname);
  const store = createConversationStore(database);
  await store.purge();

  let model: ReturnType<typeof configuredModel>;
  const app = await createServer({
    name: 'agent',
    config,
    checkHealth: () => ping(database),
    healthDetails: () => ({ model: model ? 'configured' : 'not configured' }),
  });
  model = configuredModel(config, (error) =>
    app.log.warn({ reason: String(error) }, 'a model failed, trying the next one'),
  );

  registerRoutes(app, {
    store,
    identity: createServiceClient('identity', config.IDENTITY_URL),
    orders: createServiceClient('order', config.ORDER_URL),
    verify: await createVerifier(config.JWT_PUBLIC_KEY),
    model,
    mcpUrl: `${config.MCP_URL}/mcp`,
    fixedClock: config.OPENING_HOURS_CLOCK,
    weather: createWeather(
      config.WEATHER_URL ?? 'https://api.open-meteo.com/v1/forecast',
      fetch,
      (error) => app.log.warn({ reason: String(error) }, 'the weather could not be read'),
    ),
  });

  const purging = setInterval(
    () => void store.purge().catch((error) => app.log.error({ err: error }, 'purge failed')),
    PURGE_EVERY_MS,
  );
  app.addHook('onClose', async () => {
    clearInterval(purging);
    await database.$client.end();
  });
  return app;
}
