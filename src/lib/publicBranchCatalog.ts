import { resolvePublicCatalogBranch } from "@/lib/publicCatalogIdentity";
import { getServiceCatalog, type ServiceCatalogCategory } from "@/lib/serviceCatalogApi";
import { getGroomExperience, getPackageCoreIncludes, type ApiPackage } from "@/lib/packagesApi";
import { packageBookHref } from "@/lib/book-o2/groomHandoff";

const timeout = () => AbortSignal.timeout(3500);
export type PublicService = { id: number; name: string; price: number; duration: number | null };
export type PublicGroup = { id: number; name: string; services: PublicService[] };
export type PublicGroomPackage = { id: number; name: string; price: number; duration: number | null; includes: string[]; href: string };
const text = (v: unknown): string => typeof v === "string" ? v.trim() : "";
const validId = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v > 0;
const validPrice = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const duration = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null;

// Only name evidence from active catalog rows can identify a product type.
function proteinType(value: string): number {
  const normalized = value.toLowerCase();
  if (/(argan|أرغان|ارجان|أرجان)/.test(normalized) && /onyx|أونيكس|اونكس|اونيكس/.test(normalized)) return 0;
  if (/(caviar|كافيار)/.test(normalized) && /onyx|أونيكس|اونكس|اونيكس/.test(normalized)) return 1;
  if (/organic|أورجانيك|اورجانيك|عضوي/.test(normalized)) return 2;
  return 3;
}
function proteinLength(value: string): number {
  if (/short|قصير/.test(value.toLowerCase())) return 0;
  if (/medium|متوسط/.test(value.toLowerCase())) return 1;
  if (/long|طويل/.test(value.toLowerCase())) return 2;
  return 3;
}

function normalizeProteinCatalog(categories: ServiceCatalogCategory[], language: "ar" | "en"): PublicGroup[] {
  const seen = new Set<number>();
  const rows: { service: PublicService; type: number; length: number; index: number }[] = [];
  for (const group of categories) {
    if (!group || !validId(group.id) || !Array.isArray(group.services)) continue;
    for (const item of group.services) {
      if (!item || item.isActive !== true || !validId(item.id) || seen.has(item.id) || !validPrice(item.price)) continue;
      const names = text(item.nameAr) + " " + text(item.nameEn);
      if (!/protein|بروتين/i.test(names)) continue;
      const name = language === "en" ? text(item.nameEn) || text(item.nameAr) : text(item.nameAr) || text(item.nameEn);
      if (!name) continue;
      seen.add(item.id);
      rows.push({ service: { id: item.id, name, price: item.price, duration: duration(item.durationMinutes) }, type: proteinType(names), length: proteinLength(names), index: rows.length });
    }
  }
  rows.sort ( (a, b) => a.type - b.type || a.length - b.length || a.index - b.index );
  const labels = language === "ar" ? ["أرجان أونيكس", "كافيار أونيكس", "أورجانيك", "خدمات بروتين أخرى"] : ["Argan Onyx", "Caviar Onyx", "Organic", "Other protein services"];
  return labels.flatMap((name, type) => {
    const services = rows.filter(row => row.type === type).map(row => row.service);
    return services.length ? [{ id: type + 1, name, services }] : [];
  });
}

export function normalizePublicCatalog(categories: ServiceCatalogCategory[], proteinOnly = false, language: "ar" | "en" = "ar"): PublicGroup[] {
  if (proteinOnly) return normalizeProteinCatalog(categories, language);
  const seen = new Set<number>();
  return categories.flatMap(group => {
    if (!group || !validId(group.id) || !Array.isArray(group.services)) return [];
    const services = group.services.flatMap(item => {
      if (!item || item.isActive !== true || !validId(item.id) || seen.has(item.id) || !validPrice(item.price)) return [];
      const name = language === "en" ? text(item.nameEn) || text(item.nameAr) : text(item.nameAr) || text(item.nameEn);
      if (!name || (proteinOnly && !/protein|بروتين/i.test(text(item.nameAr) + " " + text(item.nameEn)))) return [];
      seen.add(item.id);
      return [{ id: item.id, name, price: item.price, duration: duration(item.durationMinutes) }];
    });
    return services.length ? [{ id: group.id, name: text(group.name) || (language === "en" ? "Services" : "الخدمات"), services }] : [];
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
