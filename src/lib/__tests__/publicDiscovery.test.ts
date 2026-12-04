import { describe, expect, it } from "vitest";
import { buildPublicDiscoveryText } from "@/lib/publicDiscovery";
import { buildStructuredData } from "@/lib/structuredData";
import sitemap from "@/app/sitemap";
import { readFileSync } from "node:fs";
describe("public discovery and entity integrity", () => {
  it("links only public canonical URLs or the sitemap", () => {
    const directory = buildPublicDiscoveryText();
    const urls = [...directory.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(match => match[1]);
    const allowed = new Set([...sitemap().map(item => item.url), "https://cutsaloon.com/sitemap.xml"]);
    expect(urls.length).toBeGreaterThan(10);
    expect(urls.every(url => allowed.has(url))).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
    expect(directory).not.toMatch(/\/client|\/booking\b|\/club\/|\/offers\/|aggregateRating/);
  });
  it("uses the same service identity in both languages without invented offers or reviews", () => {
    for (const [ar,en,id] of [
      ["/services/hair-protein","/en/services/hair-protein","hair-protein-service"],
      ["/groom","/en/groom","groom-service"],
    ] as const) {
      for (const path of [ar,en]) {
        const graph = buildStructuredData(path)["@graph"];
        const entity = "https://cutsaloon.com/#" + id;
        expect(graph.find(node => node["@type"] === "Service")).toMatchObject({ "@id": entity, provider: { "@id": "https://cutsaloon.com/#organization" } });
        expect(graph.find(node => node["@type"] === "WebPage")).toMatchObject({ mainEntity: { "@id": entity } });
        expect(JSON.stringify(graph)).not.toMatch(/aggregateRating|openingHoursSpecification|streetAddress|"offers"|"price"/);
      }
    }
    expect(buildStructuredData("/")["@graph"].some(node => node["@type"] === "Service")).toBe(false);
  });
  it("explicitly allows search crawlers while leaving existing training preference unchanged", () => {
    const robots = readFileSync("public/robots.txt","utf8");
    expect(robots).toContain("User-agent: OAI-SearchBot\nAllow: /");
    expect(robots).not.toContain("User-agent: GPTBot");
  });
});
