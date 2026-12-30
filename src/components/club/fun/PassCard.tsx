"use client";
/**
 * A member's own CUT PASS card in its own look (owner 2026-12-30): every visit on the card is a slot in the
 * card's color, and each visit the cashier puts on an invoice is crossed out and greyed, until the card runs out.
 * Used by the CUT CLUB home and the CUT PASS page, so the card looks the same in both places. On the CUT PASS
 * page a tap turns the card over to its back (owner 2026-12-30): deep burgundy with the gold -CUT- mark.
 */

/** The back of every CUT PASS card, as in the CUT PASS ad's card. */
export function PassCardBack({ name }: { name: string }) {
  return <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-[24px] border-2 p-4 text-center"
    style={{ background: "radial-gradient(circle at 50% 40%,#8a1a2b 0%,#5e0f1c 55%,#3a0812 100%)", borderColor: "#c9a36a" }} data-testid="club-pass-back">
    <p className="text-[44px] font-black leading-none tracking-[.08em] text-[#e8c58a]">-CUT-</p>
    <p className="mt-2 text-[13px] font-black tracking-[.3em] text-[#f3dcc6]">CUT PASS</p>
    <p className="mt-4 text-[14px] text-[#f3dcc6]">{name}</p>
  </div>;
}
import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import type { OwnedPass } from "@/lib/club/passesContract";
import { useClubLanguage } from "../clubLanguage";
import { passTheme } from "./passTheme";

const MAX_SLOTS = 12;

function Slot({ used, accent, label }: { used: boolean; accent: string; label: string }) {
  return <span role="img" aria-label={label} data-used={used ? "1" : "0"} className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full border-2"
    style={used ? { borderColor: "rgba(255,246,234,.25)", background: "rgba(255,255,255,.06)" } : { borderColor: accent, background: accent + "33" }}>
    {used
      ? <><Check className="h-4 w-4 text-[#d8c0ad]" aria-hidden="true" /><svg className="pointer-events-none absolute inset-0" viewBox="0 0 36 36" aria-hidden="true"><path d="M7 29 29 7" stroke="#d8c0ad" strokeWidth="2.5" strokeLinecap="round" /></svg></>
      : <span className="h-2.5 w-2.5 rounded-full" style={{ background: accent }} />}
  </span>;
}

export function PassCard({ p, onOpen }: { p: OwnedPass; onOpen?: () => void }) {
  const { t, locale } = useClubLanguage();
  const th = passTheme(p.nameAr);
  const Icon = th.icon;
  const active = p.status === "ACTIVE";
  const until = new Date(p.expiresAt).toLocaleDateString(locale, { day: "numeric", month: "long", timeZone: "Africa/Cairo" });
  const edge = th.key === "plain" ? "#f5c451" : th.edge;
  const body = <>
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[12px] font-black tracking-[.2em] text-[#f3dcc6]">CUT PASS</p>
        <p className="flex items-center gap-2 text-[20px] font-black leading-7 text-[#fff6ea]"><Icon className="h-6 w-6 shrink-0" style={{ color: th.accent }} aria-hidden="true" />{th.title(p.nameAr)}</p>
      </div>
      {active
        ? <p className="shrink-0 text-end text-[14px] font-bold leading-5 text-[#f3dcc6]"><span className="block text-[22px] font-black" style={{ color: th.accent }}>{p.visitsLeft}</span>{t("زيارة فاضلة", "visits left")}</p>
        : <span className="shrink-0 rounded-full bg-white/[.1] px-3 py-1 text-[13px] font-bold text-[#f3dcc6]">{p.status === "USED_UP" ? t("خلص", "Used up") : t("انتهى", "Expired")}</span>}
    </div>
    <div className="mt-3 space-y-2.5">
      {p.lines.filter((l) => l.total > 0).map((l, i) => {
        const shown = Math.min(l.total, MAX_SLOTS);
        const used = Math.min(shown, l.total - l.left);
        return <div key={i}>
          <p className="mb-1 text-[14px] font-bold text-[#fff6ea]">{l.name}{l.isBonus ? t(" (هدية)", " (gift)") : ""} <span className="font-normal text-[#d8c0ad]">{t(`· فاضل ${l.left} من ${l.total}`, `· ${l.left} of ${l.total} left`)}</span></p>
          <div className="flex flex-wrap gap-1.5" data-testid="club-pass-slots">
            {Array.from({ length: shown }, (_, k) => <Slot key={k} used={k < used} accent={th.accent} label={k < used ? t("زيارة اتاخدت", "Visit used") : t("زيارة فاضلة", "Visit left")} />)}
          </div>
        </div>;
      })}
    </div>
    {active && <p className="mt-3 text-[13px] text-[#f3dcc6]">{t(`صالح لحد ${until} · الكاشير بيشطب زيارة مع كل فاتورة`, `Valid until ${until} · the cashier crosses off a visit on each invoice`)}</p>}
  </>;
  const [back, setBack] = useState(false);
  const cls = "relative block w-full overflow-hidden rounded-[24px] border-2 p-4 text-start" + (active ? "" : " opacity-75");
  const style = { background: th.background, borderColor: edge };
  if (onOpen) return <button type="button" onClick={onOpen} className={cls + " club-tap"} style={style} data-testid="club-pass-owned" data-theme={th.key}>{body}</button>;
  const turn = () => setBack((b) => !b);
  return <div role="button" tabIndex={0} onClick={turn} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); turn(); } }}
    aria-pressed={back} className="club-tap grid w-full cursor-pointer text-start [perspective:1200px]" data-testid="club-pass-turn"
    aria-label={back ? t("ورّيني الزيارات", "Show the visits") : t("اقلب الكارت", "Turn the card over")}>
    <div className="col-start-1 row-start-1 block transition-transform duration-500 motion-reduce:transition-none [backface-visibility:hidden] [transform-style:preserve-3d]" style={{ transform: back ? "rotateY(180deg)" : "none" }}>
      <div className={cls} style={style} data-testid="club-pass-owned" data-theme={th.key}>{body}
        <span className="mt-2 flex items-center gap-1 text-[12px] font-bold text-[#f3dcc6]"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />{t("دوس تقلب الكارت", "Tap to turn the card over")}</span>
      </div>
    </div>
    <div className="col-start-1 row-start-1 block transition-transform duration-500 motion-reduce:transition-none [backface-visibility:hidden]" style={{ transform: back ? "none" : "rotateY(-180deg)" }} aria-hidden={!back}>
      <PassCardBack name={th.title(p.nameAr)} />
    </div>
  </div>;
}
