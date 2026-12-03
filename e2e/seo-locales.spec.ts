import { test, expect } from "@playwright/test";
import { writeFileSync } from "node:fs";
const origin = "http://127.0.0.1:3112";
const canonical = "https://cutsaloon.com";
const exactUrl = (path: string) => path === "/" ? /^https:\/\/cutsaloon\.com\/?$/ : canonical + path;
const pairs = ["/", "/prices", "/branches/gleem", "/branches/camp-caesar", "/services", "/services/hair-protein", "/groom"];
test.use({ javaScriptEnabled: false });
test.beforeEach(async ({context}) => {
  const file = process.env.SEO_CATALOG_FIXTURE_MODE_FILE;
  if (!file) throw new Error("Isolated fixture required");
  writeFileSync(file,"online");
  await context.route("**/*",route => new URL(route.request().url()).origin === origin && ["GET","HEAD"].includes(route.request().method()) ? route.continue() : route.abort());
});
test("translated routes are reachable with reciprocal hreflang and English server content", async ({page}) => {
  for (const ar of pairs) {
    const en = ar === "/" ? "/en" : "/en" + ar;
    for (const path of [ar,en]) {
      expect((await page.goto(path))?.status()).toBe(200);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href",exactUrl(path));
      await expect(page.locator('link[rel="alternate"][hreflang="ar-EG"]')).toHaveAttribute("href",exactUrl(ar));
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href",exactUrl(en));
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute("href",exactUrl(ar));
    }
    await expect(page.locator("main")).toHaveAttribute("lang","en");
    await expect(page.locator("main")).toHaveAttribute("dir","ltr");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('a[href="'+ar+'"][hreflang="ar-EG"]').first()).toBeVisible();
  }
});
test("English catalog, prices and packages are readable with JS disabled", async ({page}) => {
  await page.goto("/en/services/hair-protein");
  await expect(page.getByText("Fixture Protein",{exact:true})).toBeVisible();
  await expect(page.getByText("EGP 731",{exact:true})).toBeVisible();
  await expect(page.getByText("Fixture Haircut",{exact:true})).toHaveCount(0);
  await page.goto("/en/prices");
  await expect(page.getByRole("heading",{name:"Fixture Protein",exact:true})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Fixture Regular",exact:true})).toBeVisible();
  await page.goto("/en/groom");
  await expect(page.getByRole("heading",{name:"Fixture Groom",exact:true})).toBeVisible();
  await expect(page.getByRole("link",{name:"Customize your groom package"})).toHaveAttribute("href","/en/prices#groom");
});
