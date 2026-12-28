import { defineConfig } from "@playwright/test";

/** CUT STORE owner preview with sample products: phone and desktop screenshots. Reads no cashier data. */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/store-preview.spec.ts",
  outputDir: "test-results/store-preview",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3106",
    browserName: "chromium",
    channel: "chrome",
    headless: true,
    timezoneId: "Africa/Cairo",
    deviceScaleFactor: 2,
  },
  webServer: {
    command: "npm run start -- -p 3106",
    url: "http://127.0.0.1:3106/",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NODE_ENV: "production", CUT_STORE_PREVIEW: "true" },
  },
});
