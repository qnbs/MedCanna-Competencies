import { defineConfig } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:4173/MedCanna-Competencies/';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        browserName: 'chromium',
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'mobile',
      use: {
        browserName: 'chromium',
        viewport: { width: 360, height: 800 },
      },
    },
  ],
  webServer: {
    command: process.env.CI
      ? 'pnpm run preview -- --host 127.0.0.1 --port 4173 --strictPort'
      : 'pnpm run build && pnpm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
