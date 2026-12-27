import { describe, it, expect } from "vitest";
import { localizedRoutes, languageAlternates, localeForPath } from "@/lib/localizedRoutes";
import { publicPageMetadata } from "@/lib/seo";
import { buildStructuredData } from "@/lib/structuredData";
import { existsSync } from "node:fs";
describe("localized public SEO", () => {
  it("registers only real routes with self canonical and reciprocal alternates", () => {
    for (const [ar,en] of Object.entries(localizedRoutes)) {
      expect(existsSync("src/app" + (ar === "/" ? "" : ar) + "/page.tsx")).toBe(true);
      expect(existsSync("src/app" + en + "/page.tsx")).toBe(true);
      expect(languageAlternates(ar)).toEqual({ "ar-EG": ar, en, "x-default": ar });
      expect(languageAlternates(en)).toEqual(languageAlternates(ar));
      expect(publicPageMetadata(en,"title","description").alternates?.canonical).toBe(en);
      expect(localeForPath(ar)).toBe("ar");
      expect(localeForPath(en)).toBe("en");
      const graph = buildStructuredData(en)["@graph"];
      expect(graph.find(node => node["@type"] === "WebPage")).toMatchObject({ inLanguage: "en", url: "https://cutsaloon.com" + en });
      expect(graph.filter(node => node["@type"] === "HairSalon")).toHaveLength(en.startsWith("/en/branches/") ? 1 : 2);
    }
    for (const path of ["/book","/booking","/club","/client","/offers/november-protein"]) expect(languageAlternates(path)).toBeUndefined();
  });
});

it('pairs artist directory and individual profile routes', () => {
  for (const suffix of ['', '/12']) {
    expect(localeForPath(`/artists${suffix}`)).toBe('ar');
    expect(localeForPath(`/en/artists${suffix}`)).toBe('en');
    expect(languageAlternates(`/en/artists${suffix}`)).toEqual({ 'ar-EG': `/artists${suffix}`, en: `/en/artists${suffix}`, 'x-default': `/artists${suffix}` });
  }
});
