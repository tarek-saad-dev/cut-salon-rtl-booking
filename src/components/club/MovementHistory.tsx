"use client";
import { useClubLanguage, localizedClubLabel } from "./clubLanguage";
import { useState } from "react";

export type HistoryMovement = Readonly<{ id: string; title: string; occurredAtLabel: string; occurredAt?: string; coinsDelta: number }>;
type Filter = "all" | "earn" | "spend";
const filters: readonly { id: Filter; label: string }[] = [
  { id: "all", label: "الكل" }, { id: "earn", label: "اكتساب" }, { id: "spend", label: "صرف" },
];
/** The cashier labels the 90-day expiry row with this title. */
export const EXPIRED_MOVEMENT_TITLE = "نقاط انتهت صلاحيتها";
export function isExpiredMovement(m: { title: string }): boolean { return m.title === EXPIRED_MOVEMENT_TITLE; }
type ApiItem = { id: string; title: string; occurredAt: string; coinsDelta: number };

function label(iso: string, locale="ar-EG"): string {
  const d = new Date(iso);
  return Number.isFinite(d.getTime())
    ? new Intl.DateTimeFormat(locale, { timeZone: "Africa/Cairo", day: "numeric", month: "long", year: "numeric" }).format(d)
    : "";
}

/**
 * Starts from the wallet's latest movements; "full history" switches to the paginated,
 * filterable /api/club/activity feed (read-only).
 */
export default function MovementHistory({ initial }: { initial: readonly HistoryMovement[] }) {
  const {lang,t,locale}=useClubLanguage();
  const [items, setItems] = useState<readonly HistoryMovement[]>(initial);
  const [filter, setFilter] = useState<Filter>("all");
  const [cursor, setCursor] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const load = async (nextFilter: Filter, nextCursor: string | null) => {
    setLoading(true); setError(false);
    try {
      const q = new URLSearchParams({ type: nextFilter });
      if (nextCursor) q.set("cursor", nextCursor);
      const res = await fetch("/api/club/activity?" + q.toString(), { cache: "no-store", credentials: "same-origin" });
      const data = await res.json();
      if (!res.ok || data?.ok !== true || !Array.isArray(data.items)) throw Error("FAILED");
      const page = (data.items as ApiItem[]).map(i => ({ id: i.id, title: i.title, occurredAtLabel: label(i.occurredAt), occurredAt:i.occurredAt, coinsDelta: i.coinsDelta }));
      setItems(prev => nextCursor ? [...prev, ...page] : page);
      setCursor(typeof data.nextCursor === "string" ? data.nextCursor : null);
      setFilter(nextFilter); setExpanded(true);
    } catch { setError(true); }
    finally { setLoading(false); }
  };

  return <>
    {expanded && <div role="tablist" aria-label={t("فلترة السجل","Filter activity")} className="mt-4 flex gap-2">
      {filters.map(f => <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} disabled={loading}
        onClick={() => void load(f.id, null)}
        className={"min-h-9 rounded-lg px-3 text-xs font-bold " + (filter === f.id ? "bg-[#ead7c4] text-[#31131e]" : "border border-white/15 text-[#e2c0a4]")}>{lang === "en" ? {all:"All",earn:"Earned",spend:"Spent"}[f.id] : f.label}</button>)}
    </div>}
    {items.length === 0
      ? <p className="mt-5 text-sm text-[#bca69a]">{t("مفيش حركات في الفلتر ده.","No activity for this filter.")}</p>
      : <ul className="mt-5 divide-y divide-white/10">{items.map(m => { const expired = isExpiredMovement(m); return <li key={m.id} data-expired={expired || undefined} className={"flex items-center justify-between gap-3 py-4" + (expired ? " opacity-60" : "")}>
        <div><p className={"text-sm font-semibold" + (expired ? " text-[#8e7f7c]" : "")}>{localizedClubLabel(lang,m.title)}</p><p className="mt-1 text-xs text-[#b9a396]">{expired ? t("90 يوم من غير زيارة · ","90 days with no visit · ") : ""}{m.occurredAt ? label(m.occurredAt,locale) : m.occurredAtLabel}</p></div>
        <span dir="ltr" className={"text-sm font-bold " + (expired ? "text-[#8e7f7c]" : "text-[#e9cbb0]")}>{m.coinsDelta > 0 ? "+" : ""}{m.coinsDelta} CC</span>
      </li>; })}</ul>}
    {error && <p role="alert" className="mt-3 text-xs text-red-300">{t("تعذر تحميل السجل. حاول تاني بعد شوية.","Could not load activity. Try again later.")}</p>}
    {!expanded
      ? <button type="button" disabled={loading} onClick={() => void load("all", null)} className="mt-4 text-sm font-bold text-[#e6c5a8] underline disabled:opacity-50">{loading ? t("جاري التحميل…","Loading…") : t("عرض السجل الكامل","Full activity")}</button>
      : cursor && <button type="button" disabled={loading} onClick={() => void load(filter, cursor)} className="mt-4 text-sm font-bold text-[#e6c5a8] underline disabled:opacity-50">{loading ? t("جاري التحميل…","Loading…") : t("عرض المزيد","Show more")}</button>}
  </>;
}
