import { defineConfig, devices } from '@playwright/test';

// Set PLAYWRIGHT_EVIDENCE=true to record screenshots/videos for every test (test report evidence).
const evidence = process.env.PLAYWRIGHT_EVIDENCE === 'true';

export default defineConfig({
  testDir: './e2e',
  timeout: 30 * 1000,
  fullyParallel: false,
  retries: 0,
  workers: 1,
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR ?? 'test-results',
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:4200',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: 'on-first-retry',
    screenshot: evidence ? 'on' : 'off',
    video: evidence ? 'on' : 'off',
    launchOptions: {
      args: [
        '--use-fake-device-for-media-stream',
        '--use-fake-ui-for-media-stream',
      ],
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
