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
  it("honors persisted category labels without changing category identity, service order or prices", () => {
    const localized = { ...group, name: "Legacy internal", nameAr: "قص الشعر", nameEn: "Hair Cut" };
    expect(normalizePublicCatalog([localized], false, "ar")[0]).toMatchObject({ id: 1, name: "قص الشعر", services: [{ id: 15, price: 700 }, { id: 18, price: 700 }] });
    expect(normalizePublicCatalog([localized], false, "en")[0].name).toBe("Hair Cut");
    expect(normalizePublicCatalog([{ ...localized, nameEn: " " }], false, "en")[0].name).toBe("Legacy internal");
    expect(normalizePublicCatalog([group], false, "en")[0].name).toBe("الشعر");
  });
  it("filters inactive, duplicate, invalid prices and unrelated protein services", () => {
    expect(normalizePublicCatalog([group], true)).toEqual([{ id: 1, name: "الشعر", services: [{ id: 15, name: "بروتين شعر", price: 700, duration: 60 }] }]);
    expect(normalizePublicCatalog([group])[0].services.map(s => s.id)).toEqual([15, 18]);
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
