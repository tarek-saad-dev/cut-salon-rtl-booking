/** Public recommendation rank is an explicit admin preference, never a sales count. */
export function normalizeBookingRecommendationRank(value: unknown): number | undefined {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : undefined;
}
