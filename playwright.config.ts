// playwright.config.ts — drives the REAL TanStack Start / Vite dev server
// (src/routes/*), the same app `npm run dev` starts on port 3000. No second
// framework or static server is scaffolded here.
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'list',
  // A cold Vite dev server compiles each route on first request; give
  // web-first assertions room for that instead of a flaky 5s default.
  expect: { timeout: 10_000 },
  use: {
    // Must match the port vite dev --port 3000 (see package.json "dev" script) uses.
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Starts the existing app under test (same command a developer runs locally).
  webServer: {
    command: 'npm run dev',
    url: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
