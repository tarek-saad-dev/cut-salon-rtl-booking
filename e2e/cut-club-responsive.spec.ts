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


test("private tab title follows the selected language after streamed metadata and leaves other routes alone", async ({page})=>{
  await page.goto("/club");
  await expect(page.getByRole("heading",{name:/مكافآتك/})).toBeVisible();
  await expect(page).toHaveTitle("محفظتي | CUT CLUB | CUT Salon");
  await page.goto("/en");
  await page.goto("/club");
  await expect(page.getByRole("heading",{name:/Your rewards in your wallet/})).toBeVisible();
  await expect(page).toHaveTitle("My wallet | CUT CLUB | CUT Salon");
  // A late server metadata replacement must not stick.
  await page.evaluate(()=>{document.title="محفظتي | CUT CLUB | CUT Salon";});
  await expect(page).toHaveTitle("My wallet | CUT CLUB | CUT Salon");
  await page.goto("/");
  await expect(page).not.toHaveTitle(/My wallet|محفظتي/);
  await page.goto("/club");
  await expect(page).toHaveTitle("محفظتي | CUT CLUB | CUT Salon");
  await expect(page.getByRole("button",{name:"استمرار عبر واتساب"})).toBeDisabled();
});

for (const scenario of [
  { kind: "school", labels: ["Your school", "Add it", "Student ID", "Stadium", "Levels", "Bill", "Gem", "Let’s go"],
    business: ["last 60 days", "Schools: up to 40%", "5 students", "75 EGP", "50 EGP", "every active student"] },
  { kind: "crew", labels: ["Crew", "Link", "Student ID", "1%", "Let’s go"],
    business: ["Up to 20 members", "Discounts start at two members", "Full crew = 20% for all", "50 EGP", "A gem at each milestone"] },
]) {
  test("English student story " + scenario.kind + " renders every slide without external traffic", async ({page}) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.emulateMedia({reducedMotion: "reduce"});
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/cut-club-" + scenario.kind + "-story-en.html?embed=1");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.locator(".story")).toHaveCount(scenario.labels.length);
    const content = await page.locator("#app").textContent();
    expect(content).not.toMatch(/\p{Script=Arabic}/u);
    for (const fact of scenario.business) expect(content).toContain(fact);
    for (const [index,label] of scenario.labels.entries()) {
      const slide = page.locator(".story.on");
      await expect(slide).toHaveAttribute("aria-label", label);
      await expect(slide.locator(".cap h2")).toBeVisible();
      await expect(slide.locator(".art svg")).toBeVisible();
      const geometry = await slide.evaluate(el=>{
        const cap=el.querySelector(".cap")!.getBoundingClientRect();
        const art=el.querySelector(".art")!.getBoundingClientRect();
        const footer=el.querySelector(".foot")!.getBoundingClientRect();
        return {capBottom:cap.bottom,artTop:art.top,artHeight:art.height,footBottom:footer.bottom,viewport:window.innerHeight};
      });
      expect(geometry.capBottom).toBeLessThanOrEqual(geometry.artTop+1);
      expect(geometry.artHeight).toBeGreaterThan(30);
      expect(geometry.footBottom).toBeLessThanOrEqual(geometry.viewport+1);
      await noOverflow(page);
      if(index+1 < scenario.labels.length) await page.keyboard.press("ArrowRight");
    }
    // LTR controls: keyboard, side taps and swipes all move in reading order.
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator(".story.on")).toHaveAttribute("aria-label", scenario.labels.at(-2)!);
    await page.mouse.click(300,280);
    await expect(page.locator(".story.on")).toHaveAttribute("aria-label", scenario.labels.at(-1)!);
    await page.mouse.click(20,280);
    await expect(page.locator(".story.on")).toHaveAttribute("aria-label", scenario.labels.at(-2)!);
    await page.mouse.move(270,280);await page.mouse.down();await page.mouse.move(60,280);await page.mouse.up();
    await expect(page.locator(".story.on")).toHaveAttribute("aria-label", scenario.labels.at(-1)!);
    await page.mouse.move(60,280);await page.mouse.down();await page.mouse.move(270,280);await page.mouse.up();
    await expect(page.locator(".story.on")).toHaveAttribute("aria-label", scenario.labels.at(-2)!);
    await expect(page.locator("#close")).toHaveAttribute("aria-label", "Close");
    expect(errors).toEqual([]);
  });
}
