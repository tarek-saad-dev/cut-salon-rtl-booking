import { test, expect } from "@playwright/test";

test("branch maps make no third-party request until requested", async ({ page }) => {
  const external: string[] = [];
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:3112") {
      external.push(url.href);
      return route.abort();
    }
    return route.continue();
  });
  for (const [path, button, coordinates] of [
    ["/branches/gleem", "عرض الخريطة", "31.2399378,29.9560969"],
    ["/en/branches/camp-caesar", "Show map", "31.213203,29.9188414"],
  ]) {
    external.length = 0;
    await page.goto(path);
    await expect(page.locator("iframe")).toHaveCount(0);
    expect(external.filter(url => url.includes("google"))).toEqual([]);
    await page.getByRole("button", { name: button }).click();
    await expect(page.locator("iframe")).toHaveAttribute("src", new RegExp(coordinates));
  }
});
