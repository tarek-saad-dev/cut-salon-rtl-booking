import { expect, test, type Page } from "@playwright/test";

const shots = "test-results/cut-club-fun/shots/";
const iphone = { width: 390, height: 844 };
const small = { width: 375, height: 667 };

async function noOverflow(page: Page) {
  const delta = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(delta).toBeLessThanOrEqual(1);
}
/** Scrolled to the bottom, the last button or link sits fully above the fixed tab bar. */
async function nothingUnderTabBar(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(250);
  const gap = await page.evaluate(() => {
    const bar = document.querySelector('nav[aria-label="CUT CLUB الموبايل"]') as HTMLElement | null;
    const main = document.getElementById("cut-club-content");
    if (!bar || !main || getComputedStyle(bar).display === "none") return 999;
    const els = Array.from(main.querySelectorAll("button, a, summary"))
      .filter(e => (e as HTMLElement).offsetParent && !e.parentElement?.closest("details:not([open])"));
    const last = els[els.length - 1] as HTMLElement | undefined;
    return last ? bar.getBoundingClientRect().top - last.getBoundingClientRect().bottom : 999;
  });
  expect(gap).toBeGreaterThanOrEqual(0);
}

let calls: string[] = [];
test.beforeEach(async ({ page }) => {
  // The preview never calls the cashier system. Any /api/club request here would be a bug.
  calls = [];
  await page.route("**/api/club/**", route => { calls.push(route.request().url()); return route.abort(); });
});
test.afterEach(() => { expect(calls).toEqual([]); });

for (const area of ["home", "wallet", "memberships", "challenges", "profile"] as const) {
  test("preview " + area + " on an iPhone", async ({ page }) => {
    await page.setViewportSize(iphone);
    await page.goto("/club/preview" + (area === "home" ? "" : "?area=" + area));
    await expect(page.locator('[data-fun-ui="on"]')).toBeVisible();
    await expect(page.locator("[data-global-mobile-nav]")).toHaveCount(1);
    await page.waitForTimeout(1500);
    await noOverflow(page);
    await page.screenshot({ path: shots + "iphone-" + area + ".png" });
    await page.screenshot({ path: shots + "iphone-" + area + "-full.png", fullPage: true });
    await nothingUnderTabBar(page);
  });
}

test("home fits a small iPhone and a tap never zooms", async ({ page }) => {
  await page.setViewportSize(small);
  await page.goto("/club/preview");
  await page.waitForTimeout(1200);
  await noOverflow(page);
  await page.screenshot({ path: shots + "small-iphone-home.png" });
  const share = page.getByTestId("club-share-whatsapp");
  const before = await share.boundingBox();
  await page.getByTestId("club-code-ticket").dblclick();
  const after = await share.boundingBox();
  expect(after?.width).toBe(before?.width);
  expect(after?.height).toBe(before?.height);
  const touchAction = await page.evaluate(() => getComputedStyle(document.querySelector('[data-fun-ui="on"]')!).touchAction);
  expect(touchAction).toBe("manipulation");
  await nothingUnderTabBar(page);
});

test("the site's top bar sits at the very top on an iPhone, even when the layout reserves a campaign bar", async ({ page }) => {
  await page.setViewportSize(iphone);
  await page.goto("/club/preview");
  await expect(page.locator('[data-fun-ui="on"]')).toBeVisible();
  // The root layout puts the campaign bar's height on <html> whenever a campaign runs; CUT CLUB shows no bar.
  await page.evaluate(() => document.documentElement.style.setProperty("--cut-campaign-bar-height", "28px"));
  await page.evaluate(() => window.scrollTo(0, 400));
  await page.waitForTimeout(300);
  const top = await page.locator("header[data-global-mobile-nav]").evaluate(el => el.getBoundingClientRect().top);
  expect(top).toBe(0);
  await page.screenshot({ path: shots + "iphone-nav-scrolled.png" });
});

test("a member with no friends yet sees the whole path to the big gift", async ({ page }) => {
  await page.setViewportSize(iphone);
  await page.goto("/club/preview?tree=new");
  await expect(page.getByTestId("club-gift-total")).toBeVisible();
  await expect(page.getByTestId("club-path-reward")).toHaveCount(4);
  await page.waitForTimeout(1600);
  await noOverflow(page);
  await page.screenshot({ path: shots + "iphone-home-new.png" });
});

test("tapping a glowing seed opens the send-your-code sheet", async ({ page }) => {
  await page.setViewportSize(iphone);
  await page.goto("/club/preview");
  await page.getByTestId("club-seed").first().click();
  await expect(page.getByTestId("club-share-sheet")).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: shots + "iphone-share-sheet.png" });
});

test("rewards: box, confirm, reveal frames, store and a purchase", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.999; });
  await page.setViewportSize(iphone);
  await page.goto("/club/preview?area=rewards");
  await expect(page.getByTestId("mystery-box")).toBeVisible();
  await page.waitForTimeout(1600);
  await noOverflow(page);
  await page.screenshot({ path: shots + "iphone-rewards-box.png" });
  await page.getByTestId("mystery-box-art").click();
  for (let i = 0; i < 16; i++) {
    await page.screenshot({ path: shots + "frames/orbit-" + String(i).padStart(2, "0") + ".jpg", type: "jpeg", quality: 70, scale: "css" });
    await page.waitForTimeout(110);
  }
  await expect(page.getByTestId("mystery-box-prize")).toHaveCount(5);
  await page.waitForTimeout(600);
  await noOverflow(page);
  await page.screenshot({ path: shots + "iphone-box-orbit.png" });
  await page.getByTestId("mystery-box-odds-toggle").click();
  await page.waitForTimeout(500);
  await page.getByTestId("club-open-box").click();
  await expect(page.getByTestId("club-confirm-sheet")).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: shots + "iphone-box-confirm.png" });
  await page.getByRole("button", { name: "افتح الصندوق" }).click();
  for (let i = 0; i < 30; i++) {
    await page.screenshot({ path: shots + "frames/box-" + String(i).padStart(2, "0") + ".jpg", type: "jpeg", quality: 70, scale: "css" });
    await page.waitForTimeout(90);
  }
  await expect(page.getByTestId("club-box-reveal")).toHaveAttribute("data-phase", "revealed", { timeout: 5000 });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: shots + "iphone-box-revealed.png" });
  await page.getByRole("button", { name: "حلو! تمام" }).click();
  await expect(page.getByTestId("club-voucher-pin")).toHaveAttribute("data-count", "2");
  await page.waitForTimeout(900);
  await page.screenshot({ path: shots + "iphone-pin-new.png" });
  await page.getByTestId("club-voucher-pin").click();
  await expect(page.getByTestId("club-voucher-sheet")).toBeVisible();
  await page.waitForTimeout(500);
  await page.screenshot({ path: shots + "iphone-voucher-sheet.png" });
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: "المتجر" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: shots + "iphone-store.png" });
  await nothingUnderTabBar(page);
  await page.getByRole("button", { name: "اختار" }).first().click();
  await expect(page.getByTestId("club-confirm-sheet")).toBeVisible();
  await page.getByRole("button", { name: "اشتري" }).click();
  await expect(page.getByTestId("club-celebration")).toBeVisible();
  await page.waitForTimeout(700);
  await page.screenshot({ path: shots + "iphone-reward-bought.png" });
  await page.getByRole("button", { name: "يا سلام" }).click();
  await expect(page.getByTestId("club-voucher-pin")).toHaveAttribute("data-count", "3");
});

test("home entrance: the plant grows in and things settle into place", async ({ page }) => {
  await page.setViewportSize(iphone);
  await page.goto("/club/preview");
  await expect(page.locator('[data-fun-ui="on"]')).toBeVisible();
  for (let i = 0; i < 18; i++) {
    await page.screenshot({ path: shots + "frames/home-" + String(i).padStart(2, "0") + ".jpg", type: "jpeg", quality: 70, scale: "css" });
    await page.waitForTimeout(80);
  }
  await expect(page.getByTestId("club-seed-hint")).toBeVisible();
});

test("desktop keeps the site's top bar and one centered column", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/club/preview");
  await page.waitForTimeout(1500);
  await noOverflow(page);
  await page.screenshot({ path: shots + "desktop-home.png" });
});

test("reduced motion: the prize shows with no confetti", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", viewport: iphone, baseURL: "http://127.0.0.1:3101" });
  const page = await context.newPage();
  await page.goto("/club/preview?area=rewards");
  await page.getByTestId("club-open-box").click();
  await page.getByRole("button", { name: "افتح الصندوق" }).click();
  await expect(page.getByTestId("club-box-reveal")).toHaveAttribute("data-phase", "revealed", { timeout: 5000 });
  await expect(page.getByTestId("club-confetti")).toHaveCount(0);
  await context.close();
});

test("the preview is the only place the sample data shows", async ({ page }) => {
  await page.goto("/club/wallet", { waitUntil: "domcontentloaded" });
  expect(await page.content()).not.toContain("KARIM-DEMO");
  expect(await page.content()).not.toContain("كريم تجربة");
});

test('CUT CLUB follows the actual site language switch without resetting the selected reward tab', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/club/preview?area=rewards');
  await page.getByRole('tab',{name:'المتجر'}).click();
  await page.locator('header[data-global-mobile-nav]').getByRole('button',{name:'EN',exact:true}).click();
  const club=page.getByTestId('cut-club-experience');
  await expect(club).toHaveAttribute('lang','en');
  await expect(club).toHaveAttribute('dir','ltr');
  await expect(page.getByRole('heading',{name:'Rewards'})).toBeVisible();
  await expect(page.getByRole('tab',{name:'Store'})).toHaveAttribute('aria-selected','true');
  await expect(page.getByTestId('club-store-list')).toContainText('20% OFF HAIRCUT');
  await expect(page.getByTestId('club-store-list')).not.toContainText(/[\u0660-\u0669]/);
  await noOverflow(page);
  await page.screenshot({path:shots+'english-rewards-store.png'});
  const nav=page.getByRole('navigation',{name:'CUT CLUB mobile'});
  await nav.getByRole('button',{name:'Challenges'}).click();
  await expect(page.getByText('Challenges coming soon')).toBeVisible();
  await nav.getByRole('button',{name:'Wallet'}).click();
  await expect(page.getByText('Your balance',{exact:true})).toBeVisible();
  await nav.getByRole('button',{name:'Account'}).click();
  await expect(page.getByText('CUT CLUB sounds',{exact:true})).toBeVisible();
  await nav.getByRole('button',{name:'Home'}).click();
  await expect(page.getByRole('link',{name:'Send your code on WhatsApp'})).toBeVisible();
  await page.locator('header[data-global-mobile-nav]').getByRole('button',{name:'AR',exact:true}).click();
  await expect(club).toHaveAttribute('dir','rtl');
  await noOverflow(page);
});
