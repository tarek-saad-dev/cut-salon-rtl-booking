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

/**
 * Events (owner request 2026-12-27): an offer on chosen weekdays and/or a time of day,
 * or on every service ("half price Tuesday 12 to 4"). The cashier sends them with
 * the offers; the page decides per slot, and the cashier engine decides again at the visit.
 */
export const bookingEvent = z.object({
  id: z.number().int().positive(),
  kind: z.enum(["PERCENT", "FIXED_PRICE"]),
  serviceId: z.number().int().positive().nullable(),
  percent: z.number().int().min(1).max(100).nullable(),
  fixedPrice: z.number().min(0).nullable(),
  titleAr: z.string().min(1).max(80),
  titleEn: z.string().max(80).nullable(),
  days: z.array(z.number().int().min(0).max(6)).max(7),
  startMinute: z.number().int().min(0).max(1439).nullable(),
  endMinute: z.number().int().min(1).max(1440).nullable(),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type BookingEvent = z.infer<typeof bookingEvent>;
export const bookingOffersAndEventsResponse = bookingOffersResponse.extend({
  events: z.array(bookingEvent).max(20).optional().default([]),
});

/** A visit's Cairo calendar day and minute of the day. */
export type VisitTime = { ymd: string; minute: number };

export function addDaysYmd(ymd: string, days: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

/** Visit time of a slot: its business date (+1 day after midnight) and its HH:MM. */
export function slotVisitTime(slot: { time: string; dayOffset?: number | null; date?: string | null; businessDate?: string | null }, businessDate: string | null): VisitTime | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(slot.time || "");
  if (!m) return null;
  const minute = Number(m[1]) * 60 + Number(m[2]);
  if (minute < 0 || minute >= 1440) return null;
  const ymdRe = /^\d{4}-\d{2}-\d{2}$/;
  // A cross-branch slot carries its calendar date already; otherwise business date + day offset.
  if (!slot.businessDate && slot.date && ymdRe.test(slot.date)) return { ymd: slot.date, minute };
  const base = slot.businessDate && ymdRe.test(slot.businessDate) ? slot.businessDate : businessDate;
  if (!base || !ymdRe.test(base)) return null;
  const ymd = slot.dayOffset ? addDaysYmd(base, slot.dayOffset) : base;
  return { ymd, minute };
}

export function eventAppliesAt(e: BookingEvent, v: VisitTime): boolean {
  if (v.ymd < e.startsOn || v.ymd > e.endsOn) return false;
  if (e.days.length && e.days.length < 7) {
    const [y, mo, d] = v.ymd.split("-").map(Number);
    if (!e.days.includes(new Date(Date.UTC(y, mo - 1, d)).getUTCDay())) return false;
  }
  if (e.startMinute != null && e.endMinute != null && (v.minute < e.startMinute || v.minute >= e.endMinute)) return false;
  return true;
}

/** Events running at this visit time that touch at least one of the services. */
export function eventsFor(events: readonly BookingEvent[], v: VisitTime | null, serviceIds: readonly number[]): BookingEvent[] {
  if (!v) return [];
  return events.filter((e) => eventAppliesAt(e, v) && (e.serviceId == null || serviceIds.includes(e.serviceId)));
}

/** Short label for a slot inside an event: «½ السعر» for 50%, «-30%» otherwise. */
export function eventSlotBadge(events: readonly BookingEvent[], v: VisitTime | null, serviceIds: readonly number[], ar = true): string | null {
  const best = eventsFor(events, v, serviceIds).filter((e) => e.kind === "PERCENT" && e.percent)
    .sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0))[0];
  if (!best?.percent) return eventsFor(events, v, serviceIds).length ? (ar ? "عرض" : "Offer") : null;
  if (best.percent === 50) return ar ? "½ السعر" : "½ price";
  if (best.percent === 100) return ar ? "مجانًا" : "Free";
  return `-${best.percent}%`;
}

/** Offers that count at this visit time: today's plain offers plus each running event, one per service. */
export function offersAtVisit(offers: readonly BookingOffer[], events: readonly BookingEvent[], v: VisitTime | null, serviceIds: readonly number[]): BookingOffer[] {
  const out: BookingOffer[] = [...offers];
  for (const e of eventsFor(events, v, serviceIds)) {
    const targets = e.serviceId == null ? serviceIds : [e.serviceId];
    for (const sid of targets) {
      out.push({
        id: e.id, kind: e.kind, serviceId: sid, percent: e.percent, fixedPrice: e.fixedPrice,
        giftServiceId: null, giftNameAr: null, giftListPrice: null, titleAr: e.titleAr, titleEn: e.titleEn, endsOn: e.endsOn,
      });
    }
  }
  return out;
}

/** Cairo time of a visit as an instant (for the member quote), handling summer time. */
export function visitIso(v: VisitTime): string {
  const [y, m, d] = v.ymd.split("-").map(Number);
  const wall = Date.UTC(y, m - 1, d, Math.floor(v.minute / 60), v.minute % 60);
  let guess = wall - 2 * 3600_000;
  for (let i = 0; i < 2; i++) {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(guess));
    const g = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    const seen = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"));
    guess += wall - seen;
  }
  return new Date(guess).toISOString();
}

type OffersPayload = { offers: BookingOffer[]; events: BookingEvent[] };
const loaded = new Map<string, Promise<OffersPayload>>();
/** One read of a branch's offers and events per page; never throws. */
export function loadBranchOffers(baseUrl: string, branchCode: string): Promise<OffersPayload> {
  const key = baseUrl + "|" + branchCode.toUpperCase();
  let p = loaded.get(key);
  if (!p) {
    p = fetch(`${baseUrl}/api/public/booking/offers?branchCode=${encodeURIComponent(branchCode)}`, { credentials: "omit" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const parsed = bookingOffersAndEventsResponse.safeParse(j);
        return parsed.success ? { offers: parsed.data.offers, events: parsed.data.events } : { offers: [], events: [] };
      })
      .catch(() => ({ offers: [], events: [] }));
    loaded.set(key, p);
  }
  return p;
}
export function resetBranchOffersForTest() { loaded.clear(); }

const DAY_AR = ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"];
const DAY_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function clockText(m: number, ar: boolean): string {
  const h = Math.floor(m / 60) % 24, mm = m % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const t = `${h12}${mm ? ":" + String(mm).padStart(2, "0") : ""}`;
  if (!ar) return `${t} ${h < 12 ? "AM" : "PM"}`;
  return `${t} ${h < 12 ? "الصبح" : h < 17 ? "الضهر" : "بالليل"}`;
}
/** "نص السعر على كل الخدمات · التلات من 12 الضهر لـ 4 الضهر" for the services step. */
export function eventLine(e: BookingEvent, ar = true): string {
  const title = (ar ? e.titleAr : e.titleEn || e.titleAr).trim();
  const order = [6, 0, 1, 2, 3, 4, 5];
  const days = e.days.length && e.days.length < 7 ? order.filter((d) => e.days.includes(d)).map((d) => (ar ? DAY_AR[d] : DAY_EN[d])).join(ar ? " و" : ", ") : "";
  const time = e.startMinute != null && e.endMinute != null
    ? (ar ? `من ${clockText(e.startMinute, true)} لـ ${clockText(e.endMinute, true)}` : `${clockText(e.startMinute, false)} to ${clockText(e.endMinute, false)}`)
    : "";
  const when = [days, time].filter(Boolean).join(" ");
  return when ? `${title} · ${when}` : title;
}
