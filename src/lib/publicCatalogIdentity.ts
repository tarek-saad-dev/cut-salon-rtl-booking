import { branches } from "@/lib/branches";
import { listPublicBranches } from "@/lib/booking-api/branches";
import { normalizeBranchCode } from "@/lib/booking-api/branch-code";

/** The Casher public catalog is tenant-owned. An enabled public branch identifies the CUT tenant. */
export async function resolvePublicCatalogBranch(signal: AbortSignal): Promise<string | undefined> {
  const list = (await listPublicBranches(signal)).data;
  const allowed = new Set<string>(Object.values(branches).map(branch => branch.code));
  return (Array.isArray(list) ? list : []).map(branch => normalizeBranchCode(branch?.branchCode)).find(code => allowed.has(code));
}
