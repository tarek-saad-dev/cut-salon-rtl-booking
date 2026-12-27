import { defineConfig } from "@playwright/test";

/** New phone menu and the English pages: phone screenshots in both languages. Read-only pages only. */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/nav-english.spec.ts",
  outputDir: "test-results/nav-english",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3104",
    browserName: "chromium",
    channel: "chrome",
    headless: true,
    timezoneId: "Africa/Cairo",
    deviceScaleFactor: 2,
  },
  webServer: {
    command: "npm run start -- -p 3104",
    url: "http://127.0.0.1:3104/",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NODE_ENV: "production", CUT_CLUB_SINGLE_ACCOUNT_ENABLED: "true" },
  },
});
