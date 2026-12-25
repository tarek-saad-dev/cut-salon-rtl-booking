import { z } from "zod";

/** Monthly offers and gifts from the cashier (GET /api/public/booking/offers). */
export const bookingOffer = z.object({
  id: z.number().int().positive(),
  kind: z.enum(["PERCENT", "FIXED_PRICE", "GIFT"]),
  serviceId: z.number().int().positive(),
  percent: z.number().int().min(1).max(100).nullable(),
  fixedPrice: z.number().min(0).nullable(),
  giftServiceId: z.number().int().positive().nullable(),
  giftNameAr: z.string().max(80).nullable(),
  giftListPrice: z.number().min(0).nullable(),
  titleAr: z.string().min(1).max(80),
  titleEn: z.string().max(80).nullable(),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type BookingOffer = z.infer<typeof bookingOffer>;

export const bookingOffersResponse = z.object({ ok: z.literal(true), offers: z.array(bookingOffer).max(50) });

/** Price the customer pays for one unit with this offer (whole pounds, same rounding as the cashier engine). */
export function offerUnitPrice(listPrice: number, offer: BookingOffer): number {
  const list = Math.max(0, Math.round(listPrice));
  if (offer.kind === "PERCENT" && offer.percent) return Math.max(0, list - Math.round((list * offer.percent) / 100));
  if (offer.kind === "FIXED_PRICE" && offer.fixedPrice != null) return Math.min(list, Math.round(offer.fixedPrice));
  return list;
}

/** Best price offer for a service (most money off), or null. Gifts are separate. */
export function bestPriceOffer(offers: readonly BookingOffer[], serviceId: number, listPrice: number): BookingOffer | null {
  let best: BookingOffer | null = null;
  let bestPay = Math.round(listPrice);
  for (const o of offers) {
    if (o.serviceId !== serviceId || o.kind === "GIFT") continue;
    const pay = offerUnitPrice(listPrice, o);
    if (pay < bestPay) { best = o; bestPay = pay; }
  }
  return best;
}

export function giftOffersFor(offers: readonly BookingOffer[], serviceIds: readonly number[]): BookingOffer[] {
  const set = new Set(serviceIds);
  return offers.filter((o) => o.kind === "GIFT" && set.has(o.serviceId) && o.giftServiceId != null);
}

/** Total EGP off a selection from price offers. */
export function offersDiscount(offers: readonly BookingOffer[], lines: readonly { id: number; price: number }[]): number {
  let off = 0;
  for (const l of lines) {
    const o = bestPriceOffer(offers, l.id, l.price);
    if (o) off += Math.round(l.price) - offerUnitPrice(l.price, o);
  }
  return off;
}
