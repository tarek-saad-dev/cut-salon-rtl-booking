import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/seo-foundation.spec.ts",
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 12_000 },
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3112",
    browserName: "chromium",
    headless: true,
    serviceWorkers: "block",
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 -p 3112",
    url: "http://127.0.0.1:3112",
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      NODE_ENV: "production",
      DECEMBER_EXAM_PUBLIC_LAUNCH_ENABLED: "false",
      DECEMBER_EXAM_HOME_PREVIEW_ENABLED: "false",
      DECEMBER_EXAM_INTERNAL_REGISTRATION_ENABLED: "false",
    },
  },
});
