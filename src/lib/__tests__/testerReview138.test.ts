import { describe, expect, it } from "vitest";
import { isOpenAt } from "@/lib/openingStatus";
import { branches } from "@/lib/branches";
import { buildStructuredData } from "@/lib/structuredData";
import { branchFaq, branchFaqEn } from "@/lib/serviceContent";
import { CAMP_CAESAR_OPENING_2026 } from "@/config/campaigns";

// Cairo is UTC+2 in December.
const cairo = (iso: string) => new Date(iso + "+02:00");

describe("live opening status (Africa/Cairo)", () => {
  const gleem = branches.gleem.openingHours, camp = branches.campCaesar.openingHours;
  it("handles Gleem's past-midnight hours and the earlier Friday close", () => {
    expect(isOpenAt(gleem, cairo("2026-12-19T11:29:00"))).toBe(false); // Saturday before opening
    expect(isOpenAt(gleem, cairo("2026-12-19T11:30:00"))).toBe(true);
    expect(isOpenAt(gleem, cairo("2026-12-20T01:59:00"))).toBe(true);  // Saturday night spills into Sunday
    expect(isOpenAt(gleem, cairo("2026-12-20T02:00:00"))).toBe(false);
    expect(isOpenAt(gleem, cairo("2026-12-19T01:30:00"))).toBe(false); // Friday closes at 01:00
    expect(isOpenAt(gleem, cairo("2026-12-19T00:59:00"))).toBe(true);
  });
  it("closes Camp Caesar exactly at midnight", () => {
    expect(isOpenAt(camp, cairo("2026-12-19T12:59:00"))).toBe(false);
    expect(isOpenAt(camp, cairo("2026-12-19T13:00:00"))).toBe(true);
    expect(isOpenAt(camp, cairo("2026-12-19T23:59:00"))).toBe(true);
    expect(isOpenAt(camp, cairo("2026-12-20T00:00:00"))).toBe(false);
  });
});

describe("branch pages", () => {
  it("carry only their own HairSalon node; the homepage keeps both", () => {
    const salons = (path: Parameters<typeof buildStructuredData>[0]) => buildStructuredData(path)["@graph"].filter(n => n["@type"] === "HairSalon").map(n => n.name);
    expect(salons("/branches/gleem")).toEqual(["CUT Salon - Gleem"]);
    expect(salons("/en/branches/camp-caesar")).toEqual(["CUT Salon - Camp Caesar"]);
    expect(salons("/")).toHaveLength(2);
  });
  it("FAQ answers repeat the verified facts and become FAQPage", () => {
    const faq = branchFaq(branches.gleem);
    expect(JSON.stringify(faq)).toContain(branches.gleem.address);
    expect(JSON.stringify(faq)).toContain(branches.gleem.hours);
    expect(JSON.stringify(faq)).toContain("03 5861483");
    expect(JSON.stringify(branchFaqEn(branches.campCaesar))).toContain(branches.campCaesar.addressEn);
    const node = buildStructuredData("/branches/gleem", faq)["@graph"].find(n => n["@type"] === "FAQPage");
    expect(node?.mainEntity).toHaveLength(faq.length);
  });
  it("top bar no longer suggests Gleem moved", () => {
    expect(CAMP_CAESAR_OPENING_2026.announcementLines.join(" ")).not.toMatch(/NEW HOME/);
  });
});

import { barberDisplayName } from "@/lib/barberDisplayName";
import { barberSpecialty } from "@/lib/barberSpecialties";
describe("barber display names", () => {
  it("shows separators as spaces and keeps the specialty match", () => {
    expect(barberDisplayName("محمد.شعبان")).toBe("محمد شعبان");
    expect(barberDisplayName("  زياد  ")).toBe("زياد");
    expect(barberDisplayName("")).toBeNull();
    expect(barberSpecialty({ nameAr: barberDisplayName("محمد.شعبان") }, "ar")).toContain("صبور");
  });
});
