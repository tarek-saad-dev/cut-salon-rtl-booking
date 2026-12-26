/**
 * Booking hints for a signed-in CUT CLUB member (batch 6, 2026-12-26):
 * rebook the last visit in one tap, and a reminder of vouchers that end soon.
 * Pure helpers here; the BFF route and the page use them.
 */
import { z } from "zod";
import type { BookingService, PublicBarber } from "@/lib/booking-api/types";

const id = z.number().int().positive();
export const memberBookingHintsResponse = z.object({
  ok: z.literal(true),
  lastVisit: z.object({
    visitDate: z.string().max(10),
    branchCode: z.string().max(40).nullable(),
    empId: id.nullable(),
    serviceIds: z.array(id).max(8),
  }).strict().nullable(),
  expiringVouchers: z.array(z.object({
    id: z.string().regex(/^\d{1,12}$/),
    title: z.string().max(80),
    serviceId: id,
    expiresAt: z.string().max(40),
    daysLeft: z.number().int().min(0).max(31),
  }).strict()).max(5),
  /** The member's coin tier multiplier from the cashier (Silver 1.1, Gold 1.2, VIP 1.3). */
  coinMultiplier: z.number().min(1).max(3).optional(),
}).strict();
export type MemberBookingHints = z.infer<typeof memberBookingHintsResponse>;
export type MemberLastVisit = NonNullable<MemberBookingHints["lastVisit"]>;
export type MemberExpiringVoucher = MemberBookingHints["expiringVouchers"][number];

export type RebookPlan = Readonly<{
  serviceIds: number[];
  serviceNames: string[];
  barber: PublicBarber | null;
  branchCode: string | null;
  branchName: string | null;
}>;

const serviceName = (s: BookingService, ar: boolean) =>
  (ar ? s.nameAr || s.nameEn : s.nameEn || s.nameAr) || s.name;

/**
 * Turn the last visit into what the booking page can actually book today:
 * only services still on the online list, the same barber only if they are still
 * bookable and do all of those services, and a branch that is still open online.
 * Returns null when nothing of the visit can be booked again.
 */
export function planRebook(
  visit: MemberLastVisit | null | undefined,
  catalog: { services: readonly BookingService[]; barbers: readonly PublicBarber[]; branches: readonly { branchCode: string; branchName?: string | null }[] },
  ar = true,
): RebookPlan | null {
  if (!visit) return null;
  const byId = new Map(catalog.services.map((s) => [s.id, s] as const));
  const services = visit.serviceIds.map((sid) => byId.get(sid)).filter((s): s is BookingService => !!s && s.isBookableOnline !== false);
  if (services.length === 0) return null;
  const ids = services.map((s) => s.id);
  const sameCode = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && a.toUpperCase() === b.toUpperCase();
  const openBranch = catalog.branches.find((b) => sameCode(b.branchCode, visit.branchCode)) ?? null;

  let barber = visit.empId ? catalog.barbers.find((b) => b.id === visit.empId && b.isBookableOnline !== false) ?? null : null;
  if (barber?.serviceIds?.length && !ids.every((sid) => barber!.serviceIds!.includes(sid))) barber = null;

  let branchCode: string | null = null;
  if (barber) {
    const codes = (barber.branches ?? []).map((b) => b.branchCode);
    branchCode = codes.find((c) => sameCode(c, openBranch?.branchCode)) ?? (codes.length === 1 ? codes[0] : null);
  } else {
    branchCode = openBranch?.branchCode ?? null;
  }
  if (!barber && !branchCode) return null;
  const branch = catalog.branches.find((b) => sameCode(b.branchCode, branchCode));
  return {
    serviceIds: ids,
    serviceNames: services.map((s) => serviceName(s, ar)),
    barber,
    branchCode,
    branchName: branch ? branch.branchName || branch.branchCode : null,
  };
}

/**
 * Coins a paid visit earns, the cashier's own rule (sp_Loyalty_EarnPointsFromSale, read
 * 2026-12-26): one coin per full 10 EGP of the invoice total, times the customer's tier
 * multiplier, rounded down both times. A visitor or a member without a tier earns at x1.
 */
export function expectedCoins(payableTotal: number, multiplier = 1): number {
  if (!Number.isFinite(payableTotal) || payableTotal <= 0) return 0;
  const m = Number.isFinite(multiplier) && multiplier >= 1 && multiplier <= 3 ? multiplier : 1;
  const base = Math.floor(Math.round(payableTotal * 100) / 1000);
  return Math.floor(Math.round(base * m * 100) / 100);
}

/** "today", "tomorrow", "in 2 days" … for a voucher that ends soon. */
export function voucherEndsLabel(daysLeft: number, ar = true): string {
  if (ar) {
    if (daysLeft <= 0) return "بتخلص النهارده";
    if (daysLeft === 1) return "بتخلص بكرة";
    if (daysLeft === 2) return "بتخلص بعد يومين";
    return `بتخلص بعد ${daysLeft} ${daysLeft <= 10 ? "أيام" : "يوم"}`;
  }
  if (daysLeft <= 0) return "ends today";
  if (daysLeft === 1) return "ends tomorrow";
  return `ends in ${daysLeft} days`;
}

let cached: Promise<MemberBookingHints | null> | null = null;
/** One read per page load; a guest's answer comes from the website alone. */
export function loadMemberBookingHints(): Promise<MemberBookingHints | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  cached ??= fetch("/api/club/booking/hints", { credentials: "same-origin", cache: "no-store" })
    .then((r) => r.json())
    .then((j) => {
      const p = memberBookingHintsResponse.safeParse(j);
      return p.success ? p.data : null;
    })
    .catch(() => null);
  return cached;
}
export function resetMemberBookingHintsForTest() { cached = null; }
