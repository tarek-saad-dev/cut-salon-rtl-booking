import type { BookingService } from "@/lib/booking-api";
import { isCoreService, normalizeName, isServiceVisible } from "@/lib/bookingServiceGroups";
import { normalizeBookingRecommendationRank } from "./recommendation-rank";

const ordinary = ["hair cut", "haircut", "basic cut"];
const hair = [...ordinary, "advanced cut", "fade cut", "detailed cut", "detail cut"];
const beard = ["beard styling and fade", "beard styling", "beard"];
const combo = ["haircut and beard", "hair and beard", "hair cut and beard"];
const facial = ["face mask", "hot / cold towel", "hot towel", "cold towel", "basic skin care"];
const finishing = ["hair styling", "hair oil treatment"];
const exact = (service: BookingService, names: readonly string[]) =>
  [service.nameEn, service.name].some(label => typeof label === "string" && names.includes(normalizeName(label)));
const eligible = (service: BookingService) => service.isBookableOnline === true &&
  Number.isSafeInteger(service.id) && service.id > 0 && isServiceVisible(service) &&
  Number.isFinite(service.price) && service.price > 0 &&
  Number.isSafeInteger(service.durationMinutes) && service.durationMinutes > 0;

export interface VisitRecommendations {
  replacements: BookingService[];
  addons: BookingService[];
}

/**
 * Optional suggestions only. Use existing eligible catalog records; never
 * invent packages, infer a popularity claim, or select/price a service.
 * Explicit replacement is reserved for the existing single-core contract.
 */
export function getVisitRecommendations(catalog: readonly BookingService[], selectedIds: readonly number[], allowed: (serviceId: number, kind: "replacement" | "addon") => boolean = () => true): VisitRecommendations {
  const empty = { replacements: [], addons: [] };
  if (!selectedIds.length || new Set(selectedIds).size !== selectedIds.length) return empty;
  const counts = new Map<number, number>();
  for (const service of catalog) counts.set(service.id, (counts.get(service.id) ?? 0) + 1);
  const usable = catalog.filter(s => eligible(s) && counts.get(s.id) === 1);
  const selected = selectedIds.map(id => usable.find(s => s.id === id));
  if (selected.some(s => !s)) return empty;
  const chosen = selected as BookingService[];
  const primary = chosen.filter(isCoreService);
  if (primary.length !== 1) return empty;
  const main = primary[0];
  const hasHair = exact(main, hair);
  const hasBeard = exact(main, beard);
  const hasCombo = exact(main, combo);
  if (!hasHair && !hasBeard && !hasCombo) return empty;

  const candidates = usable.filter(s => !selectedIds.includes(s.id));
  // Multiple records matching the same upgrade name are ambiguous. Only
  // recommend a replacement if exactly one existing core service matches.
  const uniqueCore = (names: readonly string[]) => {
    const matches = candidates.filter(s => isCoreService(s) && exact(s, names));
    return matches.length === 1 ? matches[0] : null;
  };
  const replacements: BookingService[] = [];
  if (exact(main, ordinary)) {
    const advanced = uniqueCore(["advanced cut"]);
    if (advanced && allowed(advanced.id, "replacement")) replacements.push(advanced);
  }
  // Existing hair+beard combination is a replacement, not another core.
  // Do not imply that two unrelated services form a discounted package.
  if (exact(main, ordinary) || hasBeard) {
    const combined = uniqueCore(combo);
    if (combined && allowed(combined.id, "replacement") && !chosen.some(s => s.id !== main.id && exact(s, beard))) replacements.push(combined);
  }

  const names = hasHair || hasCombo ? [...finishing, ...facial] : facial;
  const pickedKinds = new Set(chosen.flatMap(s => names.filter(name => exact(s, [name]))));
  const matches = new Map<string, BookingService[]>();
  for (const s of candidates) {
    if (isCoreService(s) || s.isPackage || s.durationMinutes > 30 || s.price > main.price || !allowed(s.id, "addon")) continue;
    const possible = names.filter(name => exact(s, [name]));
    if (possible.length !== 1 || pickedKinds.has(possible[0])) continue;
    const kind = possible[0];
    matches.set(kind, [...(matches.get(kind) ?? []), s]);
  }
  const addons = names.flatMap(name => {
    const found = matches.get(name);
    return found?.length === 1 ? found : [];
  }).sort((a,b) => (normalizeBookingRecommendationRank(a.bookingRecommendationRank) ?? Infinity) -
      (normalizeBookingRecommendationRank(b.bookingRecommendationRank) ?? Infinity) ||
      names.findIndex(name => exact(a,[name])) - names.findIndex(name => exact(b,[name])) || a.id-b.id
  ).slice(0, 2);
  return { replacements: replacements.slice(0, 2), addons };
}
