import { getServiceCatalog, type ServiceCatalogCategory } from "@/lib/serviceCatalogApi";
import type { PublicBranch } from "@/lib/publicBranches";

export type PublicCatalogService = { id: number; name: string; alternateName?: string; price: number };
export type PublicCatalogGroup = { id: number; name: string; services: PublicCatalogService[] };

export function normalizePublicBranchCatalog(categories: ServiceCatalogCategory[]): PublicCatalogGroup[] {
  const seen = new Set<number>();
  return categories.flatMap(category => {
    const services = (Array.isArray(category.services) ? category.services : []).flatMap(service => {
      const name = service.nameAr?.trim() || service.nameEn?.trim();
      if (service.isActive !== true || !name || !Number.isSafeInteger(service.id) || service.id <= 0 ||
          typeof service.price !== "number" || !Number.isFinite(service.price) || service.price < 0 || seen.has(service.id)) return [];
      seen.add(service.id);
      const alternateName = service.nameAr?.trim() && service.nameEn?.trim() ? service.nameEn.trim() : undefined;
      return [{ id: service.id, name, price: service.price, ...(alternateName ? { alternateName } : {}) }];
    });
    return services.length ? [{ id: category.id, name: category.name?.trim() || "الخدمات", services }] : [];
  });
}

/** No cached or guessed prices if the public API is unavailable. */
export async function loadPublicBranchCatalog(branch: PublicBranch): Promise<PublicCatalogGroup[] | null> {
  try {
    return normalizePublicBranchCatalog(await getServiceCatalog(branch.code, { signal: AbortSignal.timeout(4500) }));
  } catch {
    return null;
  }
}
