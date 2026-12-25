"use client";

/**
 * The signed-in CUT CLUB member's own prices inside the booking flow.
 * Loads perks once when booking opens (in parallel with the catalog, never
 * blocking it) and re-quotes the selection after a short pause. Anonymous
 * visitors get a single 401 and nothing else is requested.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { bookingQuoteResponse, quoteMatches, type BookingPerk, type BookingQuote } from "@/lib/club/bookingQuoteContract";

export type MemberPricing = Readonly<{
  perks: readonly BookingPerk[];
  quote: BookingQuote | null;
  excludedRefs: readonly string[];
  toggleRef: (ref: string) => void;
  /** Hold the vouchers for a booking just made. Resolves to the held quote or null. */
  reserve: (bookingCode: string) => Promise<BookingQuote | null>;
}>;

/** What the booking confirmed page needs to hold the vouchers after create. */
export const MEMBER_PRICING_SNAPSHOT_KEY = "cut-member-pricing";
export type MemberPricingSnapshot = { excludedRefs: string[]; subtotal: number; total: number; discount: number; at: number };

function writeSnapshot(q: BookingQuote | null, excludedRefs: readonly string[]) {
  try {
    if (!q || q.discount <= 0) { sessionStorage.removeItem(MEMBER_PRICING_SNAPSHOT_KEY); return; }
    const snap: MemberPricingSnapshot = { excludedRefs: [...excludedRefs], subtotal: q.subtotal, total: q.total, discount: q.discount, at: Date.now() };
    sessionStorage.setItem(MEMBER_PRICING_SNAPSHOT_KEY, JSON.stringify(snap));
  } catch { /* ignore */ }
}

export function readMemberPricingSnapshot(): MemberPricingSnapshot | null {
  try {
    const raw = sessionStorage.getItem(MEMBER_PRICING_SNAPSHOT_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as MemberPricingSnapshot;
    if (!v || !Array.isArray(v.excludedRefs) || typeof v.total !== "number" || typeof v.discount !== "number") return null;
    // A snapshot older than an hour belongs to an abandoned booking.
    if (typeof v.at !== "number" || Date.now() - v.at > 60 * 60 * 1000) return null;
    return { ...v, excludedRefs: v.excludedRefs.filter((r) => typeof r === "string").slice(0, 20) };
  } catch { return null; }
}

const EMPTY: MemberPricing = { perks: [], quote: null, excludedRefs: [], toggleRef: () => {}, reserve: async () => null };
const Ctx = createContext<MemberPricing>(EMPTY);

async function post(path: string, body: unknown): Promise<{ status: number; quote: BookingQuote | null }> {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
  if (!res.ok) return { status: res.status, quote: null };
  const parsed = bookingQuoteResponse.safeParse(await res.json().catch(() => null));
  return { status: res.status, quote: parsed.success ? parsed.data : null };
}

export function MemberPricingProvider({ branchCode, serviceIds, enabled = true, children }: {
  branchCode: string | null | undefined;
  serviceIds: readonly number[];
  enabled?: boolean;
  children: ReactNode;
}) {
  const [perks, setPerks] = useState<readonly BookingPerk[]>([]);
  const [quote, setQuote] = useState<BookingQuote | null>(null);
  const [excludedRefs, setExcluded] = useState<readonly string[]>([]);
  const anonymous = useRef(false);
  const seq = useRef(0);
  const key = [...serviceIds].sort((a, b) => a - b).join(",");

  useEffect(() => {
    if (!enabled || !branchCode || anonymous.current) return;
    const mine = ++seq.current;
    const timer = setTimeout(async () => {
      try {
        const ids = key ? key.split(",").map(Number) : [];
        const r = await post("/api/club/booking/quote", { branchCode, serviceIds: ids, excludedRefs });
        if (r.status === 401 || r.status === 404) { anonymous.current = true; return; }
        if (mine !== seq.current || !r.quote) return;
        setPerks(r.quote.perks);
        setQuote(ids.length ? r.quote : null);
      } catch { /* catalog prices stay */ }
    }, key ? 250 : 0);
    return () => clearTimeout(timer);
  }, [enabled, branchCode, key, excludedRefs]);

  const toggleRef = useCallback((ref: string) => {
    setExcluded((prev) => (prev.includes(ref) ? prev.filter((r) => r !== ref) : [...prev, ref]));
  }, []);

  const reserve = useCallback(async (bookingCode: string) => {
    if (anonymous.current || !enabled) return null;
    try {
      const r = await post("/api/club/booking/reserve", { bookingCode, excludedRefs });
      return r.quote;
    } catch { return null; }
  }, [enabled, excludedRefs]);

  const current = quoteMatches(quote, key ? key.split(",").map(Number) : []) ? quote : null;
  useEffect(() => { writeSnapshot(current, excludedRefs); }, [current, excludedRefs]);

  const value = useMemo<MemberPricing>(() => ({
    perks, quote: current, excludedRefs, toggleRef, reserve,
  }), [perks, current, excludedRefs, toggleRef, reserve]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMemberPricing(): MemberPricing {
  return useContext(Ctx);
}
