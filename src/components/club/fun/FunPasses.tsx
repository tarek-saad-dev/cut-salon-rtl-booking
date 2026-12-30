"use client";
/**
 * CUT PASS inside CUT CLUB (owner 2026-12-29: "بيتم شراءهم وعرضهم وكل حاجه في cut club"). The member's own
 * cards first (visits and gifts left, until when), then the cards on offer with what's on each and the saving.
 * «اطلبه» saves a request; the member pays at the branch and the card starts on the cashier's invoice, so no
 * money moves on the website. Text is light on the dark CUT CLUB panels so it reads clearly.
 */
import { useState } from "react";
import { Check, Gift } from "lucide-react";
import type { OwnedPass, PassOffer } from "@/lib/club/passesContract";
import { usePasses } from "./usePasses";
import { useClubLanguage } from "../clubLanguage";
import { BottomSheet, XpBar } from "./FunBits";
import { btnGhostBig, btnGold } from "./ClubFunContext";
import { Settle } from "./Motion";
import { passTheme } from "./passTheme";

const egp = (n: number, locale: string) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(n));
const months = (days: number) => Math.max(1, Math.round(days / 30));
const validFor = (days: number, t: (ar: string, en: string) => string) => {
  const m = months(days);
  return m === 1 ? t("صالح شهر", "Valid 1 month") : m === 2 ? t("صالح شهرين", "Valid 2 months") : t(`صالح ${m} شهور`, `Valid ${m} months`);
};

async function send(method: "POST" | "DELETE", body: Record<string, number>): Promise<{ ok: boolean; code?: string }> {
  try {
    const r = await fetch("/api/club/passes/requests", { method, credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = (await r.json().catch(() => null)) as { ok?: boolean; code?: string } | null;
    return { ok: r.ok && d?.ok === true, code: d?.code };
  } catch { return { ok: false }; }
}

function OwnedCard({ p }: { p: OwnedPass }) {
  const { t, locale } = useClubLanguage();
  const until = new Date(p.expiresAt).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Cairo" });
  const active = p.status === "ACTIVE";
  const th = passTheme(p.nameAr);
  const Icon = th.icon;
  return <div className="rounded-[24px] border-2 p-4" style={{ background: th.background, borderColor: th.edge }} data-testid="club-pass-owned" data-theme={th.key}>
    <div className="flex items-center justify-between gap-2">
      <p className="flex items-center gap-2 text-[17px] font-black text-[#fff6ea]"><Icon className="h-5 w-5" style={{ color: th.accent }} aria-hidden="true" />{th.title(p.nameAr)}</p>
      {!active && <span className="rounded-full bg-white/[.08] px-3 py-1 text-[13px] font-bold text-[#f3dcc6]">{p.status === "USED_UP" ? t("خلص", "Used up") : t("انتهى", "Expired")}</span>}
    </div>
    {active && <>
      <p className="mt-1 text-[15px] text-[#d8c0ad]">{t(`فاضلك ${p.visitsLeft} من ${p.visitsTotal} زيارة · لحد ${until}`, `${p.visitsLeft} of ${p.visitsTotal} visits left · until ${until}`)}</p>
      <span className="mt-2 block"><XpBar value={p.visitsTotal - p.visitsLeft} max={Math.max(1, p.visitsTotal)} label={t("الزيارات اللي استخدمتها", "Visits used")} /></span>
    </>}
    <ul className="mt-3 space-y-1.5">
      {p.lines.map((l, i) => <li key={i} className="flex items-center justify-between gap-2 text-[15px] text-[#fff6ea]">
        <span className="flex items-center gap-1.5">{l.isBonus && <Gift className="h-4 w-4" style={{ color: th.accent }} aria-hidden="true" />}{l.name}{l.isBonus ? t(" (هدية)", " (gift)") : ""}</span>
        <span className="font-bold text-[#f3dcc6]">{active ? t(`${l.left} من ${l.total}`, `${l.left} of ${l.total}`) : l.total}</span>
      </li>)}
    </ul>
    {active && <p className="mt-3 text-[14px] text-[#d8c0ad]">{t("قول للكاشير إنك عايز تستخدم الكارت، وهو يحسب الزيارة منه.", "Tell the cashier you want to use your card and the visit comes off it.")}</p>}
  </div>;
}

function OfferCard({ o, canRequest, onAsk, onCancel, busy }: { o: PassOffer; canRequest: boolean; onAsk: () => void; onCancel: () => void; busy: boolean }) {
  const { t, locale } = useClubLanguage();
  const main = o.items.filter((i) => !i.isBonus);
  const gifts = o.items.filter((i) => i.isBonus);
  const th = passTheme(o.nameAr);
  const Icon = th.icon;
  const pct = o.value > 0 && o.saving > 0 ? Math.round((o.saving / o.value) * 100) : 0;
  return <div className="relative overflow-hidden rounded-[24px] border-2 p-4" style={{ background: th.background, borderColor: th.edge }} data-testid="club-pass-offer" data-theme={th.key}>
    {th.key !== "plain" && <Icon className="pointer-events-none absolute -end-4 -top-4 h-28 w-28 opacity-[.12]" style={{ color: th.accent }} aria-hidden="true" />}
    <div className="relative flex items-start justify-between gap-3">
      <div>
        {th.key !== "plain" && <p className="text-[12px] font-black tracking-[.2em] text-[#f3dcc6]">CUT PASS</p>}
        <p className="flex items-center gap-2 text-[22px] font-black leading-8 text-[#fff6ea]"><Icon className="h-6 w-6 shrink-0" style={{ color: th.accent }} aria-hidden="true" />{th.title(o.nameAr)}</p>
        {th.taglineAr && <p className="mt-0.5 text-[14px] text-[#f3dcc6]">{t(th.taglineAr, th.taglineEn)}</p>}
      </div>
      <div className="shrink-0 text-end">
        <p className="text-[24px] font-black leading-8" style={{ color: th.accent }}>{egp(o.price, locale)} {t("ج", "EGP")}</p>
        {pct > 0 && <span className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[13px] font-black" style={{ background: th.badgeBg, color: th.badgeText }}>{t(`وفّر ${pct}%`, `Save ${pct}%`)}</span>}
      </div>
    </div>
    <ul className="relative mt-3 space-y-1 text-[15px] text-[#fff6ea]">
      {main.map((i, k) => <li key={"m" + k} className="flex items-center gap-2"><span className="min-w-7 rounded-lg bg-white/[.1] px-1.5 text-center font-black">{i.qty}×</span>{i.name}</li>)}
      {gifts.map((i, k) => <li key={"g" + k} className="flex items-center gap-1.5" style={{ color: th.accent }}><Gift className="h-4 w-4" aria-hidden="true" />{t("هدية", "Gift")}: {i.qty} × {i.name}</li>)}
    </ul>
    <p className="relative mt-3 text-[14px] text-[#f3dcc6]">
      {o.saving > 0 ? t(`قيمته ${egp(o.value, locale)} ج · بتوفّر ${egp(o.saving, locale)} ج · `, `Worth ${egp(o.value, locale)} EGP · you save ${egp(o.saving, locale)} EGP · `) : ""}
      {validFor(o.validityDays, t)}{o.branchName ? t(` · فرع ${o.branchName} بس`, ` · ${o.branchName} only`) : t(" · في الفرعين", " · both branches")}
    </p>
    {o.requestId
      ? <div className="mt-3 space-y-2">
          <p className="flex items-center gap-1.5 rounded-2xl bg-[#2f6b45] px-3 py-2 text-[15px] font-bold text-[#eafff0]"><Check className="h-4 w-4" aria-hidden="true" />{t("طلبته، ادفعه في الفرع في زيارتك الجاية", "Requested: pay for it at the branch on your next visit")}</p>
          <button type="button" onClick={onCancel} disabled={busy} className="min-h-11 text-[14px] font-bold text-[#f3dcc6] underline underline-offset-4 disabled:opacity-60">{t("الغي الطلب", "Cancel the request")}</button>
        </div>
      : canRequest
        ? <button type="button" onClick={onAsk} disabled={busy} className={btnGold + " mt-3 w-full disabled:opacity-60"} data-testid="club-pass-ask">{t("اطلبه وادفعه في الفرع", "Request it, pay at the branch")}</button>
        : <p className="mt-3 text-[14px] text-[#d8c0ad]">{t("اطلبه من الكاشير في زيارتك الجاية.", "Ask the cashier for it on your next visit.")}</p>}
  </div>;
}

export function FunPasses() {
  const { t, locale } = useClubLanguage();
  const { view, reload } = usePasses();
  const [ask, setAsk] = useState<PassOffer | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  if (!view) return <p className="text-[15px] text-[#d8c0ad]" data-testid="club-passes-loading">{t("لحظة...", "One moment...")}</p>;
  if (!view.enabled) return <p className="text-[15px] text-[#d8c0ad]" data-testid="club-passes-off">{t("CUT PASS هيكون هنا قريب.", "CUT PASS is coming here soon.")}</p>;
  const problem = (code?: string) => setNote(code === "TOO_MANY_REQUESTS" ? t("عندك كروت مطلوبة كتير، ادفع واحد أو الغيه الأول.", "You have too many open requests. Pay for one or cancel it first.")
    : code === "PROFILE_REQUIRED" ? t("محتاجين نربط حسابك بملفك في الصالون الأول، اسأل الكاشير.", "We need to link your account to your salon profile first. Ask the cashier.")
    : t("مقدرناش نحفظ الطلب دلوقتي، جرّب تاني.", "We couldn't save that now. Try again."));
  const confirm = async () => {
    if (!ask) return;
    setBusy(true); setNote(null);
    const r = await send("POST", { passProductId: ask.passProductId });
    setBusy(false); setAsk(null);
    if (r.ok) { setNote(t("طلبنا الكارت، ادفعه في الفرع والكاشير هيلاقيه على اسمك.", "Done. Pay for it at the branch; the cashier will find it under your name.")); reload(); } else problem(r.code);
  };
  const cancel = async (o: PassOffer) => {
    if (!o.requestId) return;
    setBusy(true); setNote(null);
    const r = await send("DELETE", { requestId: o.requestId });
    setBusy(false);
    if (r.ok) reload(); else problem(r.code);
  };
  return <div className="space-y-6" data-testid="club-fun-passes">
    <Settle order={0}><div>
      <h1 className="text-[22px] font-black leading-8 text-[#fff6ea]">CUT PASS</h1>
      <p className="text-[15px] leading-7 text-[#d8c0ad]">{t("باقات شهرية: ادفع مرة واحدة ووفّر في كل زيارة.", "Monthly packages: pay once and save on every visit.")}</p>
    </div></Settle>
    {note && <p role="status" className="rounded-2xl bg-white/[.06] px-4 py-3 text-[15px] font-bold text-[#fff6ea]">{note}</p>}
    {view.mine.length > 0 && <section className="space-y-3">
      <h2 className="text-[18px] font-black text-[#f3dcc6]">{t("كروتي", "My cards")}</h2>
      {view.mine.map((p, i) => <OwnedCard key={i} p={p} />)}
    </section>}
    {view.offers.length > 0 && <section className="space-y-3">
      <h2 className="text-[18px] font-black text-[#f3dcc6]">{t("الكروت المتاحة", "Cards on offer")}</h2>
      {view.offers.map((o) => <OfferCard key={o.passProductId} o={o} canRequest={view.canRequest} busy={busy} onAsk={() => setAsk(o)} onCancel={() => cancel(o)} />)}
    </section>}
    <BottomSheet open={!!ask} title={ask ? ask.nameAr : ""} onClose={() => setAsk(null)} testId="club-pass-confirm">
      {ask && <div className="space-y-4">
        <p className="text-[16px] leading-7 text-[#fff6ea]">{t(`هتدفع ${egp(ask.price, locale)} ج في الفرع في زيارتك الجاية، والكارت يبدأ أول ما الكاشير يقفل الفاتورة. مش هتدفع حاجة دلوقتي.`,
          `You'll pay ${egp(ask.price, locale)} EGP at the branch on your next visit, and the card starts when the cashier closes the invoice. Nothing is paid now.`)}</p>
        <button type="button" onClick={confirm} disabled={busy} className={btnGold + " w-full disabled:opacity-60"} data-testid="club-pass-confirm-yes">{t("اطلبه", "Request it")}</button>
        <button type="button" onClick={() => setAsk(null)} className={btnGhostBig + " w-full"}>{t("مش دلوقتي", "Not now")}</button>
      </div>}
    </BottomSheet>
  </div>;
}
