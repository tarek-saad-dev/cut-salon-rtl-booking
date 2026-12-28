import { expect, test, type Page } from "@playwright/test";

const shots = "test-results/store-preview/shots/";
const phone = { width: 390, height: 844 };

test.beforeEach(async ({ page }) => {
  await page.route("**/api/club/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: false, code: "SESSION_REQUIRED" }) }));
});

async function noSideScroll(page: Page) {
  const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(w).toBeLessThanOrEqual(1);
}

test("the real store is closed while its switch is off", async ({ page }) => {
  const res = await page.goto("/store");
  expect(res?.status()).toBe(404);
});

test("store home on a phone, then a search", async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto("/store/preview");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("خليك بنفس اللوك");
  await noSideScroll(page);
  await page.screenshot({ path: shots + "01-phone-store.png" });
  await page.screenshot({ path: shots + "02-phone-store-full.png", fullPage: true });
  await page.getByRole("button", { name: "تثبيت من غير لمعة" }).click();
  await expect(page.getByText("1 منتج")).toBeVisible();
  await page.screenshot({ path: shots + "03-phone-search.png" });
  await page.getByRole("searchbox").fill("");
  await page.getByRole("button", { name: /فلتر/ }).first().click();
  await page.getByRole("button", { name: "كامب شيزار" }).click();
  await page.screenshot({ path: shots + "04-phone-filter.png" });
});

test("product page on a phone, add to cart", async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto("/store/preview?p=matte-clay");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ماط كلاي");
  await noSideScroll(page);
  await page.screenshot({ path: shots + "05-phone-product.png" });
  await page.screenshot({ path: shots + "06-phone-product-full.png", fullPage: true });
  await page.getByRole("button", { name: /أضف للسلة/ }).click();
  await expect(page.getByRole("button", { name: /اتضاف للسلة/ })).toBeVisible();
  await expect(page.getByLabel("السلة: 1")).toBeVisible();
  await page.screenshot({ path: shots + "07-phone-added.png" });
});

test("desktop store and product", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/store/preview");
  await page.screenshot({ path: shots + "08-desktop-store.png" });
  await page.goto("/store/preview?p=matte-clay");
  await page.screenshot({ path: shots + "09-desktop-product.png" });
});

test("cart, pickup choice and order page on a phone", async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto("/store/preview?p=matte-clay");
  await page.getByRole("button", { name: /أضف للسلة/ }).click();
  await page.goto("/store/preview?p=lord-hair-cream");
  await page.getByRole("button", { name: /أضف للسلة/ }).click();
  await page.getByLabel(/السلة: 2/).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("السلة");
  await noSideScroll(page);
  await page.screenshot({ path: shots + "10-phone-cart.png", fullPage: true });
  await page.getByRole("radio", { name: /استلام من الفرع/ }).check();
  await page.getByRole("button", { name: "كامب شيزار" }).click();
  await page.getByLabel("الاسم").fill("كريم");
  await page.getByLabel("رقم الموبايل").fill("01000000000");
  await page.screenshot({ path: shots + "11-phone-checkout.png", fullPage: true });
  await page.getByRole("button", { name: /أكّد الطلب/ }).click();
  await expect(page.getByText("CS26-00001")).toBeVisible();
  await page.screenshot({ path: shots + "12-phone-order.png", fullPage: true });
});
