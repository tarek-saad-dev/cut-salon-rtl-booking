import { describe, expect, it } from "vitest";
import { buildStructuredData, serializeStructuredData } from "@/lib/structuredData";

describe("public JSON-LD", () => {
  it("publishes unique organization, website and branch entities on the homepage", () => {
    const graph = buildStructuredData("/")["@graph"];
    expect(new Set(graph.map(node => node["@id"])).size).toBe(graph.length);
    expect(graph.map(node => node["@type"])).toEqual(["Organization", "WebSite", "HairSalon", "HairSalon", "WebPage"]);
    expect(graph.filter(node => node["@type"] === "HairSalon").map(node => node["@id"])).toEqual([
      "https://cutsaloon.com/#gleem", "https://cutsaloon.com/#camp-caesar",
    ]);
    expect(JSON.stringify(graph)).not.toMatch(/aggregateRating|openingHoursSpecification|latitude|longitude/);
  });
  it("uses canonical page URLs and stable organization references", () => {
    for (const path of ["/prices", "/book"] as const) {
      expect(buildStructuredData(path)["@graph"]).toEqual([expect.objectContaining({
        "@type": "WebPage", url: "https://cutsaloon.com" + path,
        about: { "@id": "https://cutsaloon.com/#organization" },
      })]);
    }
  });
  it("escapes script delimiters while preserving JSON", () => {
    const value = { name: "</script><script>" };
    const serialized = serializeStructuredData(value);
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized)).toEqual(value);
  });
});
