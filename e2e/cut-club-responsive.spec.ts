import { expect, test, type Page } from "@playwright/test";

const viewports = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];
async function noOverflow(page: Page) {
  const delta = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(delta).toBeLessThanOrEqual(2);
}
for (const v of viewports) {
  test("CUT CLUB OTP login " + v.width + "x" + v.height, async ({ page }) => {
    await page.setViewportSize(v);
    await page.goto("/club", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /مكافآتك/ })).toBeVisible();
    await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
    await expect(page.getByRole("button", { name: "استمرار عبر واتساب" })).toBeVisible();
    await expect(page.locator("#cut-club-content")).toHaveCount(0);
    await expect(page.locator('[data-global-mobile-nav]')).toHaveCount(0);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await noOverflow(page);
  });
}
test("OTP UI permits six-digit paste, signup purpose and number editing", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/club/auth/start", async route => {
    const body = route.request().postDataJSON();
    expect(body.phone).toBe("01557994946");
    expect(body.purpose).toBe("CUT_CLUB_SIGNUP");
    await route.fulfill({ status: 200, contentType: "application/json",
      body: JSON.stringify({ ok: true, resendAfterSec: 60 }) });
  });
  await page.goto("/club");
  await page.getByRole("button", { name: "حساب جديد" }).click();
  await page.getByLabel("رقم الموبايل").fill("01557994946");
  await page.getByRole("button", { name: "استمرار عبر واتساب" }).click();
  const input = page.getByLabel("كود التحقق المكوّن من 6 أرقام");
  await expect(input).toBeAttached();
  await input.fill("123456");
  await expect(input).toHaveValue("123456");
  await expect(page.getByRole("button", { name: "تأكيد ودخول" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "إرسال كود جديد" })).toBeDisabled();
  await page.getByRole("button", { name: /تعديل رقم الموبايل/ }).click();
  await expect(page.getByLabel("رقم الموبايل")).toHaveValue("01557994946");
  await noOverflow(page);
});
test("untrusted clientId and old bookmark never expose a wallet", async ({ page }) => {
  await page.goto("/club?clientId=12345&phone=01000000000", { waitUntil: "domcontentloaded" });
  await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
  expect(await page.content()).not.toContain("CUT-12345");
  await page.goto("/client/loyalty?clientId=123456", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(/\/cut-club$/);
  await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
});
test("private club deep links require login and noindex", async ({ page }) => {
  for (const area of ["wallet", "rewards", "memberships", "challenges", "referrals", "profile"]) {
    await page.goto("/club/" + area, { waitUntil: "domcontentloaded" });
    await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  }
  await page.goto("/club/invalid-area");
  await expect(page.getByText(/404|not found/i)).toBeVisible();
});

/** Runs only against the isolated fixture server; real BFF and server-rendered gateway, synthetic upstream. */
const fixtureBase = "http://127.0.0.1:3113";
async function blockFixtureOutbound(page: Page) {
  await page.context().route("**/*", route => new URL(route.request().url()).origin === fixtureBase ? route.continue() : route.abort());
}
async function fixtureMember(page: Page, tokenChar: string) {
  const value = tokenChar.repeat(43);
  await page.context().addCookies([{
    name: "__Host-cutclub_session", value,
    url: "https://127.0.0.1:3113/", secure: true, httpOnly: true, sameSite: "Strict",
  }]);
  expect(await page.context().cookies(fixtureBase)).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: "__Host-cutclub_session", value, domain: "127.0.0.1", path: "/", secure: true, httpOnly: true, sameSite: "Strict" }),
  ]));
}
async function gotoFixtureMember(page: Page, tokenChar: string) {
  const response = await page.goto("/club/referrals");
  expect((await response!.request().allHeaders()).cookie).toContain(`__Host-cutclub_session=${tokenChar.repeat(43)}`);
}
for (const [index, viewport] of [{width:360,height:640},{width:390,height:844},{width:1440,height:900}].entries()) {
  test("@referral-fixture explicit activation, counts, sharing and layout " + viewport.width, async ({page, context}) => {
    test.skip(!process.env.CUT_CLUB_BROWSER_TEST, "requires dedicated local fixture server");
    await page.setViewportSize(viewport);
    await blockFixtureOutbound(page);
    await context.grantPermissions(["clipboard-read","clipboard-write"], {origin:fixtureBase});
    await fixtureMember(page, ["A","B","C"][index]);
    const requests: string[] = [];
    page.on("request", req => { if (new URL(req.url()).pathname === "/api/club/referrals") requests.push(req.method()); });
    await gotoFixtureMember(page, ["A","B","C"][index]);
    const panel = page.getByRole("region",{name:"دعواتك وإحالاتك"});
    await expect(panel.getByText("كود الإحالة غير مفعّل.")).toBeVisible();
    expect(requests).toEqual(["GET"]);
    await noOverflow(page);
    const activation = panel.getByRole("button",{name:"تفعيل كود الإحالة"});
    await activation.click();
    const code = "CUT-" + "AB".repeat(12);
    await expect(panel.getByText(code,{exact:true})).toBeVisible();
    expect(requests).toEqual(["GET","POST"]);
    await expect(panel.getByRole("button",{name:"تفعيل كود الإحالة"})).toHaveCount(0);
    for (const [label,value] of [["الإحالات الناجحة","3"],["قسائم الإحالة المتاحة","2"],["قسائم الإحالة المستخدمة","1"]]) {
      await expect(panel.locator("dl > div").filter({hasText:label}).locator("dd")).toHaveText(value);
    }
    await panel.getByRole("button",{name:"نسخ الكود"}).click();
    await expect(panel.getByRole("button",{name:"تم النسخ"})).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code);
    const href = await panel.getByRole("link",{name:"مشاركة واتساب"}).getAttribute("href");
    const share = new URL(href!);
    expect(share.origin).toBe("https://wa.me");
    expect(share.searchParams.get("text")).toContain(code);
    await noOverflow(page);
  });
}
test("@referral-fixture disabled program and guest never show financial promises or send mutations", async ({page}) => {
  test.skip(!process.env.CUT_CLUB_BROWSER_TEST, "requires dedicated local fixture server");
  await page.setViewportSize({width:390,height:844});
  await blockFixtureOutbound(page);
  const mutations: string[] = [];
  page.on("request",req=>{if(new URL(req.url()).pathname==="/api/club/referrals" && req.method()!=="GET") mutations.push(req.method());});
  await page.goto("/club/referrals");
  await expect(page.getByLabel("رقم الموبايل")).toBeVisible();
  await expect(page.getByText(/خصم 50%/)).toHaveCount(0);
  await fixtureMember(page,"D");
  await gotoFixtureMember(page, "D");
  const panel = page.getByRole("region",{name:"دعواتك وإحالاتك"});
  await expect(panel.getByRole("alert")).toBeVisible();
  await expect(panel.getByText(/خصم 50%/)).toHaveCount(0);
  await expect(panel.getByRole("button",{name:"تفعيل كود الإحالة"})).toHaveCount(0);
  await expect(panel.getByRole("link",{name:"مشاركة واتساب"})).toHaveCount(0);
  expect(mutations).toEqual([]);
  await noOverflow(page);
});
