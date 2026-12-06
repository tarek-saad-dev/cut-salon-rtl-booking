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
