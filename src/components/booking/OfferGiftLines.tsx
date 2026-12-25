"use client";

import { Gift } from "lucide-react";
import { useMemberPricing } from "@/context/MemberPricingContext";
import { giftOffersFor } from "@/lib/booking/bookingOffers";

/** Gifts the selection earns from this month's offers, listed on the receipt. */
export default function OfferGiftLines({ serviceIds, formatPrice }: { serviceIds: readonly number[]; formatPrice: (n: number) => string }) {
  const { offers } = useMemberPricing();
  const gifts = giftOffersFor(offers, serviceIds);
  if (gifts.length === 0) return null;
  return (
    <ul className="mt-2.5 space-y-2" data-offer-gifts>
      {gifts.map((g) => (
        <li key={g.id} className="flex items-start justify-between gap-3">
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 font-semibold text-[#1f5e33]">
              <Gift className="h-3.5 w-3.5" aria-hidden="true" />
              {`هدية: ${g.giftNameAr ?? "خدمة مجانية"}`}
            </span>
            <span className="block text-[12px] font-normal text-[var(--booking-text-secondary)]">{g.titleAr}</span>
          </span>
          <span className="shrink-0 text-end tabular-nums">
            {g.giftListPrice ? <span className="me-1.5 text-[var(--booking-text-muted)] line-through">{formatPrice(g.giftListPrice)}</span> : null}
            <span className="font-bold text-[#1f5e33]">مجانًا</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
