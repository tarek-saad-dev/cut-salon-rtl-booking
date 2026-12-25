import { describe, expect, it } from "vitest";
import { bestPerkFor, bookingQuoteResponse, perkPrice, quoteMatches, type BookingPerk } from "@/lib/club/bookingQuoteContract";

const perk = (ref: string, serviceId: number, percent: number, expiresAt: string | null = null): BookingPerk => ({
  ref, source: "cut-club-voucher", serviceId, percent, labelAr: "x", labelEn: null, expiresAt,
});

describe("member booking prices", () => {
  it("best perk: highest percent, then soonest expiry", () => {
    expect(bestPerkFor([perk("a", 10, 20), perk("b", 10, 50), perk("c", 11, 90)], 10)?.ref).toBe("b");
    expect(bestPerkFor([perk("a", 10, 20, "2027-02-01"), perk("b", 10, 20, "2027-01-10")], 10)?.ref).toBe("b");
    expect(bestPerkFor([perk("a", 11, 20)], 10)).toBeNull();
  });
  it("card price uses the server's rounding", () => {
    expect(perkPrice(200, perk("a", 10, 20))).toEqual({ list: 200, pay: 160, showStrike: true });
    expect(perkPrice(185, perk("a", 10, 25))).toEqual({ list: 185, pay: 139, showStrike: true });
    expect(perkPrice(200, null)).toEqual({ list: 200, pay: 200, showStrike: false });
    expect(perkPrice(200, perk("a", 10, 100)).pay).toBe(0);
  });
  it("quote matches the selection as a set, ignoring gifts", () => {
    const q = bookingQuoteResponse.parse({
      ok: true, engine: "booking-pricing@1", perks: [], subtotal: 300, discount: 40, total: 260,
      lines: [
        { serviceId: 11, nameAr: null, listTotal: 100, finalTotal: 100, gift: false, benefits: [], alternatives: [] },
        { serviceId: 10, nameAr: null, listTotal: 200, finalTotal: 160, gift: false, benefits: [{ ref: "v", source: "cut-club-voucher", kind: "LINE_PERCENT", labelAr: "x", labelEn: null, amount: 40, percent: 20 }], alternatives: [] },
        { serviceId: 90, nameAr: null, listTotal: 50, finalTotal: 0, gift: true, benefits: [], alternatives: [] },
      ],
    });
    expect(quoteMatches(q, [10, 11])).toBe(true);
    expect(quoteMatches(q, [10])).toBe(false);
    expect(quoteMatches(null, [10])).toBe(false);
  });
  it("rejects an upstream shape with extra fields", () => {
    expect(bookingQuoteResponse.safeParse({ ok: true, engine: "x", perks: [], subtotal: 0, discount: 0, total: 0, lines: [], inventoryId: 1 }).success).toBe(false);
  });
});
