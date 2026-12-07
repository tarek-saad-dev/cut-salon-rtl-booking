import { describe, expect, it, vi } from "vitest";
import { loadPricesSnapshot, matchingPricesSnapshot, sanitizePriceCategories } from "@/lib/pricesSnapshot";
import { getServiceCatalog, type ServiceCatalogCategory } from "@/lib/serviceCatalogApi";
import { getPackages, getGroomExperience } from "@/lib/packagesApi";
import { listPublicBranches } from "@/lib/booking-api/branches";

vi.mock("@/lib/serviceCatalogApi", () => ({ getServiceCatalog: vi.fn() }));
vi.mock("@/lib/packagesApi", () => ({ getPackages: vi.fn(), getGroomExperience: vi.fn() }));
vi.mock("@/lib/booking-api/branches", () => ({ listPublicBranches: vi.fn() }));

const row = { id: 15, nameAr: "بروتين", nameEn: "Protein", price: 700, isActive: true, durationMinutes: 60, bonus: null, imageUrl: null, salesCount: 99, categoryId: 1 };
const categories = [{ id: 1, name: "الشعر", type: "serv", sortOrder: 0, serviceCount: 4, services: [row, { ...row }, { ...row, id: 16, isActive: false }, { ...row, id: 17, price: -1 }] }] satisfies ServiceCatalogCategory[];
const branchResponse = (codes: string[]) => ({ data: codes.map(branchCode => ({ branchCode })), metadata: {}, httpStatus: 200 }) as Awaited<ReturnType<typeof listPublicBranches>>;

describe("server price seed", () => {
  it("uses only allowed public branch identity, strips unused data, tolerates independent failures", async () => {
    vi.mocked(listPublicBranches).mockResolvedValueOnce(branchResponse(["OTHER", "CAMP_CAESAR", "GLEEM"]));
    vi.mocked(getServiceCatalog).mockResolvedValueOnce(categories);
    vi.mocked(getPackages).mockRejectedValueOnce(new Error("offline"));
    vi.mocked(getGroomExperience).mockResolvedValueOnce({ packages: [], currency: "EGP" });
    const seed = await loadPricesSnapshot();
    expect(seed?.branchCode).toBe("CAMP_CAESAR");
    expect(seed?.categories?.[0].services).toEqual([expect.objectContaining({ id: 15, price: 700, salesCount: 0 })]);
    expect(seed?.regular).toBeUndefined();
    expect(seed?.groom).toEqual({ packages: [], currency: "EGP" });
    expect(getServiceCatalog).toHaveBeenCalledWith("CAMP_CAESAR", { signal: expect.any(AbortSignal) });
    expect(matchingPricesSnapshot(seed, "GLEEM")).toBeUndefined();
    expect(matchingPricesSnapshot(seed, "camp_caesar")).toBe(seed);
  });
  it("does not fetch prices if public branch identity is unavailable", async () => {
    vi.mocked(getServiceCatalog).mockClear();
    vi.mocked(listPublicBranches).mockResolvedValueOnce(branchResponse(["OTHER"]));
    expect(await loadPricesSnapshot()).toBeUndefined();
    expect(getServiceCatalog).not.toHaveBeenCalled();
  });
  it("normalizes service data without inactive or fake fallback prices", () => {
    expect(sanitizePriceCategories(categories).flatMap(group => group.services.map(service => service.id))).toEqual([15]);
  });
});

describe("protein display order on the prices page", () => {
  it("sorts protein variants only, preserves other service slots, prices, IDs and input", () => {
    const services = [
      {...row, id: 1, nameAr: "بروتين عضوي طويل", nameEn: null, price: 1700},
      {...row, id: 2, nameAr: "قص", nameEn: "Haircut", price: 200},
      {...row, id: 3, nameAr: "بروتين أرجان أونكس وسط", nameEn: null, price: 1000},
      {...row, id: 4, nameAr: null, nameEn: "Caviar Onyx Protein Short", price: 700},
      {...row, id: 5, nameAr: "بروتين أرجان أونكس قصير", nameEn: null, price: 700},
      {...row, id: 6, nameAr: "بروتين آخر", nameEn: null, price: 500},
    ];
    const result = sanitizePriceCategories([{...categories[0], services}])[0].services;
    expect(result.map(s => s.id)).toEqual([5, 2, 3, 4, 1, 6]);
    expect(result.map(s => s.price)).toEqual([700, 200, 1000, 700, 1700, 500]);
    expect(services.map(s => s.id)).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
