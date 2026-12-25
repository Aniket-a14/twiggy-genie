import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;

/** Needs the stack running, with a model configured, and a built web app. */
export default defineConfig({
  testDir: './e2e',
  timeout: 180_000,
  expect: { timeout: 90_000 },
  workers: 1,
  reporter: 'list',
  use: { baseURL: process.env.WEB_URL ?? `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'mobile', use: devices['Pixel 7'] },
  ],
  ...(!process.env.WEB_URL && {
    webServer: {
      command: `pnpm --filter @twiggy/web build && pnpm --filter @twiggy/web exec next start -p ${PORT}`,
      url: `http://localhost:${PORT}/login`,
      timeout: 180_000,
      reuseExistingServer: false,
    },
  }),
});
