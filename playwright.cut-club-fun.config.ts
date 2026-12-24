import { defineConfig } from "@playwright/test";

/** Screenshots and a short video of the owner's preview of the playful CUT CLUB look. Sample data only. */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/cut-club-fun-preview.spec.ts",
  outputDir: "test-results/cut-club-fun",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3101",
    browserName: "chromium",
    channel: "chrome",
    headless: true,
    locale: "ar-EG",
    timezoneId: "Africa/Cairo",
    video: { mode: "on", size: { width: 390, height: 844 } },
  },
  webServer: {
    command: "npm run start -- -p 3101",
    url: "http://127.0.0.1:3101/club/preview",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NODE_ENV: "production", CUT_CLUB_FUN_UI_PREVIEW: "true" },
  },
});
