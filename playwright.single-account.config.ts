import { defineConfig } from "@playwright/test";

/** One account (CUT CLUB) switched on: phone and desktop screenshots. Never calls the cashier system. */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/single-account.spec.ts",
  outputDir: "test-results/single-account",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3102",
    browserName: "chromium",
    channel: "chrome",
    headless: true,
    locale: "ar-EG",
    timezoneId: "Africa/Cairo",
  },
  webServer: {
    command: "npm run start -- -p 3102",
    url: "http://127.0.0.1:3102/cut-club",
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      NODE_ENV: "production",
      CUT_CLUB_SINGLE_ACCOUNT_ENABLED: "true",
      CUT_CLUB_WEBSITE_AUTH_ENABLED: "true",
      CUT_CLUB_FUN_UI_ENABLED: "true",
      CUT_CLUB_FUN_UI_PREVIEW: "true",
    },
  },
});
