import { describe, expect, it } from "vitest";
import {
  bookingOffersAndEventsResponse, eventAppliesAt, eventLine, eventSlotBadge, offersAtVisit, offersDiscount, slotVisitTime, visitIso,
  type BookingEvent,
} from "../bookingOffers";

const halfTue: BookingEvent = {
  id: 7, kind: "PERCENT", serviceId: null, percent: 50, fixedPrice: null, titleAr: "نص السعر", titleEn: null,
  days: [2], startMinute: 720, endMinute: 960, startsOn: "2026-12-01", endsOn: "2027-01-31",
};

describe("booking offer events on the page", () => {
  it("reads a slot's visit day and minute, after midnight on the next day", () => {
    expect(slotVisitTime({ time: "14:30" }, "2026-12-29")).toEqual({ ymd: "2026-12-29", minute: 870 });
    expect(slotVisitTime({ time: "00:30", dayOffset: 1 }, "2026-12-29")).toEqual({ ymd: "2026-12-30", minute: 30 });
    expect(slotVisitTime({ time: "13:00", date: "2026-12-31" }, null)).toEqual({ ymd: "2026-12-31", minute: 780 });
    expect(slotVisitTime({ time: "x" }, "2026-12-29")).toBeNull();
  });

  it("applies on the weekday inside the window, end exclusive", () => {
    expect(eventAppliesAt(halfTue, { ymd: "2026-12-29", minute: 840 })).toBe(true);
    expect(eventAppliesAt(halfTue, { ymd: "2026-12-29", minute: 960 })).toBe(false);
    expect(eventAppliesAt(halfTue, { ymd: "2026-12-30", minute: 840 })).toBe(false);
    expect(eventAppliesAt(halfTue, { ymd: "2027-02-02", minute: 840 })).toBe(false);
  });

  it("marks slots inside the event", () => {
    expect(eventSlotBadge([halfTue], { ymd: "2026-12-29", minute: 840 }, [9])).toBe("½ السعر");
    expect(eventSlotBadge([{ ...halfTue, percent: 30 }], { ymd: "2026-12-29", minute: 840 }, [9])).toBe("-30%");
    expect(eventSlotBadge([halfTue], { ymd: "2026-12-29", minute: 1000 }, [9])).toBeNull();
    expect(eventSlotBadge([{ ...halfTue, serviceId: 4 }], { ymd: "2026-12-29", minute: 840 }, [9])).toBeNull();
  });

  it("prices every picked service at the chosen slot, and nothing elsewhere", () => {
    const lines = [{ id: 9, price: 200 }, { id: 12, price: 100 }];
    expect(offersDiscount(offersAtVisit([], [halfTue], { ymd: "2026-12-29", minute: 840 }, [9, 12]), lines)).toBe(150);
    expect(offersDiscount(offersAtVisit([], [halfTue], { ymd: "2026-12-30", minute: 840 }, [9, 12]), lines)).toBe(0);
    expect(offersDiscount(offersAtVisit([], [halfTue], null, [9, 12]), lines)).toBe(0);
  });

  it("turns a Cairo visit time into the right instant, winter and summer", () => {
    expect(visitIso({ ymd: "2026-12-29", minute: 840 })).toBe("2026-12-29T12:00:00.000Z");
    expect(visitIso({ ymd: "2026-07-15", minute: 840 })).toBe("2026-07-15T11:00:00.000Z");
  });

  it("reads an older answer without events, and says the event in words", () => {
    const p = bookingOffersAndEventsResponse.safeParse({ ok: true, offers: [] });
    expect(p.success && p.data.events).toEqual([]);
    expect(eventLine(halfTue)).toBe("نص السعر · التلات من 12 الضهر لـ 4 الضهر");
  });
});
