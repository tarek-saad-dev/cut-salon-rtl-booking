"use client";

/**
 * Booking price with any discount the customer has: their own CUT CLUB voucher
 * on this service (member pricing), or a branch display promo. The original
 * price shows struck through beside what they pay.
 * Usage: <BookingPromoPrice amount={service.price} serviceId={service.id} formatPrice={format.price} />
 * Totals: <BookingPromoPrice amount={total} memberTotal formatPrice={format.price} />
 */
import { applyBookingPricePromo } from "@/lib/booking/bookingPricePromo";
import { useBookingPricePromo } from "@/context/BookingPricePromoContext";
import { useMemberPricing } from "@/context/MemberPricingContext";
import { Ticket } from "lucide-react";
import { bestPerkFor, perkPrice } from "@/lib/club/bookingQuoteContract";

type BookingPromoPriceProps = {
  amount: number;
  formatPrice: (n: number) => string;
  /** Service this price belongs to: shows the member's voucher on it. */
  serviceId?: number | string | null;
  /** Cart total: shows the member's quoted total when it matches this amount. */
  memberTotal?: boolean;
  /** Show the voucher name under the price. */
  showLabel?: boolean;
  className?: string;
  strikeClassName?: string;
  payClassName?: string;
};

export default function BookingPromoPrice({
  amount,
  formatPrice,
  serviceId,
  memberTotal = false,
  showLabel = true,
  className = "inline-flex items-baseline gap-1.5 tabular-nums",
  strikeClassName = "text-[var(--booking-text-muted)] line-through font-medium",
  payClassName = "font-bold text-[var(--booking-text)]",
}: BookingPromoPriceProps) {
  const promo = useBookingPricePromo();
  const member = useMemberPricing();

  const sid = serviceId == null ? NaN : Number(serviceId);
  const usable = member.excludedRefs.length ? member.perks.filter((p) => !member.excludedRefs.includes(p.ref)) : member.perks;
  const perk = Number.isSafeInteger(sid) && sid > 0 ? bestPerkFor(usable, sid) : null;
  const totalQuote = memberTotal && member.quote && member.quote.subtotal === Math.round(amount) && member.quote.discount > 0
    ? member.quote : null;

  if (perk || totalQuote) {
    const view = totalQuote
      ? { list: totalQuote.subtotal, pay: totalQuote.total, showStrike: true }
      : perkPrice(amount, perk);
    if (view.showStrike) {
      return (
        <span className="inline-flex flex-col items-end gap-0.5" data-member-price={perk ? perk.ref : "total"}>
          <span className={className}>
            <span className={strikeClassName}>{formatPrice(view.list)}</span>
            <span className="font-black text-[#9a6b12]">{formatPrice(view.pay)}</span>
          </span>
          {showLabel && perk ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#f6e3b4] px-2 py-0.5 text-[10.5px] font-bold text-[#6b4a0c]">
              <Ticket className="h-3 w-3" aria-hidden="true" />
              {perk.percent === 100 ? "قسيمتك: مجانًا" : `قسيمتك ${perk.percent}%`}
            </span>
          ) : null}
          {totalQuote ? (
            <span className="text-[10.5px] font-bold text-[#6b4a0c]">وفّرت {formatPrice(totalQuote.discount)}</span>
          ) : null}
        </span>
      );
    }
  }

  const { list, pay, showStrike } = applyBookingPricePromo(amount, promo);
  if (!showStrike) {
    return <span className={payClassName}>{formatPrice(list)}</span>;
  }
  return (
    <span className={className} data-booking-price-promo={promo?.id ?? "active"}>
      <span className={strikeClassName}>{formatPrice(list)}</span>
      <span className={payClassName}>{formatPrice(pay)}</span>
    </span>
  );
}
