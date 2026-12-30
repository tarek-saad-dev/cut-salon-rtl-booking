import { expect, test } from "@playwright/test";

const shots = "test-results/school/shots/";
const iphone = { width: 390, height: 844 };

test.beforeEach(async ({ page }) => {
  // The preview never needs the network; any club call answers "signed out".
  await page.route("**/api/club/**", route => route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ ok: false, code: "SESSION_REQUIRED" }) }));
  await page.setViewportSize(iphone);
});

// The small tile on the CUT CLUB home.
for (const [name, state] of [["01-home-tile-school", ""], ["02-home-tile-crew", "crew"], ["03-home-tile-doors", "join"], ["04-home-tile-invite", "crew-invite"]] as const) {
  test(`home tile ${name}`, async ({ page }) => {
    await page.goto(`/club/preview${state ? `?school=${state}` : ""}`);
    const tile = page.getByTestId("club-student-tile");
    await expect(tile).toBeVisible();
    await tile.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1400);
    await tile.screenshot({ path: shots + name + ".png" });
  });
}

// The pages themselves, whole.
for (const [name, area, state, id] of [
  ["10-school-page", "school", "", "club-school"],
  ["11-school-pending", "school", "pending", "club-school"],
  ["12-school-join", "school", "join", "club-school-join"],
  ["20-crew-page", "crew", "crew", "club-school"],
  ["21-crew-solo", "crew", "crew-solo", "club-school"],
  ["22-crew-join", "crew", "crew-join", "club-school-join"],
  ["23-crew-invite", "crew", "crew-invite", "club-school-join"],
  ["24-school-from-crew", "school", "crew", "club-student-elsewhere"],
] as const) {
  test(`page ${name}`, async ({ page }) => {
    await page.goto(`/club/preview?area=${area}${state ? `&school=${state}` : ""}`);
    await expect(page.getByTestId(id)).toBeVisible();
    await page.waitForTimeout(2200);
    // Fixed bars would show up in the middle of a full-page picture: lay them in the flow for the shot.
    await page.addStyleTag({ content: ".fixed{position:absolute!important}" });
    await page.screenshot({ path: shots + name + ".png", fullPage: true });
  });
}

for (const [name, area, state] of [["13-school-levelup", "school", ""], ["25-crew-levelup", "crew", "crew"]] as const) {
  test(`level up ${name}`, async ({ page }) => {
    await page.goto(`/club/preview?area=${area}${state ? `&school=${state}` : ""}&celebrate=1`);
    await expect(page.getByTestId("club-student-levelup")).toBeVisible();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: shots + name + ".png" });
  });
}
