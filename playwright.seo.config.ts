import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";

export default defineConfig({
  testDir: "./e2e",
  testMatch: ["**/seo-foundation.spec.ts", "**/seo-revenue.spec.ts", "**/seo-locales.spec.ts", "**/seo-discovery.spec.ts", "**/member-bookings.spec.ts"],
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
      ...(process.env.SEO_CATALOG_FIXTURE_MODE_FILE ? {
        SEO_CATALOG_FIXTURE_MODE_FILE: process.env.SEO_CATALOG_FIXTURE_MODE_FILE,
        NEXT_PUBLIC_BOOKING_API_BASE_URL: "https://seo-fixture.invalid",
        NODE_OPTIONS: (process.env.NODE_OPTIONS ?? "") + " --require=" + resolve("e2e/fixtures/seo-catalog.cjs"),
      } : {}),
      DECEMBER_EXAM_PUBLIC_LAUNCH_ENABLED: "false",
      DECEMBER_EXAM_HOME_PREVIEW_ENABLED: "false",
      DECEMBER_EXAM_INTERNAL_REGISTRATION_ENABLED: "false",
    },
  },
});
