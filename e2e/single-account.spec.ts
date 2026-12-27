import { expect, test, type Page } from "@playwright/test";

const shots = "test-results/single-account/shots/";
const iphone = { width: 390, height: 844 };
const desktop = { width: 1440, height: 900 };

/**
 * A made-up sign-in cookie, sent as a request header: a browser won't store a __Host- cookie
 * over plain http. The layout only checks that one is there; nothing here reaches the cashier.
 */
async function signIn(page: Page) {
  await page.setExtraHTTPHeaders({ cookie: "__Host-cutclub_session=" + "A".repeat(43) });
}

test.beforeEach(async ({ page }) => {
  await page.route("**/api/club/**", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, code: "SESSION_REQUIRED" }) }));
});

test("phone menu, signed out: one «دخول» that opens CUT CLUB, no «حسابي»", async ({ page }) => {
  await page.setViewportSize(iphone);
  await page.goto("/");
  await page.locator("[data-global-mobile-nav]").getByRole("button", { name: "فتح القائمة" }).click();
  const link = page.getByTestId("menu-club-card");
  await expect(link).toBeVisible();
  await expect(link).toHaveText(/دخول/);
  await expect(link).toHaveAttribute("href", "/club");
  await expect(page.locator('a[href="/client"]')).toHaveCount(0);
  await page.waitForTimeout(600);
  await page.screenshot({ path: shots + "1-phone-menu-signed-out.png" });
});

test("phone menu, signed in: only the CUT CLUB card", async ({ page }) => {
  await signIn(page);
  await page.setViewportSize(iphone);
  await page.goto("/");
  await page.locator("[data-global-mobile-nav]").getByRole("button", { name: "فتح القائمة" }).click();
  await expect(page.getByTestId("menu-club-card")).toBeVisible();
  await expect(page.getByTestId("menu-club-card")).toHaveAttribute("href", "/club");
  await expect(page.getByTestId("menu-account-link")).toHaveCount(0);
  await expect(page.locator('a[href="/client"]')).toHaveCount(0);
  await page.waitForTimeout(600);
  await page.screenshot({ path: shots + "2-phone-menu-signed-in.png" });
});

test("old «حسابي» links open the CUT CLUB sign-in", async ({ page }) => {
  await page.setViewportSize(iphone);
  for (const path of ["/client", "/client?redirect=/book", "/client/loyalty?clientId=1"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/club$/);
    await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
  }
  await page.screenshot({ path: shots + "3-phone-client-opens-cut-club-sign-in.png" });
});

test("desktop top bar, signed out", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/");
  const button = page.getByTestId("club-account-button");
  await expect(button).toHaveText(/دخول/);
  await expect(button).toHaveAttribute("href", "/club");
  await expect(page.getByRole("menuitem", { name: "حسابي" })).toHaveCount(0);
  await page.screenshot({ path: shots + "4-desktop-signed-out.png", clip: { x: 0, y: 0, width: 1440, height: 120 } });
});

test("desktop top bar, signed in", async ({ page }) => {
  await signIn(page);
  await page.setViewportSize(desktop);
  await page.goto("/");
  await expect(page.getByTestId("club-account-button")).toHaveText(/محفظتي/);
  await expect(page.getByRole("menuitem", { name: "حسابي" })).toHaveCount(0);
  await page.screenshot({ path: shots + "5-desktop-signed-in.png", clip: { x: 0, y: 0, width: 1440, height: 120 } });
});

test("CUT CLUB «حسابي» tab holds the bookings (sample data)", async ({ page }) => {
  await page.setViewportSize(iphone);
  await page.goto("/club/preview?area=profile");
  await expect(page.getByTestId("club-member-bookings")).toBeVisible();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: shots + "6-phone-cut-club-profile.png", fullPage: true });
});
