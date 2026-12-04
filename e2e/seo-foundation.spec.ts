import { expect, test } from "@playwright/test";

const origin = "http://127.0.0.1:3112";
const canonical = "https://cutsaloon.com";

test.beforeEach(async ({ context }) => {
  // No external network calls and no browser-originated mutations.
  await context.route("**/*", route => {
    const req = route.request();
    const url = new URL(req.url());
    return url.origin === origin && ["GET", "HEAD"].includes(req.method())
      ? route.continue()
      : route.abort();
  });
});

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test("home hero serves one correctly sized asset at " + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport);
    const requested = new Set<string>();
    page.on("request", req => {
      const path = new URL(req.url()).pathname;
      if (/^\/hero(?:[-_].*)?\.(png|webp)$/.test(path)) requested.add(path);
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toContainText("الإسكندرية");
    const picture = page.locator("picture").filter({ has: page.locator('img[src="/hero_vertical.png"]') });
    await expect(picture).toHaveCount(1);
    const img = picture.locator("img");
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    const current = await img.evaluate((el: HTMLImageElement) => new URL(el.currentSrc).pathname);
    expect(current).toMatch(viewport.width < 768 ? /^\/hero_vertical-\d+\.webp$/ : /^\/hero-\d+\.webp$/);
    // Wait for page load and allow a browser paint so speculative route prefetch is covered.
    await page.waitForLoadState("load");
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    expect([...requested]).toEqual([current]);
    await expect(page.locator("img:not([alt])")).toHaveCount(0);
  });

  test("booking uses a single semantic heading at " + viewport.width, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/book", { waitUntil: "domcontentloaded" });
    await expect(page.locator("[data-book-shell]")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).not.toBeEmpty();
    const artwork = page.locator(viewport.width < 768 ? '[data-book-artwork="mobile"]' : '[data-book-artwork="desktop"]');
    await expect(artwork).toBeVisible();
    await expect(artwork).toHaveCSS("background-image", new RegExp(viewport.width < 768 ? "hero_vertical-480\\.webp" : "hero_vertical-941\\.webp"));
  });
}

test("branch pages publish real canonical identities and booking links", async ({ page }) => {
  for (const [slug, id, code] of [
    ["gleem", "gleem", "GLEEM"],
    ["camp-caesar", "camp-caesar", "CAMP_CAESAR"],
  ]) {
    const path = "/branches/" + slug;
    const response = await page.goto(path, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", canonical + path);
    await expect(page.locator("h1")).toHaveCount(1);
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
    const graph = JSON.parse(raw ?? "{}")["@graph"];
    expect(graph.find((n: { "@type": string; url?: string }) => n["@type"] === "WebPage")).toMatchObject({
      url: canonical + path, about: { "@id": canonical + "/#" + id },
    });
    await expect(page.locator('a[href^="/book?"][href*="branch=' + code + '"]').first()).toBeVisible();
  }
});

test("sitemap excludes historical offer and management remains noindex", async ({ page, request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBeTruthy();
  const urls = Array.from((await response.text()).matchAll(/<loc>(.*?)<\/loc>/g), m => m[1]);
  expect(urls.sort()).toEqual(["/", "/book", "/prices", "/cut-club", "/branches/gleem", "/branches/camp-caesar", "/services", "/services/hair-protein", "/groom", "/en", "/en/prices", "/en/branches/gleem", "/en/branches/camp-caesar", "/en/services", "/en/services/hair-protein", "/en/groom"].map(path => canonical + path).sort());
  for (const path of ["/booking", "/offers/november-protein"]) {
    const pageResponse = await page.goto(path, { waitUntil: "domcontentloaded" });
    expect(pageResponse?.status()).toBe(200);
    expect(new URL(page.url()).pathname).toBe(path);
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  }
  await expect(page.locator("h1")).toContainText("انتهى عرض");
});

test.describe("first screen without hydration", () => {
  test.use({ javaScriptEnabled: false });
  for (const width of [360, 767, 768, 1280]) {
    test("home heading and booking anchor visible at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect(page.locator("h1")).toBeVisible();
      const link = page.locator('[data-mobile-nav-overlay] a[data-book-now="true"]');
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", "/book");
      const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
      expect(JSON.parse(raw ?? "{}")["@graph"]).toBeTruthy();
    });
  }
});
