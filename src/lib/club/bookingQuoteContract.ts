import { z } from "zod";

/**
 * Member booking price contract (casher /api/public/cut-club/booking/quote|reserve).
 * Plain module: shared by the BFF routes and the booking screens, testable without a server.
 */
const benefit = z.object({
  ref: z.string().max(80), source: z.string().max(40), kind: z.enum(["LINE_PERCENT", "LINE_FIXED_PRICE", "GIFT_LINE", "CART_PERCENT"]),
  labelAr: z.string().max(200), labelEn: z.string().max(200).nullable(), amount: z.number().int().nonnegative(), percent: z.number().nullable(),
}).strict();
const alternative = z.object({ ref: z.string().max(80), source: z.string().max(40), labelAr: z.string().max(200), amount: z.number().int().nonnegative() }).strict();
const line = z.object({
  serviceId: z.number().int().positive(), nameAr: z.string().max(200).nullable(),
  listTotal: z.number().int().nonnegative(), finalTotal: z.number().int().nonnegative(), gift: z.boolean(),
  benefits: z.array(benefit).max(10), alternatives: z.array(alternative).max(20),
}).strict();
const perk = z.object({
  ref: z.string().max(80), source: z.string().max(40), serviceId: z.number().int().positive().nullable(), percent: z.number().nullable(),
  labelAr: z.string().max(200), labelEn: z.string().max(200).nullable(), expiresAt: z.string().max(40).nullable(),
}).strict();
export const bookingQuoteResponse = z.object({
  ok: z.literal(true), engine: z.string().max(40),
  perks: z.array(perk).max(50),
  subtotal: z.number().int().nonnegative(), discount: z.number().int().nonnegative(), total: z.number().int().nonnegative(),
  lines: z.array(line).max(20),
}).strict();
export type BookingQuote = z.infer<typeof bookingQuoteResponse>;
export type BookingPerk = BookingQuote["perks"][number];

/** Best perk the member has for one service (highest percent, then soonest expiry). */
export function bestPerkFor(perks: readonly BookingPerk[], serviceId: number): BookingPerk | null {
  let best: BookingPerk | null = null;
  for (const p of perks) {
    if (p.serviceId !== serviceId || p.percent === null || p.percent <= 0) continue;
    if (!best || (p.percent > (best.percent ?? 0)) ||
      (p.percent === best.percent && (p.expiresAt ?? "9") < (best.expiresAt ?? "9"))) best = p;
  }
  return best;
}

/** Display price for a service card, same rounding as the server engine (whole pounds, half up). */
export function perkPrice(listPrice: number, perk: BookingPerk | null): { list: number; pay: number; showStrike: boolean } {
  const list = Number.isFinite(listPrice) ? Math.max(0, Math.round(listPrice)) : 0;
  if (!perk || perk.percent === null || list <= 0) return { list, pay: list, showStrike: false };
  const off = Math.min(list, Math.max(0, Math.round((list * perk.percent) / 100)));
  return { list, pay: list - off, showStrike: off > 0 };
}

/** The quote matches the current selection (same services, same order-insensitive set). */
export function quoteMatches(quote: BookingQuote | null, serviceIds: readonly number[]): boolean {
  if (!quote) return false;
  const a = quote.lines.filter((l) => !l.gift).map((l) => l.serviceId).sort((x, y) => x - y);
  const b = [...serviceIds].sort((x, y) => x - y);
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
