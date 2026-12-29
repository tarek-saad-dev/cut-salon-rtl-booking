import { defineConfig } from "@playwright/test";

/** CUT CLUB school card and its stories: phone screenshots from the demo preview. No customer data. */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/school-shots.spec.ts",
  outputDir: "test-results/school",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3105",
    browserName: "chromium",
    channel: "chrome",
    headless: true,
    timezoneId: "Africa/Cairo",
    deviceScaleFactor: 2,
  },
  webServer: {
    command: "npm run start -- -p 3105",
    url: "http://127.0.0.1:3105/",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NODE_ENV: "production", CUT_CLUB_FUN_UI_PREVIEW: "true" },
  },
});
