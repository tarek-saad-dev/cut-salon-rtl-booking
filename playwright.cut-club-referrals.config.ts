import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";

const origin = "https://127.0.0.1:3113";
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/cut-club-responsive.spec.ts",
  grep: /@referral-fixture/,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 12_000 },
  reporter: "list",
  use: { baseURL: origin, browserName: "chromium", headless: true, serviceWorkers: "block", ignoreHTTPSErrors: true },
  webServer: {
    command: "node e2e/fixtures/cut-club-referrals-https.cjs",
    url: origin + "/club",
    timeout: 120_000,
    reuseExistingServer: false,
    ignoreHTTPSErrors: true, // ephemeral loopback certificate only
    gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
    env: {
      NODE_ENV: "production",
      CUT_CLUB_BROWSER_FIXTURE: "1",
      CUT_CLUB_WEBSITE_AUTH_ENABLED: "true",
      CUT_CLUB_WEBSITE_REFERRALS_ENABLED: "true",
      CUT_CLUB_CASHER_ORIGIN: "https://cut-club-fixture.invalid",
      CUT_CLUB_BFF_SHARED_KEY: "synthetic-cut-club-browser-fixture-key-only",
      CUT_CLUB_PUBLIC_ORIGIN: origin,
      NEXT_PUBLIC_BOOKING_API_BASE_URL: "https://seo-fixture.invalid",
      NODE_OPTIONS: (process.env.NODE_OPTIONS ?? "") + " --require=" + resolve("e2e/fixtures/cut-club-referrals.cjs"),
      DECEMBER_EXAM_PUBLIC_LAUNCH_ENABLED: "false",
      DECEMBER_EXAM_HOME_PREVIEW_ENABLED: "false",
      DECEMBER_EXAM_INTERNAL_REGISTRATION_ENABLED: "false",
    },
  },
});
