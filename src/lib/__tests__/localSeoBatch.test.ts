import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { orderCatalogServices } from "@/lib/serviceOrder";
import { barberRoleLine, barberSpecialty } from "@/lib/barberSpecialties";
import { branches, englishMapEmbed, publicContact } from "@/lib/branches";
import { buildPublicDiscoveryText } from "@/lib/publicDiscovery";
import { homeFaq, proteinPage, groomPage, groomPageEn, branchFaq, branchFaqEn } from "@/lib/serviceContent";
import { sanitizePriceCategories } from "@/lib/pricesSnapshot";
import { config as proxyConfig } from "@/proxy";
import nextConfig from "../../../next.config";

const svc = (id: number, nameAr: string, nameEn: string | null = null) => ({ id, nameAr, nameEn });

describe("price ordering inside a category", () => {
  it("orders Argan → Caviar → Organic and short → medium → long, leaving other services in place", () => {
    const api = [
      svc(1, "قص شعر"),
      svc(2, "بروتين كافيار طويل"), svc(3, "بروتين كافيار وسط"), svc(4, "بروتين كافيار قصير"),
      svc(5, "بروتين عضوي قصير"), svc(6, "بروتين أرجان طويل"), svc(7, "بروتين أرجان قصير"),
      svc(8, "بوتوكس الشعر"),
    ];
    expect(orderCatalogServices(api).map(s => s.id)).toEqual([1, 7, 6, 4, 3, 2, 5, 8]);
  });
  it("is applied to the /prices snapshot", () => {
    const [group] = sanitizePriceCategories([{ id: 9, name: "بروتين", type: "serv", sortOrder: 1, serviceCount: 3, services: [
      { id: 2, nameAr: "Caviar long", nameEn: "Caviar Long", price: 1500, bonus: null, durationMinutes: 90, imageUrl: null, isActive: true, salesCount: 0, categoryId: 9 },
      { id: 3, nameAr: "Caviar short", nameEn: "Caviar Short", price: 700, bonus: null, durationMinutes: 60, imageUrl: null, isActive: true, salesCount: 0, categoryId: 9 },
      { id: 4, nameAr: "Argan medium", nameEn: "Argan Medium", price: 1000, bonus: null, durationMinutes: 60, imageUrl: null, isActive: true, salesCount: 0, categoryId: 9 },
    ] }]);
    expect(group.services.map(s => s.id)).toEqual([4, 3, 2]);
  });
});

describe("barber specialty lines", () => {
  it("uses the approved line by exact name only and never guesses", () => {
    expect(barberSpecialty({ id: 12, name: "زياد" }, "ar")).toContain("التيبر فيد");
    expect(barberSpecialty({ id: 999, nameEn: "Youssef" }, "ar")).toBe("تيبر فيد وتظبيط الدقن");
    expect(barberSpecialty({ id: 31, nameAr: "محمد شعبان", nameEn: "Mohamed Shaaban" }, "ar")).toContain("صبور");
    expect(barberSpecialty({ id: 40, nameAr: "محمد.شعبان" }, "ar")).toContain("صبور");
    // A different barber called just "Mohamed" (whatever his id) must not get Mohamed Shaaban's line.
    expect(barberSpecialty({ id: 7, nameAr: "محمد", nameEn: "Mohamed" }, "ar")).toBeNull();
    expect(barberRoleLine({ id: 997, nameAr: "أحمد", job: null }, "ar")).toBe("حلاق محترف");
    expect(barberRoleLine({ id: 12, nameEn: "Ziad" }, "en")).toBe("Professional barber");
  });
});

describe("branch facts and discovery", () => {
  it("keeps the verified Google Business Profile wording", () => {
    expect(branches.gleem.address).toBe("شارع ممدوح عبد الرازق، أمام نادي التجاريين، جليم – سابا باشا، الإسكندرية");
    expect(branches.campCaesar.address).toBe("شارع فرح، متفرع من طريق الجيش، كامب شيزار، الإسكندرية");
    expect(branches.gleem.phone?.display).toBe("03 5861483");
    expect(englishMapEmbed(branches.gleem)).toContain("!1sen!2seg");
    expect(englishMapEmbed(branches.gleem)).not.toContain("!1sar!2seg");
  });
  it("llms.txt lists addresses, phones and hours without expired offers", () => {
    const text = buildPublicDiscoveryText();
    for (const fact of ["شارع ممدوح عبد الرازق", "شارع فرح", "03 5861483", "0101 212 6899", "11:30", "1 م – 12 ص"]) expect(text).toContain(fact);
    expect(text).not.toMatch(/november|offers\//i);
  });
  it("uses the new WhatsApp number in both languages without changing voice telephone", () => {
    expect(publicContact.whatsapp).toBe("https://wa.me/201039244023");
    expect(publicContact.whatsappNumber).toBe("201039244023");
    expect(publicContact.whatsappLocalDisplay).toBe("010 39244023");
    expect(publicContact.telephone).toBe("+201012126899");
    expect(branches.gleem.phone?.telephone).toBe("+2035861483");
    const content = JSON.stringify([groomPage.faq, groomPageEn.faq, branchFaq(branches.campCaesar), branchFaqEn(branches.campCaesar)]);
    expect(content).toContain(publicContact.whatsappLocalDisplay);
    expect(content).not.toContain("واتساب 0101 212 6899");
    expect(content).not.toContain("WhatsApp 0101 212 6899");
    expect(buildPublicDiscoveryText()).toContain(`واتساب للفرعين: ${publicContact.whatsappLocalDisplay}`);
  });
  it("states formalin-free protein and never mentions Brazilian/keratin", () => {
    const copy = JSON.stringify([proteinPage, homeFaq, groomPage]);
    expect(proteinPage.intro).toContain("خالي من الفورمالين");
    expect(copy).not.toMatch(/برازيل|كيراتين|keratin|brazil/i);
  });
});

describe("technical SEO", () => {
  it("301-redirects legacy branch URLs", async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects).toEqual(expect.arrayContaining([
      expect.objectContaining({ source: "/gleem", destination: "/branches/gleem", statusCode: 301 }),
      expect.objectContaining({ source: "/camp-caesar", destination: "/branches/camp-caesar", statusCode: 301 }),
    ]));
    // /booking is the manage-booking page and must not be redirected.
    expect(redirects.some(r => r.source === "/booking")).toBe(false);
  });
  it("marks only /en routes as English for <html lang>", () => {
    expect(proxyConfig.matcher).toEqual(expect.arrayContaining(["/en", "/en/:path*"]));
    // The other matched paths (CUT CLUB, booking) only refresh the sign-in cookie; they never set the English header.
    expect(readFileSync("src/proxy.ts", "utf8")).toMatch(/if \(p === "\/en" \|\| p\.startsWith\("\/en\/"\)\) \{\n\s+const headers = new Headers/);
    expect(readFileSync("src/app/layout.tsx", "utf8")).toContain('lang={english ? "en" : "ar"}');
  });
});
