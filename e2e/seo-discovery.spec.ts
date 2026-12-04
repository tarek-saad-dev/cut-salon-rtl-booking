import { test, expect } from "@playwright/test";
test("public discovery directory is text and references only the sitemap allowlist", async ({request}) => {
  const response = await request.get("/llms.txt");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/plain");
  const sitemap = await request.get("/sitemap.xml");
  const urls = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
  const directory = await response.text();
  for (const match of directory.matchAll(/\]\((https:\/\/[^)]+)\)/g)) {
    expect([...urls, "https://cutsaloon.com/sitemap.xml"]).toContain(match[1]);
  }
  expect(directory).toContain("/en/services/hair-protein");
  expect(directory).not.toContain("/offers/");
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("User-agent: OAI-SearchBot\nAllow: /");
});
