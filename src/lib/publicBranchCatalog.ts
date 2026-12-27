import { resolvePublicCatalogBranch } from "@/lib/publicCatalogIdentity";
import { getServiceCatalog, type ServiceCatalogCategory } from "@/lib/serviceCatalogApi";
import { getGroomExperience, getPackageCoreIncludes, type ApiPackage } from "@/lib/packagesApi";
import { packageBookHref } from "@/lib/book-o2/groomHandoff";
import { orderCatalogServices } from "@/lib/serviceOrder";

const timeout = () => AbortSignal.timeout(3500);
export type PublicService = { id: number; name: string; price: number; duration: number | null };
export type PublicGroup = { id: number; name: string; services: PublicService[] };
export type PublicGroomPackage = { id: number; name: string; price: number; duration: number | null; includes: string[]; href: string };
const text = (v: unknown): string => typeof v === "string" ? v.trim() : "";
const validId = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v > 0;
const validPrice = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const duration = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;

export function normalizePublicCatalog(categories: ServiceCatalogCategory[], proteinOnly = false, language: "ar" | "en" = "ar"): PublicGroup[] {
  const seen = new Set<number>();
  return categories.flatMap(group => {
    if (!group || !validId(group.id) || !Array.isArray(group.services)) return [];
    const services = group.services.flatMap(item => {
      if (!item || item.isActive !== true || !validId(item.id) || seen.has(item.id) || !validPrice(item.price)) return [];
      const name = language === "en" ? text(item.nameEn) || text(item.nameAr) : text(item.nameAr) || text(item.nameEn);
      if (!name || (proteinOnly && !/protein|بروتين/i.test(text(item.nameAr) + " " + text(item.nameEn)))) return [];
      seen.add(item.id);
      return [{ id: item.id, name, price: item.price, duration: duration(item.durationMinutes), nameAr: text(item.nameAr), nameEn: text(item.nameEn) }];
    });
    const categoryName = text(language === "en" ? group.nameEn : group.nameAr) || text(group.name) || (language === "en" ? "Services" : "الخدمات");
    return services.length ? [{ id: group.id, name: categoryName, services: orderCatalogServices(services).map(({ nameAr: _ar, nameEn: _en, ...service }) => service) }] : [];
  });
}

export function normalizePublicGroom(packages: ApiPackage[], language: "ar" | "en" = "ar"): PublicGroomPackage[] {
  const seen = new Set<number>();
  return packages.flatMap(pack => {
    if (!pack || pack.kind !== "groom" || !validId(pack.packageId) || seen.has(pack.packageId) || !validPrice(pack.price)) return [];
    const name = language === "en" ? text(pack.nameEn) || text(pack.nameAr) : text(pack.nameAr) || text(pack.nameEn);
    if (!name) return [];
    const core = getPackageCoreIncludes(pack).filter(item => validId(item.serviceId));
    if (!core.length) return [];
    const includes = core.map(item => language === "en" ? text(item.nameEn) || text(item.nameAr) || text(item.name) : text(item.nameAr) || text(item.nameEn) || text(item.name)).filter(Boolean);
    if (!includes.length) return [];
    seen.add(pack.packageId);
    return [{ id: pack.packageId, name, price: pack.price, duration: duration(pack.durationMinutes), includes, href: packageBookHref(pack) }];
  });
}

// One tenant catalog request, not two copies of the same prices.
// Missing public identity or API failures never produce invented prices.
export async function loadPublicCatalog(proteinOnly = false, language: "ar" | "en" = "ar"): Promise<PublicGroup[] | null> {
  const signal = timeout();
  try {
    const branchCode = await resolvePublicCatalogBranch(signal);
    if (!branchCode || signal.aborted) return null;
    return normalizePublicCatalog(await getServiceCatalog(branchCode, { signal }), proteinOnly, language);
  } catch {
    return null;
  }
}

export async function loadPublicGroomPackages(language: "ar" | "en" = "ar"): Promise<PublicGroomPackage[] | null> {
  const signal = timeout();
  try {
    const branchCode = await resolvePublicCatalogBranch(signal);
    if (!branchCode || signal.aborted) return null;
    const response = await getGroomExperience(branchCode, { signal });
    return response.currency === "EGP" ? normalizePublicGroom(response.packages, language) : null;
  } catch {
    return null;
  }
}
