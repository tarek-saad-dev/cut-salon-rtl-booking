"use client";
import { useClubLanguage, localizedClubLabel, localizedRewardName } from "../clubLanguage";
import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Sparkles } from "lucide-react";
import Shanabo from "./Shanabo";
import Confetti from "./Confetti";
import { btnGhostBig, btnGold } from "./ClubFunContext";
import { coins, prizeEffect, type BoxResult } from "../rewardLabels";
import { Percent3D, prizeParts } from "./PrizeOrbit";
import { playCutSound } from "@/lib/sound/cutSounds";

export type Rarity = Readonly<{ key: "common" | "rare" | "legendary"; label: string; color: string; shade: string }>;
/** How special a prize feels: a free service is legendary, a big discount is rare. */
export function rarityOf(p: { kind: "FREE_SERVICE" | "DISCOUNT_PERCENT"; discountPercent: number | null }): Rarity {
  if (p.kind === "FREE_SERVICE") return { key: "legendary", label: "أسطورية!", color: "#f2c46d", shade: "#b07d23" };
  if ((p.discountPercent ?? 0) >= 50) return { key: "rare", label: "نادرة", color: "#b98cff", shade: "#7c55c4" };
  return { key: "common", label: "حلوة", color: "#58cc7a", shade: "#2f9a50" };
}

/** A gift box drawn in code, with a lid that can fly off. */
export function BoxArt({ open = false, size = 150, shake = false }: { open?: boolean; size?: number; shake?: boolean }) {
  const reduced = useReducedMotion();
  return <motion.svg viewBox="0 0 160 160" width={size} height={size} aria-hidden="true"
    animate={shake && !reduced ? { rotate: [0, -8, 8, -10, 10, -6, 6, 0], y: [0, -2, 0, -4, 0] } : { rotate: 0 }}
    transition={shake ? { duration: 0.7, repeat: Infinity, repeatDelay: 0.1 } : { duration: 0.2 }}>
    <ellipse cx="80" cy="150" rx="52" ry="7" fill="#000" opacity=".28" />
    <rect x="28" y="70" width="104" height="76" rx="12" fill="#7a2638" />
    <rect x="28" y="70" width="104" height="18" fill="#5a1a29" opacity=".6" />
    <rect x="72" y="70" width="16" height="76" fill="#f2c46d" />
    <text x="80" y="128" textAnchor="middle" fontSize="38" fontWeight="900" fill="#f6e3cc" opacity=".9">؟</text>
    <motion.g animate={open && !reduced ? { y: -70, rotate: -24, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 160, damping: 12 }} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
      <rect x="20" y="52" width="120" height="24" rx="8" fill="#94304a" />
      <rect x="72" y="52" width="16" height="24" fill="#ffd786" />
      <path d="M80 52 C60 26 40 40 58 52 Z M80 52 C100 26 120 40 102 52 Z" fill="#f2c46d" />
    </motion.g>
  </motion.svg>;
}

/**
 * The opening sequence: the box shakes while the cashier system draws the prize, then
 * the lid pops, the prize card flips in with its rarity, confetti and a happy Shanabo.
 * The draw is never decided here; this only shows the result the server returned.
 */
export default function MysteryBoxReveal({ phase, result, canOpenAgain, againLabel, onClose, onAgain }: {
  phase: "shaking" | "revealed" | null;
  result: BoxResult | null;
  canOpenAgain: boolean;
  againLabel: string;
  onClose: () => void;
  onAgain: () => void;
}) {
  const reduced = useReducedMotion();
  const {lang,dir,t,locale}=useClubLanguage();
  const closeRef = useRef<HTMLButtonElement>(null);
  const rarity = result ? rarityOf(result) : null;
  // Sound: the box rattles while the prize is drawn (at most three times), then the reveal rings by rarity.
  useEffect(() => {
    if (phase !== "shaking") return;
    playCutSound("shake", "club");
    let n = 1;
    const id = window.setInterval(() => { if (n++ < 3) playCutSound("shake", "club"); }, 800);
    return () => window.clearInterval(id);
  }, [phase]);
  const rarityKey = rarity?.key ?? null;
  useEffect(() => {
    if (phase === "revealed" && rarityKey) playCutSound(`reveal-${rarityKey}`, "club");
  }, [phase, rarityKey]);
  useEffect(() => {
    if (phase !== "revealed") return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, onClose]);
  return <AnimatePresence>
    {phase && <motion.div key="reveal" role="dialog" aria-modal="true" aria-labelledby="club-box-reveal-title"
      data-testid="club-box-reveal" data-phase={phase}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0b070a]/90 px-5 backdrop-blur-sm"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="relative w-full max-w-sm text-center" dir={dir}>
        {phase === "revealed" && !reduced && rarity && <div aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-40 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2">
          <motion.div className="h-full w-full rounded-full"
            style={{ background: `repeating-conic-gradient(${rarity.color}30 0deg 12deg, transparent 12deg 30deg)`,
              maskImage: "radial-gradient(circle, #000 30%, transparent 70%)", WebkitMaskImage: "radial-gradient(circle, #000 30%, transparent 70%)" }}
            initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1, rotate: 360 }}
            transition={{ scale: { duration: 0.5 }, opacity: { duration: 0.5 }, rotate: { duration: 18, repeat: Infinity, ease: "linear" } }} />
        </div>}
        {phase === "revealed" && <Confetti burst={1} pieces={rarity?.key === "legendary" ? 80 : rarity?.key === "rare" ? 56 : 36} />}
        {phase === "shaking" && <>
          <div className="relative mx-auto w-fit"><BoxArt shake size={170} /></div>
          <div className="mt-2 flex justify-center"><Shanabo mood="wow" size={86} /></div>
          <p id="club-box-reveal-title" role="status" className="mt-3 text-xl font-black text-[#fff3e6]">{t("شنبو بيرجّ الصندوق…","Shanabo is shaking the box…")}</p>
          <p className="mt-1 text-sm text-[#d8c0ad]">{t("الجايزة بتتسحب دلوقتي من الكاشير.","The cashier system is drawing your prize.")}</p>
        </>}
        {phase === "revealed" && result && rarity && <div className="relative">
          <div className="relative mx-auto -mb-6 w-fit"><BoxArt open size={120} /></div>
          <motion.div
            initial={reduced ? false : { rotateY: 90, scale: 0.6, y: 30 }} animate={{ rotateY: 0, scale: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.25 }}
            className="relative overflow-hidden rounded-[1.8rem] border-4 bg-[#1f141a] p-6"
            style={{ borderColor: rarity.color, boxShadow: `0 8px 0 ${rarity.shade}` }}>
            <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black text-[#1b0f14]" style={{ background: rarity.color }}
              data-testid="club-box-rarity" data-rarity={rarity.key}><Sparkles className="h-3.5 w-3.5" aria-hidden="true" />{lang === "en" ? ({legendary:"Legendary!",rare:"Rare",common:"Nice"}[rarity.key]) : rarity.label}</span>
            <p id="club-box-reveal-title" className="mt-3 text-sm font-bold text-[#e7cfb9]">{t("يا سلام! طلعلك من","Great! You won from")} {localizedRewardName(lang,{nameAr:result.boxNameAr,nameEn:result.boxNameEn})}</p>
            <motion.div className="mt-3" initial={reduced ? false : { scale: 0.3, rotate: -12 }} animate={{ scale: [0.3, 1.15, 1], rotate: 0 }}
              transition={{ duration: 0.6, delay: 0.45, ease: "easeOut" }}><Percent3D prize={{ nameAr: result.prizeNameAr, kind: result.kind, discountPercent: result.discountPercent }} size={68} /></motion.div>
            <p className="mt-2 text-xl font-black leading-[1.5] text-white" data-testid="club-box-prize" aria-label={localizedClubLabel(lang,result.prizeNameAr)}>
              {(prizeEffect(result) === "مجانًا" ? "" : t("على ","on ")) + localizedClubLabel(lang,prizeParts({ nameAr: result.prizeNameAr, kind: result.kind, discountPercent: result.discountPercent }).service)}</p>
            <p className="mt-3 text-xs leading-6 text-[#cdb8a8]">{t("القسيمة متثبتة فوق لحد ما تستخدمها. في زيارتك الجاية قول للكاشير وهو يطبّقها.","Your voucher is pinned until used. Show it to the cashier on your next visit.")}</p>
            <p className="mt-1 text-xs text-[#a99592]">{t(`دفعت ${coins(result.coinsCharged)} كوين، ورصيدك دلوقتي ${coins(result.balanceAfter)} كوين.`,`Paid ${result.coinsCharged.toLocaleString(locale)} coins, remaining ${result.balanceAfter.toLocaleString(locale)} coins.`)}</p>
          </motion.div>
          <div className="mt-3 flex justify-center"><Shanabo mood="happy" size={92} /></div>
          <div className="mt-2 flex flex-col gap-3">
            <button ref={closeRef} type="button" onClick={onClose} className={btnGold + " w-full"}>{t("حلو! تمام","Nice! Done")}</button>
            {canOpenAgain && <button type="button" onClick={onAgain} className={btnGhostBig + " w-full"}>{againLabel}</button>}
          </div>
        </div>}
      </div>
    </motion.div>}
  </AnimatePresence>;
}
