import { describe, expect, it } from "vitest";
import { bestPriceOffer, bookingOffersResponse, giftOffersFor, offerUnitPrice, offersDiscount, type BookingOffer } from "./bookingOffers";

const o = (over: Partial<BookingOffer>): BookingOffer => ({
  id: 1, kind: "PERCENT", serviceId: 9, percent: 20, fixedPrice: null, giftServiceId: null, giftNameAr: null,
  giftListPrice: null, titleAr: "عرض ديسمبر", titleEn: null, endsOn: "2026-12-31", ...over,
});

describe("booking offers", () => {
  it("prices percent and fixed offers like the cashier", () => {
    expect(offerUnitPrice(200, o({}))).toBe(160);
    expect(offerUnitPrice(250, o({ kind: "FIXED_PRICE", percent: null, fixedPrice: 199 }))).toBe(199);
    expect(offerUnitPrice(150, o({ kind: "FIXED_PRICE", percent: null, fixedPrice: 199 }))).toBe(150);
  });
  it("picks the best offer and ignores gifts", () => {
    const list = [o({ id: 1, percent: 10 }), o({ id: 2, percent: 30 }), o({ id: 3, kind: "GIFT", percent: null, giftServiceId: 5 })];
    expect(bestPriceOffer(list, 9, 200)?.id).toBe(2);
    expect(giftOffersFor(list, [9]).map((g) => g.id)).toEqual([3]);
    expect(offersDiscount(list, [{ id: 9, price: 200 }, { id: 4, price: 100 }])).toBe(60);
  });
  it("validates the response strictly", () => {
    expect(bookingOffersResponse.safeParse({ ok: true, offers: [o({})] }).success).toBe(true);
    expect(bookingOffersResponse.safeParse({ ok: true, offers: [{ ...o({}), percent: 0 }] }).success).toBe(false);
  });
});
