import { serviceAnswersCopy } from "@/lib/serviceAnswersCopy";
import { describe, expect, it } from "vitest";
import { buildStructuredData, serializeStructuredData } from "@/lib/structuredData";
import { branches } from "@/lib/branches";
import { readFileSync } from "node:fs";

describe("public JSON-LD", () => {
  it("keeps branch identities unique and consistent across public pages", () => {
    for (const path of ["/", "/prices", "/book", branches.gleem.path, branches.campCaesar.path] as const) {
      const graph = buildStructuredData(path)["@graph"];
      expect(new Set(graph.map(node => node["@id"])).size).toBe(graph.length);
      expect(graph.filter(node => node["@type"] === "HairSalon").map(node => node["@id"])).toEqual([
        "https://cutsaloon.com/#gleem", "https://cutsaloon.com/#camp-caesar",
      ]);
      expect(graph.find(node => node["@type"] === "WebPage")).toMatchObject({ url: "https://cutsaloon.com" + path });
      expect(JSON.stringify(graph)).not.toMatch(/aggregateRating|priceRange/);
      for (const branch of Object.values(branches)) {
        const node = graph.find(node => node["@id"] === "https://cutsaloon.com" + branch.entityId);
        if (!branch.mapCoordinatesVerified) expect(node).not.toHaveProperty("geo");
        else expect(node).toMatchObject({geo: {latitude: branch.latitude, longitude: branch.longitude}});
        expect(graph.find(node => node["@id"] === "https://cutsaloon.com" + branch.entityId)).toMatchObject({ telephone: branch.telephone, hasMap: branch.map, address: { streetAddress: branch.street }, openingHoursSpecification: branch.hours.map(h => ({ dayOfWeek: h.days, opens: h.opens, closes: h.closes })) });
      }
    }
    expect(buildStructuredData(branches.gleem.path)["@graph"].at(-1)).toMatchObject({ about: { "@id": "https://cutsaloon.com/#gleem" } });
  });
  it("escapes script delimiters without changing decoded content", () => {
    const value = { name: "</script><script>" };
    const serialized = serializeStructuredData(value);
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized)).toEqual(value);
  });
  it("uses one responsive hero picture and available WebP assets", () => {
    const hero = readFileSync("src/components/HeroSection.tsx", "utf8");
    expect(hero).toContain("<HeroPicture />");
    expect(hero).not.toContain("hero_vertical.png");
    const picture = readFileSync("src/components/HeroPicture.tsx", "utf8");
    expect(picture.match(/<img\b/g)).toHaveLength(1);
    for (const file of ["hero-1280.webp", "hero-1672.webp", "hero_vertical-480.webp", "hero_vertical-941.webp"]) {
      expect(picture).toContain("/" + file);
      const bytes = readFileSync("public/" + file);
      expect(bytes.length).toBeLessThan(200_000);
      expect(bytes.subarray(8, 12).toString()).toBe("WEBP");
    }
  });
});

it("uses the visible protein answers for localized FAQ schema", () => {
  for (const [path, language] of [["/services/hair-protein", "ar"], ["/en/services/hair-protein", "en"]] as const) {
    const graph = buildStructuredData(path)["@graph"];
    const faq = graph.find(node => node["@type"] === "FAQPage") as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] } | undefined;
    expect(faq?.mainEntity.map(q => [q.name, q.acceptedAnswer.text])).toEqual(serviceAnswersCopy[language].protein.questions);
  }
});
