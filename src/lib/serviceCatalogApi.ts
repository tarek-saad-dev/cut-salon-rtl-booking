import { buildCasherPublicApiUrl } from "@/lib/casherPublicApiUrl";

export type ServiceCatalogService = {
  id: number;
  nameEn: string | null;
  nameAr: string | null;
  price: number;
  bonus: number | null;
  durationMinutes: number | null;
  imageUrl: string | null;
  isActive: boolean;
  salesCount: number;
  categoryId: number;
  /** Present when the public catalog includes procedure stages */
  hasSteps?: boolean | null;
  stepCount?: number | null;
  steps?: unknown;
};

export type ServiceCatalogCategory = {
  id: number;
  name: string | null;
  nameAr?: string | null;
  nameEn?: string | null;
  type: string | null;
  sortOrder: number;
  serviceCount: number;
  services: ServiceCatalogService[];
};

type ServiceCatalogResponse = {
  ok: boolean;
  categories: ServiceCatalogCategory[];
};

export async function getServiceCatalog(
  branchCode?: string | null,
  options?: { signal?: AbortSignal },
): Promise<ServiceCatalogCategory[]> {
  if (!branchCode?.trim()) throw new Error("BRANCH_REQUIRED");
  const params = new URLSearchParams({ type: "serv" });
  if (branchCode?.trim()) params.set("branchCode", branchCode.trim());

  const response = await fetch(`${buildCasherPublicApiUrl("/api/services/catalog")}?${params.toString()}`, {
    cache: "no-store",
    ...(options?.signal ? { signal: options.signal } : {}),
  });
  const data: ServiceCatalogResponse | null = await response.json().catch(() => null);

  if (!response.ok || !data?.ok || !Array.isArray(data.categories)) {
    throw new Error("Unable to load service catalog");
  }

  return data.categories;
}
