import { test, expect } from "@playwright/test";

const cases = [
  ["/branches/gleem", "https://share.google/F4o7oOQVs3EJSgxaw"],
  ["/branches/camp-caesar", "https://maps.app.goo.gl/217r3pLutcKFAW2x7"],
  ["/en/branches/gleem", "https://share.google/F4o7oOQVs3EJSgxaw"],
  ["/en/branches/camp-caesar", "https://maps.app.goo.gl/217r3pLutcKFAW2x7"],
] as const;

for (const [path, map] of cases) {
  test(`unverified coordinates use existing directions links only: ${path}`, async ({ page }) => {
    const requests: string[] = [];
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin === "http://127.0.0.1:3112") return route.continue();
      if (url.hostname === "maps.google.com" ||
          ((url.hostname === "www.google.com" || url.hostname === "google.com") && url.pathname.startsWith("/maps")) ||
          url.hostname === "share.google" || url.hostname === "maps.app.goo.gl") requests.push(url.href);
      return route.abort();
    });
    expect((await page.goto(path, {waitUntil:"load"}))?.status()).toBe(200);
    await expect(page.locator("main").locator('a[href="' + map + '"]').first()).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    await expect(page.getByRole("button", {name: /عرض الخريطة|Show map/})).toHaveCount(0);
    expect(requests).toEqual([]);
  });
}
