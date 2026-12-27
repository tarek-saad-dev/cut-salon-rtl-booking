import { expect, test, type Page } from "@playwright/test";

async function expectFits(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const viewport = await page.evaluate(() => ({
    height: window.innerHeight,
    width: window.innerWidth,
    pageHeight: document.documentElement.scrollHeight,
    pageWidth: document.documentElement.scrollWidth,
  }));
  expect(viewport.pageHeight).toBeLessThanOrEqual(viewport.height + 1);
  expect(viewport.pageWidth).toBeLessThanOrEqual(viewport.width + 1);
}

for (const viewport of [{ width: 320, height: 568 }, { width: 375, height: 600 }, { width: 390, height: 650 }]) {
  test(`anonymous club login and OTP fit ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    let start = 0;
    let verify = 0;
    await page.route("**/api/club/auth/start", async route => {
      start++;
      await route.fulfill({ json: { ok: true, resendAfterSec: 60 } });
    });
    await page.route("**/api/club/auth/verify", async route => {
      verify++;
      await route.fulfill({ status: 400, json: { ok: false, code: "INVALID_OTP" } });
    });
    await page.goto("/club");
    await expect(page.getByRole("heading", { name: "أهلاً بيك في CUT CLUB" })).toBeVisible();
    await expect(page.getByTestId("cut-club-story-ring")).toBeInViewport();
    await expect(page.getByRole("button", { name: "استمرار عبر واتساب" })).toBeInViewport({ ratio: 1 });
    await expectFits(page);
    await page.getByRole("button", { name: "حساب جديد" }).click();
    await expect(page.getByRole("button", { name: "حساب جديد" })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "تسجيل الدخول" }).click();
    await page.locator("#cutclub-phone").fill("01000000000");
    await page.getByRole("button", { name: "استمرار عبر واتساب" }).click();
    await expect(page.getByRole("heading", { name: "تحقق من واتساب" })).toBeVisible();
    await expect(page.getByRole("button", { name: "تأكيد ودخول" })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "تعديل رقم الموبايل" })).toBeInViewport({ ratio: 1 });
    await expectFits(page);
    expect(start).toBe(1);
    await page.locator("#cutclub-otp").fill("000000");
    await page.getByRole("button", { name: "تأكيد ودخول" }).click();
    await expect(page.getByTestId("cut-club-auth-error")).toContainText("الكود غير صحيح");
    expect(verify).toBe(1);
    await page.getByRole("button", { name: "تعديل رقم الموبايل" }).click();
    await expect(page.locator("#cutclub-phone")).toBeVisible();
  });
}

test("tiny keyboard-like viewport keeps controls reachable rather than clipping", async ({ page }) => {
  await page.setViewportSize({width: 320, height: 360});
  await page.goto("/club");
  const submit = page.getByRole("button", {name: "استمرار عبر واتساب"});
  await submit.scrollIntoViewIfNeeded();
  await expect(submit).toBeInViewport({ratio: 1});
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("fills one copied WhatsApp code on explicit user paste without submitting it", async ({page, context}) => {
  await page.setViewportSize({width: 390, height: 650});
  let verified = 0;
  await page.route("**/api/club/auth/start", route => route.fulfill({json:{ok:true,resendAfterSec:60}}));
  await page.route("**/api/club/auth/verify", route => {
    verified++;
    return route.fulfill({status:400,json:{ok:false,code:"INVALID_OTP"}});
  });
  await page.goto("/club");
  await page.locator("#cutclub-phone").fill("01000000000");
  await page.getByRole("button",{name:"استمرار عبر واتساب"}).click();
  const otp = page.locator("#cutclub-otp");
  await expect(otp).toHaveAttribute("autocomplete", "one-time-code");
  await expect(otp).toHaveAttribute("inputmode", "numeric");
  const paste = page.getByRole("button",{name:"لصق الكود"});
  await expect(paste).toBeInViewport({ratio:1});
  await context.grantPermissions(["clipboard-read","clipboard-write"]);
  await page.evaluate(() => navigator.clipboard.writeText("رمز التحقق الخاص بك في حسابك: *١٢٣٤٥٦*\nصالح لمدة 5 دقائق."));
  await paste.click();
  await expect(otp).toHaveValue("123456");
  expect(verified).toBe(0);
  await page.evaluate(() => navigator.clipboard.writeText("123456 and 654321"));
  await paste.click();
  await expect(page.getByTestId("cut-club-auth-error")).toContainText("انسخ كود التحقق");
  await expect(otp).toHaveValue("123456");
  expect(verified).toBe(0);
  await otp.fill("654321");
  await page.getByRole("button",{name:"تأكيد ودخول"}).click();
  await expect(page.getByTestId("cut-club-auth-error")).toContainText("الكود غير صحيح");
  expect(verified).toBe(1);
});


// The design itself must fill the available viewport, not merely fit inside it.
for (const viewport of [{width: 375, height: 667}, {width: 390, height: 844}, {width: 430, height: 932}]) {
  test(`CUT CLUB fills mobile viewport ${viewport.width}x${viewport.height}`, async ({page}) => {
    await page.setViewportSize(viewport);
    await page.route("**/api/club/auth/start", route => route.fulfill({json:{ok:true,resendAfterSec:60}}));
    await page.goto("/club");
    await expect(page.locator("#cutclub-phone")).toBeVisible();
    const card = page.locator("section").filter({has: page.locator("#cutclub-phone, #cutclub-otp")}).locator("..");
    const assertFullHeight = async () => {
      await page.evaluate(() => document.fonts.ready);
      const bounds = await card.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.y).toBeLessThanOrEqual(12);
      expect(bounds!.height).toBeGreaterThanOrEqual(viewport.height - 24);
      expect(bounds!.y + bounds!.height).toBeGreaterThanOrEqual(viewport.height - 12);
      const privacy = page.getByText("بياناتك لا تظهر إلا بعد التحقق. لا تشارك الكود.",{exact:true});
      await expect(privacy).toBeInViewport({ratio:1});
      const footer = await privacy.boundingBox();
      expect(footer!.y + footer!.height).toBeGreaterThanOrEqual(viewport.height - 36);
      await expectFits(page);
    };
    await assertFullHeight();
    await expect(page.getByRole("button",{name:"استمرار عبر واتساب"})).toBeInViewport({ratio:1});
    await page.locator("#cutclub-phone").fill("01000000000");
    await page.getByRole("button",{name:"استمرار عبر واتساب"}).click();
    await expect(page.locator("#cutclub-otp")).toBeVisible();
    await assertFullHeight();
    await expect(page.getByRole("button",{name:"تأكيد ودخول"})).toBeInViewport({ratio:1});
  });
}
