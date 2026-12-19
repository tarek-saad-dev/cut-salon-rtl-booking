import { describe, expect, it } from "vitest";
import { buildStructuredData, serializeStructuredData } from "@/lib/structuredData";
import { branches } from "@/lib/branches";
import { readFileSync } from "node:fs";

describe("public JSON-LD", () => {
  it("keeps branch identities unique and consistent across public pages", () => {
    for (const path of ["/", "/prices", "/book", branches.gleem.path, branches.campCaesar.path] as const) {
      const graph = buildStructuredData(path)["@graph"];
      expect(new Set(graph.map(node => node["@id"])).size).toBe(graph.length);
      // Branch pages describe only their own salon (tester review #138); other pages list both.
      const expected = path === branches.gleem.path ? ["https://cutsaloon.com/#gleem"]
        : path === branches.campCaesar.path ? ["https://cutsaloon.com/#camp-caesar"]
        : ["https://cutsaloon.com/#gleem", "https://cutsaloon.com/#camp-caesar"];
      expect(graph.filter(node => node["@type"] === "HairSalon").map(node => node["@id"])).toEqual(expected);
      expect(graph.find(node => node["@type"] === "WebPage")).toMatchObject({ url: "https://cutsaloon.com" + path });
      // Self-serving review markup is never emitted (Google policy).
      expect(JSON.stringify(graph)).not.toMatch(/aggregateRating|"review"/);
    }
    expect(buildStructuredData(branches.gleem.path)["@graph"].at(-1)).toMatchObject({ about: { "@id": "https://cutsaloon.com/#gleem" } });
  });
  it("publishes the verified Google Business Profile NAP, hours and geo for each branch", () => {
    const salons = buildStructuredData("/")["@graph"].filter(node => node["@type"] === "HairSalon");
    expect(salons[0]).toMatchObject({
      name: "CUT Salon - Gleem", telephone: "+2035861483",
      address: { streetAddress: "شارع ممدوح عبد الرازق، أمام نادي التجاريين، جليم", addressCountry: "EG" },
      geo: { latitude: 31.2399378, longitude: 29.9560969 },
      openingHoursSpecification: [
        { dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"], opens: "11:30", closes: "02:00" },
        { dayOfWeek: ["Friday"], opens: "11:30", closes: "01:00" },
      ],
    });
    expect(salons[1]).toMatchObject({
      name: "CUT Salon - Camp Caesar", telephone: "+201012126899",
      address: { streetAddress: "شارع فرح، متفرع من طريق الجيش، كامب شيزار" },
      geo: { latitude: 31.213203, longitude: 29.9188414 },
      openingHoursSpecification: [{ opens: "13:00", closes: "00:00" }],
    });
    expect(salons[1].openingHoursSpecification[0].dayOfWeek).toHaveLength(7);
  });
  it("adds a FAQPage only when the page passes its rendered questions", () => {
    expect(buildStructuredData("/groom")["@graph"].some(node => node["@type"] === "FAQPage")).toBe(false);
    const faq = buildStructuredData("/groom", [["سؤال؟", "جواب."]])["@graph"].find(node => node["@type"] === "FAQPage");
    expect(faq).toMatchObject({ "@id": "https://cutsaloon.com/groom#faq", mainEntity: [{ "@type": "Question", name: "سؤال؟", acceptedAnswer: { "@type": "Answer", text: "جواب." } }] });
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
