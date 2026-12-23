import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

try {
  process.loadEnvFile(path.join(import.meta.dirname, '.env.local'));
} catch {
  // CI provides the variables directly.
}

const baseURL = process.env.APP_ORIGIN ?? 'http://127.0.0.1:3000';

/**
 * End-to-end journeys in a real browser, against the production build of the application
 * and the local Supabase stack (auth service, Data API, mail catcher).
 *
 *   npx supabase start && npm run env:local && npm run build && npm run test:e2e
 */
export default defineConfig({
  testDir: 'tests/e2e',
  // The journeys share one database and one mail catcher, and some change settings.
  workers: 1,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL,
    trace: 'off',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
    // Where the shell names no language, Chromium takes file names for ASCII and a download
    // with an Arabic name arrives as plain "download". The browser is told, whatever the
    // shell says, so the journeys read the name a person would get.
    launchOptions: { env: { ...process.env, LC_ALL: 'C.UTF-8' } },
  },
  webServer: {
    command: 'npm run start',
    url: `${baseURL}/login`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
