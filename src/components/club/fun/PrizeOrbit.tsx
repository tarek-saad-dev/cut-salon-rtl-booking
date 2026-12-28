"use client";
/**
 * "What can be inside?": tap the box and its prizes fly out and circle around it, each one a glossy
 * token with a big 3D percentage, the service under it and its chance. Tap again and they fly home.
 */
import { useClubLanguage, localizedClubLabel } from "../clubLanguage";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BoxArt, rarityOf } from "./MysteryBoxReveal";
import { chanceLabel, type BoxPrize } from "../rewardLabels";

type PrizeLike = { nameAr: string; kind: "FREE_SERVICE" | "DISCOUNT_PERCENT"; discountPercent: number | null };

/** The big part of a prize ("20%" or "ببلاش") and the service it is for. */
export function prizeParts(p: PrizeLike): { big: string; service: string } {
  const pct = p.kind === "DISCOUNT_PERCENT" && typeof p.discountPercent === "number" ? `${p.discountPercent}%` : null;
  const service = p.nameAr
    .replace(/^خصم\s*\d+\s*[%٪]\s*(على)?\s*/, "")
    .replace(/\s*(مجان\S*|ببلاش)\s*$/, "")
    .trim();
  return { big: pct ?? "ببلاش", service: service || p.nameAr };
}

const tones = {
  common: { face: "#9af0b2", edge: ["#4fc277", "#2f9a50", "#1f6e38"], disc: ["#1f4a2d", "#123220"], ring: "#58cc7a" },
  rare: { face: "#e1ccff", edge: ["#a57cf0", "#7c55c4", "#56399a"], disc: ["#3a2560", "#221540"], ring: "#b98cff" },
  legendary: { face: "#fff0b8", edge: ["#f2c46d", "#c9922e", "#8f6318"], disc: ["#5a3d10", "#36240a"], ring: "#f2c46d" },
} as const;

/** A number that looks raised: a light face over a stack of darker layers and a soft drop shadow. */
export function Percent3D({ prize, size = 34, className = "" }: { prize: PrizeLike; size?: number; className?: string }) {
  const t = tones[rarityOf(prize).key];
  const {lang}=useClubLanguage();
  const { big } = prizeParts(prize);
  const d = Math.max(2, Math.round(size / 11));
  const layers = Array.from({ length: d }, (_, i) => `0 ${i + 1}px 0 ${t.edge[Math.min(2, Math.floor((i / d) * 3))]}`).join(", ");
  return <span dir="ltr" data-testid="club-prize-3d"
    className={"inline-block font-black leading-none tracking-tight " + className}
    style={{ fontSize: big.endsWith("%") ? size : Math.round(size * 0.62), color: t.face,
      textShadow: `${layers}, 0 ${d + 4}px ${d + 6}px rgba(0,0,0,.55)` }}>{lang === "en" && big === "ببلاش" ? "FREE" : big}</span>;
}

function Token({ prize, size }: { prize: BoxPrize; size: number }) {
  const t = tones[rarityOf(prize).key];
  const {lang,locale}=useClubLanguage();
  const { service } = prizeParts(prize);
  const chance=lang === "en" ? (prize.chancePercent < 1 && prize.chancePercent > 0 ? "Less than 1%" : `${new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(prize.chancePercent)}%`) : chanceLabel(prize.chancePercent);
  return <div role="listitem" aria-label={`${localizedClubLabel(lang,prize.nameAr)}${lang === "en" ? ", " : "، "}${chance}`} data-testid="mystery-box-prize"
    className="relative grid place-items-center rounded-full text-center"
    style={{ width: size, height: size,
      background: `radial-gradient(circle at 35% 28%, ${t.disc[0]}, ${t.disc[1]} 70%)`,
      boxShadow: `0 0 0 3px ${t.ring}, 0 6px 0 ${t.edge[2]}, 0 10px 22px rgba(0,0,0,.45), inset 0 2px 0 rgba(255,255,255,.18)` }}>
    <span aria-hidden="true" className="pointer-events-none absolute left-[18%] top-[10%] h-[22%] w-[45%] rounded-full bg-white/15 blur-[1px]" />
    <span aria-hidden="true" className="flex flex-col items-center px-1">
      <Percent3D prize={prize} size={Math.round(size * 0.34)} />
      <span className="mt-1 line-clamp-2 max-w-[88%] text-[11px] font-black leading-[14px] text-[#fff3e6]">{localizedClubLabel(lang,service)}</span>
      <span className="mt-0.5 rounded-full bg-black/35 px-1.5 text-[10px] font-bold leading-4 tabular-nums" style={{ color: t.ring }}>{chance}</span>
    </span>
  </div>;
}

/** The box with its prizes around it. The box itself is the button that opens and closes the ring. */
export default function PrizeOrbit({ prizes, open, onToggle, boxSize = 170 }: {
  prizes: readonly BoxPrize[]; open: boolean; onToggle: () => void; boxSize?: number;
}) {
  const {t}=useClubLanguage();
  const reduced = useReducedMotion();
  const n = prizes.length;
  const stage = 340, c = stage / 2;
  const token = n <= 5 ? 92 : n <= 7 ? 80 : 68;
  const radius = c - token / 2 - 6;
  const spin = { duration: 34, repeat: Infinity, ease: "linear" } as const;
  return <div className="relative mx-auto transition-[height] duration-300 ease-out" style={{ width: stage, maxWidth: "100%", height: open ? stage : boxSize + 10 }}
    data-testid="mystery-box-stage" data-open={open ? "true" : "false"}>
    <AnimatePresence>
      {open && <motion.div key="glow" aria-hidden="true" className="pointer-events-none absolute inset-6 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(245,196,81,.20), transparent 62%)" }}
        initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.4 }} transition={{ duration: 0.35 }} />}
      {open && <motion.div key="track" aria-hidden="true" className="pointer-events-none absolute rounded-full border-2 border-dashed border-[#f5c451]/25"
        style={{ left: c - radius, top: c - radius, width: radius * 2, height: radius * 2 }}
        initial={{ opacity: 0, scale: 0.3 }} animate={{ opacity: 1, scale: 1, rotate: reduced ? 0 : -360 }} exit={{ opacity: 0, scale: 0.3 }}
        transition={{ opacity: { duration: 0.3 }, scale: { type: "spring", stiffness: 160, damping: 16 }, rotate: { duration: 60, repeat: Infinity, ease: "linear" } }} />}
    </AnimatePresence>
    <button type="button" onClick={onToggle} aria-expanded={open} aria-label={open ? t("رجّع الجوايز للصندوق","Hide prizes") : t("إيه اللي ممكن يطلع من الصندوق؟","What can you win?")}
      data-testid="mystery-box-art"
      className="absolute left-1/2 top-1/2 z-10 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full [touch-action:manipulation] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-[#ffe3b0]">
      <motion.span className="block" animate={{ scale: open ? 0.7 : 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}
        whileTap={reduced ? undefined : { scale: open ? 0.64 : 0.92 }}>
        <motion.span className="block" style={{ transformOrigin: "50% 90%" }}
          animate={open || reduced ? { rotate: 0, y: 0 } : { rotate: [0, -6, 6, -4, 4, 0], y: [0, -6, 0, -3, 0, 0] }}
          transition={open || reduced ? { duration: 0.2 } : { duration: 0.9, repeat: Infinity, repeatDelay: 2.8, delay: 1.2 }}>
          <BoxArt size={boxSize} open={open} />
        </motion.span>
      </motion.span>
    </button>
    <AnimatePresence>
      {open && <motion.div key="ring" role="list" aria-label={t("الجوايز اللي ممكن تطلع","Possible prizes")} data-testid="mystery-box-odds"
        className="absolute inset-0" style={{ width: stage, height: stage }}
        initial={{ rotate: 0 }} animate={reduced ? { rotate: 0 } : { rotate: 360 }} exit={{ opacity: 0, transition: { duration: 0.25 } }}
        transition={reduced ? { duration: 0 } : spin}>
        {prizes.map((p, i) => {
          const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
          const x = Math.cos(a) * radius, y = Math.sin(a) * radius;
          return <div key={i} className="absolute" style={{ left: c + x - token / 2, top: c + y - token / 2 }}>
            <motion.div initial={reduced ? false : { x: -x, y: -y, scale: 0.1, opacity: 0 }} animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 210, damping: 15, delay: 0.05 + i * 0.07 }}>
              <motion.div animate={reduced ? { rotate: 0 } : { rotate: -360 }} transition={reduced ? { duration: 0 } : spin}>
                <Token prize={p} size={token} />
              </motion.div>
            </motion.div>
          </div>;
        })}
      </motion.div>}
    </AnimatePresence>
  </div>;
}
