import { test, expect } from "@playwright/test";

const cases = [
  ["/branches/gleem", "0x14f5c50068d062fb:0x4c1eacf13c6e3a4c", "ar"],
  ["/branches/camp-caesar", "0x14f5c5b9fcd8ee91:0xf4e2a0f36b76119e", "ar"],
  ["/en/branches/gleem", "0x14f5c50068d062fb:0x4c1eacf13c6e3a4c", "en"],
  ["/en/branches/camp-caesar", "0x14f5c5b9fcd8ee91:0xf4e2a0f36b76119e", "en"],
] as const;
for (const [path, place, language] of cases) {
  test(`owner named-place map loads on explicit interaction: ${path}`, async ({ page }) => {
    const requests: string[] = [];
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin === "http://127.0.0.1:3112") return route.continue();
      if (url.hostname === "www.google.com" && url.pathname.startsWith("/maps")) {
        requests.push(url.href);
        return route.fulfill({status:200,contentType:"text/html",body:"<html><body>Map fixture</body></html>"});
      }
      return route.abort();
    });
    expect((await page.goto(path, {waitUntil:"load"}))?.status()).toBe(200);
    const dir = page.getByRole("link", {name:language === "ar" ? "الاتجاهات" : "Get directions", exact:true});
    await expect(dir).toHaveAttribute("target","_blank");
    expect(await dir.getAttribute("href")).toContain(place);
    await expect(page.locator("iframe")).toHaveCount(0);
    expect(requests).toEqual([]);
    await page.getByRole("button",{name:language === "ar" ? "عرض الخريطة" : "Show map",exact:true}).click();
    const frame = page.locator("iframe");
    await expect(frame).toHaveCount(1);
    await expect(frame).toHaveAttribute("title", /.+/);
    await frame.scrollIntoViewIfNeeded();
    await expect.poll(()=>requests.length).toBe(1);
    const url = new URL(requests[0]);
    expect(url.pathname).toBe("/maps/embed");
    expect(url.searchParams.get("pb")).toContain(place);
    expect(url.searchParams.get("pb")).toContain(language === "ar" ? "!1sar!2seg" : "!1sen!2seg");
  });
}
