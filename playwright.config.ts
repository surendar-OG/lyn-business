import { defineConfig } from '@playwright/test';

/**
 * Runs against the production build, not the dev server, because the things
 * worth checking (pinned scenes, reveal fallbacks, JSON-LD, sitemap) only exist
 * after `astro build`.
 *
 *   npm run build && npx playwright test
 */
export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 6_000 },
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4322',
    channel: 'msedge',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node tests/serve.mjs 4322',
    url: 'http://localhost:4322',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
