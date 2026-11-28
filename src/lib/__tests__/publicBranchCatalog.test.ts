import { describe, expect, it } from "vitest";
import { normalizePublicBranchCatalog } from "@/lib/publicBranchCatalog";
import { buildStructuredData } from "@/lib/structuredData";
import type { ServiceCatalogService } from "@/lib/serviceCatalogApi";

const service = (overrides: Partial<ServiceCatalogService> = {}): ServiceCatalogService => ({
  id: 9, nameAr: "قص شعر", nameEn: "Haircut", price: 200, bonus: null, durationMinutes: 30,
  imageUrl: null, isActive: true, salesCount: 0, categoryId: 1, ...overrides,
});
const groups = (services: ServiceCatalogService[]) => normalizePublicBranchCatalog([
  { id: 1, name: "قص الشعر", type: "serv", sortOrder: 1, serviceCount: services.length, services },
]);

describe("public branch catalog structured data", () => {
  it("only includes distinct active services with real nonnegative prices and names", () => {
    expect(groups([service(), service(), service({ id: 10, isActive: false }),
      service({ id: 11, price: NaN }), service({ id: 12, price: -1 }),
      service({ id: 13, nameAr: null, nameEn: " " })])).toEqual([
      { id: 1, name: "قص الشعر", services: [{ id: 9, name: "قص شعر", alternateName: "Haircut", price: 200 }] },
    ]);
  });
  it("uses the exact visible catalog price and branch-specific stable links", () => {
    const data = buildStructuredData("/branches/gleem", groups([service()]));
    const graph = data["@graph"];
    expect(graph).toContainEqual(expect.objectContaining({
      "@type": "HairSalon", "@id": "https://cutsaloon.com/#gleem",
      url: "https://cutsaloon.com/branches/gleem",
      hasOfferCatalog: expect.objectContaining({ itemListElement: [
        expect.objectContaining({ itemListElement: [
          expect.objectContaining({ price: 200, priceCurrency: "EGP",
            itemOffered: expect.objectContaining({ name: "قص شعر", "@id": "https://cutsaloon.com/branches/gleem#service-9" }),
          }),
        ] }),
      ] }),
    }));
    expect(graph).not.toContainEqual(expect.objectContaining({ "@type": "HairSalon", "@id": "https://cutsaloon.com/#camp-caesar" }));
  });
  it("omits offers when the catalog cannot be loaded", () => {
    expect(JSON.stringify(buildStructuredData("/branches/camp-shizar", null))).not.toContain("hasOfferCatalog");
    expect(JSON.stringify(buildStructuredData("/branches/camp-shizar", []))).not.toContain("hasOfferCatalog");
  });
});
