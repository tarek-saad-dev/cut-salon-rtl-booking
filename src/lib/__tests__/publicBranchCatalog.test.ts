import { describe, expect, it, vi } from "vitest";
import { normalizePublicCatalog, loadPublicCatalogs, loadPublicGroomPackages } from "@/lib/publicBranchCatalog";
import { getServiceCatalog, type ServiceCatalogCategory } from "@/lib/serviceCatalogApi";
import { getGroomExperience } from "@/lib/packagesApi";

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
    expect(normalizePublicCatalog([group], true)).toEqual([{ id: 1, name: "الشعر", services: [{ id: 15, name: "بروتين شعر", price: 700, duration: 60 }] }]);
    expect(normalizePublicCatalog([group])[0].services.map(s => s.id)).toEqual([15, 18]);
  });
  it("uses only CUT branches and degrades independently without fabricated prices", async () => {
    vi.mocked(getServiceCatalog).mockResolvedValueOnce([group]).mockRejectedValueOnce(new Error("offline"));
    const result = await loadPublicCatalogs(true);
    expect(result.map(item => item.branch.code)).toEqual(["GLEEM", "CAMP_CAESAR"]);
    expect(result[0].groups?.[0].services[0].price).toBe(700);
    expect(result[1].groups).toBeNull();
    expect(getServiceCatalog).toHaveBeenCalledWith("GLEEM", { signal: expect.any(AbortSignal) });
    expect(getServiceCatalog).toHaveBeenCalledWith("CAMP_CAESAR", { signal: expect.any(AbortSignal) });
  });
  it("does not display guessed packages if the backend fails or returns another currency", async () => {
    vi.mocked(getGroomExperience).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ packages: [], currency: "USD" });
    expect((await loadPublicGroomPackages()).map(item => item.packages)).toEqual([null, null]);
  });
});
