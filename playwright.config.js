// Playwright end-to-end configuration (QA, agent 7).
// Runs against the production preview build: run `npm run build` first.
// The preview server on :4173 is reused when already running, otherwise started.
import { defineConfig, devices } from '@playwright/test';

export const BASE_URL = process.env.QA_BASE_URL || 'http://localhost:4173';

/*
 * Launch flags.
 * SWIFTSHADER_ARGS is the full set requested for WebGL work. The `webgl`
 * project applies it to tests/e2e/webgl.spec.js (all ?webgl=force cases,
 * including the ?intro=1&webgl=force start-up).
 *
 * The default project leaves out `--use-angle=swiftshader`. On this machine that
 * flag moves compositing onto SwiftShader as well, and lazy routes then took
 * 5–20 s to produce a first frame after their chunk had loaded (measured with
 * tests/tools/gl-flags.mjs). Without it, routes render in ~0.6 s and WebGL is
 * still available through SwiftShader, so the app's software-GL detection is
 * exercised exactly the same way.
 */
export const SWIFTSHADER_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
export const DEFAULT_ARGS = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  // Software rendering is CPU-bound; more workers starve each other on this machine.
  workers: Number(process.env.QA_WORKERS || 3),
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  outputDir: 'test-results',
  use: {
    baseURL: BASE_URL,
    headless: true,
    // Traces are expensive here; enable with `--trace on` when debugging.
    trace: 'off',
    screenshot: 'only-on-failure',
    launchOptions: { args: DEFAULT_ARGS },
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: /webgl\.spec\.js/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, launchOptions: { args: DEFAULT_ARGS } },
    },
    {
      // ?webgl=force specs. SwiftShader is CPU-bound, so these run after the
      // main project, one at a time, with the full flag set; otherwise parallel
      // workers distort the timings (hand-over 6.6 s in parallel vs 2.9–4.1 s alone).
      // If `chromium` has unexpected failures this project is skipped; run it on
      // its own with: npx playwright test --project=webgl --no-deps
      name: 'webgl',
      testMatch: /webgl\.spec\.js/,
      dependencies: ['chromium'],
      fullyParallel: false,
      timeout: 90_000,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, launchOptions: { args: SWIFTSHADER_ARGS } },
    },
  ],
  // With QA_BASE_URL set (e.g. a per-agent preview on another port) the caller
  // runs its own server, so Playwright does not start one on :4173.
  webServer: process.env.QA_BASE_URL
    ? undefined
    : {
        command: 'npx vite preview --port 4173 --strictPort',
        port: 4173,
        reuseExistingServer: true,
        timeout: 60_000,
      },
});
