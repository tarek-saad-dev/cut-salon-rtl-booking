import { expect, test, type Page } from "@playwright/test";

const shots = "test-results/nav-english/shots/";
const iphone = { width: 390, height: 844 };

test.beforeEach(async ({ page }) => {
  // Never touch a customer account: CUT CLUB answers "signed out".
  await page.route("**/api/club/**", route => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, code: "SESSION_REQUIRED" }) }));
  await page.setViewportSize(iphone);
});

async function openMenu(page: Page, name: string) {
  await page.locator("[data-global-mobile-nav]").getByRole("button", { name }).click();
  await expect(page.getByTestId("menu-club-card")).toBeVisible();
  await page.waitForTimeout(900);
}

test("Arabic phone menu", async ({ page }) => {
  await page.goto("/");
  await openMenu(page, "فتح القائمة");
  await expect(page.locator('a[href="/client"]')).toHaveCount(0);
  await page.screenshot({ path: shots + "01-ar-menu.png" });
});

test("English phone menu", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await openMenu(page, "Open menu");
  await expect(page.getByRole("link", { name: "Prices" })).toHaveAttribute("href", "/en/prices");
  await page.screenshot({ path: shots + "02-en-menu.png" });
});

for (const [name, path] of [
  ["03-ar-home", "/"], ["04-en-home", "/en"],
  ["05-ar-prices", "/prices"], ["06-en-prices", "/en/prices"],
  ["07-en-gleem", "/en/branches/gleem"], ["08-en-groom", "/en/groom"],
  ["09-en-services", "/en/services"], ["10-en-protein", "/en/services/hair-protein"],
] as const) {
  test(`full page ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle").catch(() => undefined);
    // Scroll through once so lazy sections and photos load.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: shots + name + "-top.png" });
    await page.screenshot({ path: shots + name + "-full.png", fullPage: true });
  });
}
