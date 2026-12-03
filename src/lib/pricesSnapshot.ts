import { getServiceCatalog, type ServiceCatalogCategory } from "@/lib/serviceCatalogApi";
import { getPackages, getGroomExperience, type ApiPackage, type GroomExperiencePayload } from "@/lib/packagesApi";
import { normalizeServiceSteps } from "@/lib/serviceStepsApi";
import { branches } from "@/lib/branches";
import { listPublicBranches } from "@/lib/booking-api/branches";
import { normalizeBranchCode } from "@/lib/booking-api/branch-code";

export type PricesSnapshot = {
  branchCode: string;
  fetchedAt: number;
  categories?: ServiceCatalogCategory[];
  regular?: ApiPackage[];
  groom?: GroomExperiencePayload;
};

const validId = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v > 0;
const validPrice = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const text = (v: unknown) => typeof v === "string" && v.trim() ? v.trim() : null;
const finite = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : null;

export function sanitizePriceCategories(input: ServiceCatalogCategory[]): ServiceCatalogCategory[] {
  const seen = new Set<number>();
  const groups = new Set<number>();
  return input.flatMap(group => {
    if (!group || !validId(group.id) || groups.has(group.id) || !Array.isArray(group.services)) return [];
    groups.add(group.id);
    const services = group.services.flatMap(item => {
      if (!item || item.isActive !== true || !validId(item.id) || seen.has(item.id) || !validPrice(item.price)) return [];
      const nameAr = text(item.nameAr), nameEn = text(item.nameEn);
      if (!nameAr && !nameEn) return [];
      seen.add(item.id);
      return [{
        id: item.id, nameAr, nameEn, price: item.price,
        durationMinutes: finite(item.durationMinutes), bonus: null, imageUrl: null,
        isActive: true, salesCount: 0, categoryId: group.id,
        hasSteps: typeof item.hasSteps === "boolean" ? item.hasSteps : null,
        stepCount: finite(item.stepCount),
        steps: normalizeServiceSteps(item.steps),
      }];
    });
    return services.length ? [{ id: group.id, name: text(group.name), type: text(group.type), sortOrder: finite(group.sortOrder) ?? 0, serviceCount: services.length, services }] : [];
  });
}

export function sanitizePricePackages(packages: ApiPackage[], kind: ApiPackage["kind"]) {
  const seen = new Set<number>();
  return packages.filter(pack => {
    if (!pack || pack.kind !== kind || !validId(pack.packageId) || seen.has(pack.packageId) || !validPrice(pack.price) || !(text(pack.nameAr) || text(pack.nameEn))) return false;
    seen.add(pack.packageId);
    return true;
  });
}

/** Same anonymous branch identity as existing PricesClient, restricted to verified CUT public branches. */
export async function loadPricesSnapshot(): Promise<PricesSnapshot | undefined> {
  const signal = AbortSignal.timeout(3500);
  try {
    const publicList = (await listPublicBranches(signal)).data;
    const allowed = new Set<string>(Object.values(branches).map(branch => branch.code));
    const branchCode = (Array.isArray(publicList) ? publicList : []).map(branch => normalizeBranchCode(branch?.branchCode)).find(code => allowed.has(code));
    if (!branchCode || signal.aborted) return undefined;
    const [categories, regular, groom] = await Promise.allSettled([
      getServiceCatalog(branchCode, { signal }).then(sanitizePriceCategories),
      getPackages("regular", branchCode, { signal }).then(list => sanitizePricePackages(list, "regular")),
      getGroomExperience(branchCode, { signal }).then(data => {
        if (data.currency !== "EGP") throw new Error("Unexpected currency");
        return { currency: data.currency, packages: sanitizePricePackages(data.packages, "groom") };
      }),
    ]);
    if ([categories, regular, groom].every(result => result.status === "rejected")) return undefined;
    return {
      branchCode, fetchedAt: Date.now(),
      ...(categories.status === "fulfilled" ? { categories: categories.value } : {}),
      ...(regular.status === "fulfilled" ? { regular: regular.value } : {}),
      ...(groom.status === "fulfilled" ? { groom: groom.value } : {}),
    };
  } catch {
    return undefined;
  }
}

export function matchingPricesSnapshot(snapshot: PricesSnapshot | undefined, branchCode: string | undefined) {
  return snapshot && snapshot.branchCode === normalizeBranchCode(branchCode) ? snapshot : undefined;
}
