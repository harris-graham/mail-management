import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  // One shared in-memory database, so tests run one after another.
  workers: 1,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5055',
    // Uses the Edge already installed on Windows; set E2E_CHANNEL=chrome (or unset) elsewhere.
    channel: process.env.E2E_CHANNEL ?? 'msedge',
    locale: 'fr-FR',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'pnpm --filter @mail/api exec tsx test/e2e-server.ts',
    url: 'http://127.0.0.1:5055/api/health',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
