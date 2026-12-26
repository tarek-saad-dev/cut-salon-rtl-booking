"use client";
/**
 * Booking page hints for a signed-in CUT CLUB member (batch 6, 2026-12-26):
 * - RebookCard: the last visit again in one tap (same services, barber, branch).
 * - VoucherEndingNote: vouchers that end within 7 days, with a tap to add that service.
 * A guest sees nothing; a slow or failed read shows nothing and never blocks booking.
 */
import { useEffect, useState } from "react";
import { Coins, RotateCcw, Ticket } from "lucide-react";
import { usePayableTotal } from "@/components/booking/BookingPromoPrice";
import type { BookingService, PublicBarber } from "@/lib/booking-api/types";
import {
  expectedCoins, loadMemberBookingHints, planRebook, voucherEndsLabel,
  type MemberBookingHints, type RebookPlan,
} from "@/lib/booking/memberHints";

export function useMemberBookingHints(): MemberBookingHints | null {
  const [hints, setHints] = useState<MemberBookingHints | null>(null);
  useEffect(() => {
    let alive = true;
    loadMemberBookingHints().then((h) => { if (alive) setHints(h); });
    return () => { alive = false; };
  }, []);
  return hints;
}

export function RebookCard({
  ar, hints, services, barbers, branches, onRebook,
}: {
  ar: boolean;
  hints: MemberBookingHints | null;
  services: readonly BookingService[];
  barbers: readonly PublicBarber[];
  branches: readonly { branchCode: string; branchName?: string | null }[];
  onRebook: (plan: RebookPlan) => void;
}) {
  const plan = planRebook(hints?.lastVisit, { services, barbers, branches }, ar);
  if (!plan) return null;
  const barberName = plan.barber ? plan.barber.nameAr || plan.barber.nameEn || plan.barber.name : null;
  const where = [barberName ? (ar ? `مع ${barberName}` : `with ${barberName}`) : null, plan.branchName ? (ar ? `في ${plan.branchName}` : `at ${plan.branchName}`) : null]
    .filter(Boolean).join(ar ? " " : " ");
  return (
    <button
      type="button"
      data-rebook-last-visit
      onClick={() => onRebook(plan)}
      className="mb-3 flex w-full items-center gap-3 rounded-2xl border border-cut-burgundy/25 bg-cut-warm-paper px-3 py-3 text-start transition hover:border-cut-burgundy/50 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cut-burgundy md:px-4 md:py-4"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cut-burgundy text-white">
        <RotateCcw className="h-5 w-5" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-black text-cut-black">{ar ? "احجز زي آخر مرة" : "Book the same again"}</span>
        <span className="mt-0.5 block truncate text-[13px] font-semibold text-cut-black/75">
          {plan.serviceNames.join(ar ? " + " : " + ")}{where ? ` · ${where}` : ""}
        </span>
      </span>
      <span className="shrink-0 rounded-full bg-cut-black px-3 py-1.5 text-xs font-black text-white">{ar ? "اختار الميعاد" : "Pick a time"}</span>
    </button>
  );
}

export function VoucherEndingNote({
  ar, hints, services, selectedIds, onAdd,
}: {
  ar: boolean;
  hints: MemberBookingHints | null;
  services: readonly BookingService[];
  selectedIds?: readonly number[];
  onAdd?: (serviceId: number) => void;
}) {
  const known = new Set(services.map((s) => s.id));
  const list = (hints?.expiringVouchers ?? []).filter((v) => known.has(v.serviceId)).slice(0, 2);
  if (list.length === 0) return null;
  return (
    <div data-voucher-ending className="mb-3 space-y-2">
      {list.map((v) => {
        const picked = selectedIds?.includes(v.serviceId) ?? false;
        return (
          <div key={v.id} className="flex items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5">
            <Ticket className="h-5 w-5 shrink-0 text-amber-800" strokeWidth={2} />
            <p className="min-w-0 flex-1 text-[13px] font-semibold leading-5 text-amber-950">
              {ar ? `قسيمتك «${v.title}» ${voucherEndsLabel(v.daysLeft, true)}. احجز قبلها وهتتخصم لوحدها.` : `Your voucher "${v.title}" ${voucherEndsLabel(v.daysLeft, false)}. Book before then and it applies by itself.`}
            </p>
            {onAdd && !picked ? (
              <button
                type="button"
                onClick={() => onAdd(v.serviceId)}
                className="shrink-0 rounded-full bg-amber-900 px-3 py-1.5 text-xs font-black text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-900"
              >
                {ar ? "ضيف الخدمة" : "Add service"}
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

/**
 * "You'll earn about N coins" under the booking total, by the cashier's own rule.
 * Members use their tier multiplier; everyone else earns at x1.
 */
export function ExpectedCoinsLine({
  ar, amount, memberTotal = true, hints,
}: {
  ar: boolean;
  amount: number;
  memberTotal?: boolean;
  hints: MemberBookingHints | null;
}) {
  const pay = usePayableTotal(amount, memberTotal);
  const coins = expectedCoins(pay, hints?.coinMultiplier ?? 1);
  if (coins <= 0) return null;
  return (
    <span data-expected-coins={coins} className="mt-1 flex items-center justify-end gap-1.5 text-[12.5px] font-bold text-[#6b4a0c]">
      <Coins className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      {ar ? `هتكسب حوالي ${coins} كوينز في CUT CLUB من الزيارة دي` : `You'll earn about ${coins} CUT CLUB coins from this visit`}
    </span>
  );
}
