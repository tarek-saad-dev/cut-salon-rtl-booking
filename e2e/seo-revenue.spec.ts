import { expect, test } from "@playwright/test";
import { writeFileSync } from "node:fs";

const modeFile = process.env.SEO_CATALOG_FIXTURE_MODE_FILE;
const origin = "http://127.0.0.1:3112";

test.use({ javaScriptEnabled: false });
test.beforeEach(async ({ context }) => {
  if (!modeFile) throw new Error("SEO fixture mode file is required; never test against live APIs");
  writeFileSync(modeFile, "online");
  await context.route("**/*", route => {
    const req = route.request();
    return new URL(req.url()).origin === origin && ["GET", "HEAD"].includes(req.method()) ? route.continue() : route.abort();
  });
});
test.afterEach(() => { if (modeFile) writeFileSync(modeFile, "online"); });

test("original prices render services and both package types without JavaScript", async ({ page }) => {
  const res = await page.goto("/prices");
  expect(res?.status()).toBe(200);
  const main = page.locator("main");
  await expect(main.getByRole("heading", { name: "بروتين اختبار", exact: true })).toBeVisible();
  await expect(main.getByText("731 ج.م", { exact: true })).toBeVisible();
  await expect(main.getByRole("heading", { name: "باقة اختبار عادية", exact: true })).toBeVisible();
  await expect(main.getByRole("heading", { name: "باقة عريس اختبار", exact: true })).toBeVisible();
  await expect(main.getByText("خدمة اختبار غير نشطة", { exact: true })).toHaveCount(0);
  await expect(page.locator("h1")).toHaveCount(1);
});

test("services catalog and protein landing render filtered data with branch-neutral booking URLs", async ({ page }) => {
  for (const path of ["/services", "/services/hair-protein"]) {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://cutsaloon.com" + path);
    await expect(page.locator("h1")).toHaveCount(1);
    const catalog = page.locator('section[aria-labelledby="catalog-title"]');
    await expect(catalog.getByText("بروتين اختبار", { exact: true })).toBeVisible();
    await expect(catalog.getByText("731 ج.م", { exact: true })).toBeVisible();
    await expect(catalog.getByText("خدمة اختبار غير نشطة", { exact: true })).toHaveCount(0);
    await expect(catalog.getByText("حلاقة اختبار", { exact: true })).toHaveCount(path === "/services" ? 1 : 0);
    const href = await catalog.locator('a[href*="services=901"]').getAttribute("href");
    const intent = new URL(href!, origin);
    expect(intent.pathname).toBe("/book");
    expect(intent.searchParams.get("mode")).toBe("nearest");
    expect(intent.searchParams.has("branch")).toBe(false);
  }
});

test("groom package SSR includes real fixture core services and package handoff", async ({ page }) => {
  expect((await page.goto("/groom"))?.status()).toBe(200);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://cutsaloon.com/groom");
  const section = page.locator('section[aria-labelledby="groom-packages"]');
  await expect(section.getByRole("heading", { name: "باقة عريس اختبار" })).toBeVisible();
  await expect(section.getByText("1,739 ج.م", { exact: true })).toBeVisible();
  await expect(section.getByText("حلاقة اختبار", { exact: true })).toBeVisible();
  const href = await section.getByRole("link", { name: "احجز الباقة الأساسية" }).getAttribute("href");
  const intent = new URL(href!, origin);
  expect(intent.pathname).toBe("/book");
  expect(intent.searchParams.get("packageId")).toBe("952");
  expect(intent.searchParams.get("services")).toBe("902");
  expect(intent.searchParams.has("branch")).toBe(false);
  await expect(section.getByRole("link", { name: "تخصيص باقة العريس" })).toHaveAttribute("href", "/prices#groom");
});

test("outage keeps useful indexable pages and never fabricates prices", async ({ page }) => {
  writeFileSync(modeFile!, "offline");
  for (const path of ["/services", "/services/hair-protein", "/groom", "/prices"]) {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("main").getByText(/تعذ[ّ]?ر (تحميل|عرض)/).first()).toBeVisible();
    await expect(page.locator("main").getByText("731 ج.م", { exact: true })).toHaveCount(0);
    await expect(page.locator("main").getByText("1,739 ج.م", { exact: true })).toHaveCount(0);
  }
});

test("GEO decision answers are visible in both languages without JavaScript", async ({ page }) => {
  for (const [path, heading, question, priceLink, branchPrefix] of [
    ["/services/hair-protein", "أسئلة عن بروتين الشعر للرجال", "سعر جلسة البروتين للرجال كام؟", "/prices", ""],
    ["/groom", "أسئلة عن باقات حلاقة وتجهيز العريس", "باقة العريس بكام وبتشمل إيه؟", "/prices#groom", ""],
    ["/en/services/hair-protein", "Men’s hair protein: questions before booking", "How much does men’s hair protein cost?", "/en/prices", "/en"],
    ["/en/groom", "Groom haircut and wedding preparation questions", "What is included in a groom package and how much does it cost?", "/en/prices#groom", "/en"],
  ]) {
    expect((await page.goto(path))?.status()).toBe(200);
    const answers = page.locator('section[aria-labelledby="service-answers"]');
    await expect(answers.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    await expect(answers.getByRole("heading", { name: question, exact: true })).toBeVisible();
    const protein = path.endsWith("/hair-protein");
    await expect(answers.locator("article")).toHaveCount(protein ? 6 : 5);
    if (protein) {
      const visible = await answers.locator("article").evaluateAll(nodes => nodes.map(node => ({
        name: node.querySelector("h3")?.textContent,
        text: node.querySelector("p")?.textContent,
      })));
      const graphs = await page.locator('script[type="application/ld+json"]').evaluateAll(nodes =>
        nodes.flatMap(node => JSON.parse(node.textContent || "{}")["@graph"] || []));
      const faq = graphs.filter(node => node["@type"] === "FAQPage");
      expect(faq).toHaveLength(1);
      expect(faq[0].mainEntity.map((item: {name: string; acceptedAnswer: {text: string}}) => ({
        name: item.name, text: item.acceptedAnswer.text,
      }))).toEqual(visible);
    }
    await expect(answers.locator('a[href="' + priceLink + '"]')).toBeVisible();
    for (const branch of ["/branches/gleem", "/branches/camp-caesar"]) {
      await expect(answers.locator('a[href="' + branchPrefix + branch + '"]')).toBeVisible();
    }
    await expect(answers.locator('a[href="https://wa.me/201012126899"]')).toBeVisible();
  }
});
