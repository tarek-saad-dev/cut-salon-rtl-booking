import { test, expect } from "@playwright/test";

const branches = [
  ["/branches/gleem", "عرض الخريطة", "31.2399378,29.9560969"],
  ["/branches/camp-caesar", "عرض الخريطة", "31.213203,29.9188414"],
  ["/en/branches/gleem", "Show map", "31.2399378,29.9560969"],
  ["/en/branches/camp-caesar", "Show map", "31.213203,29.9188414"],
] as const;

for (const [path, button, coordinates] of branches) {
  test(`branch map requests only after explicit click: ${path}`, async ({ page }) => {
    const mapRequests: string[] = [];
    await page.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin === "http://127.0.0.1:3112") return route.continue();
      // Existing Google Fonts requests are unrelated to Maps. Block all external
      // network access, but record only Maps navigation/embed requests here.
      const isMap = url.hostname === "maps.google.com" ||
        ((url.hostname === "www.google.com" || url.hostname === "google.com") &&
          url.pathname.startsWith("/maps"));
      if (isMap) {
        mapRequests.push(url.href);
        return route.fulfill({ status: 200, contentType: "text/html", body: "<html><body>Map fixture</body></html>" });
      }
      return route.abort();
    });
    await page.goto(path, { waitUntil: "load" });
    const reveal = page.getByRole("button", { name: button, exact: true });
    await expect(reveal).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    expect(mapRequests).toEqual([]);
    await reveal.click();
    const frame = page.locator("iframe");
    await expect(frame).toHaveCount(1);
    await expect(frame).toHaveAttribute("title", /.+/);
    await frame.scrollIntoViewIfNeeded();
    await expect.poll(() => mapRequests.length).toBe(1);
    const requested = new URL(mapRequests[0]);
    expect(requested.hostname).toBe("maps.google.com");
    expect(requested.searchParams.get("q")).toBe(coordinates);
    expect(requested.searchParams.get("output")).toBe("embed");
  });
}
