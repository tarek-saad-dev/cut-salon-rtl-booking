import { expect, test } from "@playwright/test";

const shots = "test-results/school/shots/";
const iphone = { width: 390, height: 844 };

test.beforeEach(async ({ page }) => {
  // The preview never needs the network; any club call answers "signed out".
  await page.route("**/api/club/**", route => route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ ok: false, code: "SESSION_REQUIRED" }) }));
  await page.setViewportSize(iphone);
});

test("school card on the CUT CLUB home", async ({ page }) => {
  await page.goto("/club/preview");
  const card = page.getByTestId("club-school");
  await expect(card).toBeVisible();
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await card.screenshot({ path: shots + "01-card.png" });
});

for (const [name, state, id] of [["01b-join", "join", "club-school-join"], ["01d-school-join", "school-join", "club-school-join"], ["01c-pending", "pending", "club-school"]] as const) {
  test(`school card ${state}`, async ({ page }) => {
    await page.goto(`/club/preview?school=${state}`);
    const card = page.getByTestId(id);
    await expect(card).toBeVisible();
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await card.screenshot({ path: shots + name + ".png" });
  });
}

test("school stories", async ({ page }) => {
  await page.goto("/cut-club-school-story.html");
  const stories = page.locator(".story");
  await expect(stories).toHaveCount(8);
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(i === 5 ? 6000 : 3400);
    await page.screenshot({ path: `${shots}${String(i + 2).padStart(2, "0")}-story-${i + 1}.png` });
    await page.keyboard.press("ArrowLeft");
  }
});

for (const [name, state, id] of [["20-crew", "crew", "club-school"], ["20b-crew-solo", "crew-solo", "club-school"], ["21-crew-join", "crew-join", "club-school-join"], ["22-crew-invite", "crew-invite", "club-school-join"]] as const) {
  test(`crew card ${state}`, async ({ page }) => {
    await page.goto(`/club/preview?school=${state}`);
    const card = page.getByTestId(id);
    await expect(card).toBeVisible();
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1600);
    await card.screenshot({ path: shots + name + ".png" });
  });
}

test("crew stories", async ({ page }) => {
  await page.goto("/cut-club-crew-story.html");
  const stories = page.locator(".story");
  await expect(stories).toHaveCount(5);
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(i === 3 ? 6500 : 3600);
    await page.screenshot({ path: `${shots}${String(i + 30)}-crew-story-${i + 1}.png` });
    await page.keyboard.press("ArrowLeft");
  }
});
