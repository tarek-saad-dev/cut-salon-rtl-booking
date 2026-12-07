import { describe, expect, it, vi } from "vitest";
import { normalizePublicCatalog, loadPublicCatalog, loadPublicGroomPackages } from "@/lib/publicBranchCatalog";
import { getServiceCatalog, type ServiceCatalogCategory } from "@/lib/serviceCatalogApi";
import { getGroomExperience } from "@/lib/packagesApi";
import { resolvePublicCatalogBranch } from "@/lib/publicCatalogIdentity";
vi.mock("@/lib/publicCatalogIdentity", () => ({ resolvePublicCatalogBranch: vi.fn() }));

vi.mock("@/lib/serviceCatalogApi", () => ({ getServiceCatalog: vi.fn() }));
vi.mock("@/lib/packagesApi", async importOriginal => {
  const actual = await importOriginal<typeof import("@/lib/packagesApi")>();
  return { ...actual, getGroomExperience: vi.fn() };
});

const service = { id: 15, nameAr: "بروتين شعر", nameEn: "Hair Protein", price: 700, isActive: true, durationMinutes: 60, bonus: null, imageUrl: null, salesCount: 0, categoryId: 1 };
const group = { id: 1, name: "الشعر", type: "serv", sortOrder: 0, serviceCount: 4, services: [
  service, { ...service }, { ...service, id: 16, isActive: false }, { ...service, id: 17, price: -1 }, { ...service, id: 18, nameAr: "قص", nameEn: "Haircut" },
] } satisfies ServiceCatalogCategory;

describe("branch public revenue catalog", () => {
  it("filters inactive, duplicate, invalid prices and unrelated protein services", () => {
    expect(normalizePublicCatalog([group], true)).toEqual([{ id: 4, name: "خدمات بروتين أخرى", services: [{ id: 15, name: "بروتين شعر", price: 700, duration: 60 }] }]);
    expect(normalizePublicCatalog([group])[0].services.map(s => s.id)).toEqual([15, 18]);
  });
  it("orders identified types and lengths without inventing missing variants, prices or durations", () => {
    const variant = (id: number, nameEn: string, price: number, durationMinutes: number | null = null) => ({ ...service, id, nameAr: null, nameEn, price, durationMinutes });
    const variants = { ...group, services: [
      variant(1, "Organic Protein Long", 1800), variant(2, "Caviar Onyx Protein Medium", 1020, 90),
      variant(3, "Argan Onyx Protein Long", 1500), variant(4, "Argan Onyx Protein Short", 710, 45),
      variant(5, "Argan Onyx Protein Special", 900), variant(6, "Unknown Protein", 400),
      { ...variant(7, "Organic Protein Short", 850), isActive: false }, variant(8, "Organic Protein Medium", -1),
    ] };
    const result = normalizePublicCatalog([variants], true, "en");
    expect(result.map(g => g.name)).toEqual(["Argan Onyx", "Caviar Onyx", "Organic", "Other protein services"]);
    expect(result.flatMap(g => g.services.map(s => s.id))).toEqual([4, 3, 5, 2, 1, 6]);
    expect(result[0].services[0]).toMatchObject({ price: 710, duration: 45 });
    expect(result[2].services[0]).toMatchObject({ price: 1800, duration: null });
    expect(normalizePublicCatalog([], true)).toEqual([]);
  });
  it("loads the tenant catalog once with the verified public branch and no invented prices", async () => {
    vi.mocked(resolvePublicCatalogBranch).mockResolvedValue("GLEEM");
    vi.mocked(getServiceCatalog).mockResolvedValueOnce([group]).mockRejectedValueOnce(new Error("offline"));
    expect((await loadPublicCatalog(true))?.[0].services[0].price).toBe(700);
    expect(getServiceCatalog).toHaveBeenCalledTimes(1);
    expect(getServiceCatalog).toHaveBeenCalledWith("GLEEM", { signal: expect.any(AbortSignal) });
    expect(await loadPublicCatalog(true)).toBeNull();
  });
  it("does not display guessed packages if the backend fails or returns another currency", async () => {
    vi.mocked(getGroomExperience).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ packages: [], currency: "USD" });
    expect(await loadPublicGroomPackages()).toBeNull();
    expect(await loadPublicGroomPackages()).toBeNull();
  });
});
