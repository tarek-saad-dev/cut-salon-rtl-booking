import { expect, test, type Page } from "@playwright/test";

const shots = "test-results/cut-club-fun/shots/";
async function noOverflow(page: Page) {
  const delta = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(delta).toBeLessThanOrEqual(2);
}
const phone = { width: 390, height: 844 };

let calls: string[] = [];
test.beforeEach(async ({ page }) => {
  // The preview never calls the cashier system. Any /api/club request here would be a bug.
  calls = [];
  await page.route("**/api/club/**", route => { calls.push(route.request().url()); return route.abort(); });
});
test.afterEach(() => { expect(calls).toEqual([]); });

for (const area of ["wallet", "memberships", "referrals", "challenges"] as const) {
  test("preview " + area + " on a phone", async ({ page }) => {
    await page.setViewportSize(phone);
    await page.goto("/club/preview?area=" + area);
    await expect(page.locator('[data-fun-ui="on"]')).toBeVisible();
    await expect(page.getByTestId("shanabo").first()).toBeVisible();
    await page.waitForTimeout(1800);
    await noOverflow(page);
    await page.screenshot({ path: shots + "phone-" + area + ".png", fullPage: true });
  });
}

test("preview store and mystery box reveal on a phone", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.999; });
  await page.setViewportSize(phone);
  await page.goto("/club/preview?area=rewards");
  await expect(page.getByTestId("mystery-box")).toBeVisible();
  await page.waitForTimeout(1500);
  await noOverflow(page);
  await page.screenshot({ path: shots + "phone-rewards.png", fullPage: true });
  await page.getByRole("button", { name: /افتح بـ/ }).click();
  await page.getByRole("button", { name: "افتح الصندوق" }).click();
  await expect(page.getByTestId("club-box-reveal")).toHaveAttribute("data-phase", "shaking");
  // Frames of the whole opening, for an animated preview.
  for (let i = 0; i < 30; i++) {
    await page.screenshot({ path: shots + "frames/box-" + String(i).padStart(2, "0") + ".jpg", type: "jpeg", quality: 70, scale: "css" });
    await page.waitForTimeout(90);
  }
  await expect(page.getByTestId("club-box-reveal")).toHaveAttribute("data-phase", "revealed", { timeout: 5000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: shots + "phone-box-revealed.png" });
  await page.getByRole("button", { name: "حلو! تمام" }).click();
  await expect(page.getByTestId("club-box-reveal")).toHaveCount(0);
  await page.getByRole("button", { name: /اشتري بـ/ }).first().click();
  await page.getByRole("button", { name: "تأكيد الشراء" }).click();
  await expect(page.getByTestId("club-celebration")).toBeVisible();
  await page.waitForTimeout(700);
  await page.screenshot({ path: shots + "phone-reward-bought.png" });
});

test("preview wallet and store on a desktop, and the old look for comparison", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/club/preview?area=wallet");
  await page.waitForTimeout(1800);
  await noOverflow(page);
  await page.screenshot({ path: shots + "desktop-wallet.png" });
  await page.goto("/club/preview?area=rewards");
  await page.waitForTimeout(1800);
  await page.screenshot({ path: shots + "desktop-rewards.png", fullPage: true });
  await page.setViewportSize(phone);
  await page.goto("/club/preview?area=wallet&look=old");
  await expect(page.locator('[data-fun-ui="off"]')).toBeVisible();
  await page.screenshot({ path: shots + "phone-wallet-old-look.png", fullPage: true });
});

test("preview respects reduced motion", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: phone, baseURL: "http://127.0.0.1:3101" });
  const page = await context.newPage();
  await page.goto("/club/preview?area=rewards");
  await page.getByRole("button", { name: /افتح بـ/ }).click();
  await page.getByRole("button", { name: "افتح الصندوق" }).click();
  await expect(page.getByTestId("club-box-reveal")).toHaveAttribute("data-phase", "revealed");
  await expect(page.getByTestId("club-confetti")).toHaveCount(0);
  await context.close();
});

test("the preview is the only place the sample data shows", async ({ page }) => {
  await page.goto("/club/wallet", { waitUntil: "domcontentloaded" });
  expect(await page.content()).not.toContain("KARIM-DEMO");
  expect(await page.content()).not.toContain("كريم تجربة");
});
