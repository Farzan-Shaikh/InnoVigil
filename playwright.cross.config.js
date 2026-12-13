// Cross-engine smoke run (npm run test:cross): WebKit with an iPhone profile and
// a desktop window, plus desktop Firefox. These are Playwright's browser
// engines with device emulation, not physical devices: no real iOS Safari,
// touch hardware, GPU or Android Chrome is involved.
// Prerequisites: a build served by `vite preview` and `npx playwright install webkit firefox`.
import { defineConfig, devices } from '@playwright/test';

export const BASE_URL = process.env.QA_BASE_URL || 'http://localhost:4173';

export default defineConfig({
  // Kept outside tests/e2e so the main Chromium run does not pick the subset up twice.
  testDir: 'tests/cross',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: Number(process.env.QA_WORKERS || 2),
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report/cross', open: 'never' }]],
  outputDir: 'test-results/cross',
  use: {
    baseURL: BASE_URL,
    headless: true,
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'webkit-iphone', use: { ...devices['iPhone 13'] } },
    { name: 'webkit-desktop', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } } },
    { name: 'firefox-desktop', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } } },
  ],
  // With QA_BASE_URL set the caller runs its own server (see playwright.config.js).
  webServer: process.env.QA_BASE_URL
    ? undefined
    : {
        command: 'npx vite preview --port 4173 --strictPort',
        port: 4173,
        reuseExistingServer: true,
        timeout: 60_000,
      },
});
