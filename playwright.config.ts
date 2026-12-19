import { defineConfig, devices } from '@playwright/test';

// Its own port, so tests never clash with "npm run dev".
const url = 'http://localhost:4329/portfolio-website/';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: url },
  projects: [
    { name: 'chromium', testIgnore: /capture/, use: { ...devices['Desktop Chrome'] } },
    { name: 'capture', testMatch: /capture/, use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4329',
    url,
    timeout: 120_000,
  },
});
