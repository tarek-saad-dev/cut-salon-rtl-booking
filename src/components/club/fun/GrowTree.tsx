"use client";
import type { ReactNode } from "react";
/**
 * The referral tree as a real little plant: it grows one stage per friend toward the next prize.
 * Empty spots are glowing "+" seeds; tapping one asks the member to send their code to a friend.
 * One short line above it says what growing it wins. Nothing else.
 */
import { useClubLanguage } from "../clubLanguage";
import { motion, useReducedMotion } from "framer-motion";
import { Plus } from "lucide-react";
import Shanabo from "./Shanabo";

const LEAF = "#58cc7a";
const LEAF_DARK = "#2e9a4f";

/** The plant at a growth stage from 0 (a seed in a pot) to 4 (a full tree). */
export function Plant({ stage, size = 150 }: { stage: number; size?: number }) {
  const reduced = useReducedMotion();
  const s = Math.max(0, Math.min(4, stage));
  const stem = [0, 26, 44, 62, 78][s];
  const sway = reduced || s === 0 ? undefined : { rotate: [0, 1.5, -1.5, 0] };
  return <svg viewBox="0 0 160 170" width={size} height={size * 1.06} aria-hidden="true" data-testid="club-plant" data-stage={s}>
    <ellipse cx="80" cy="162" rx="44" ry="6" fill="#000" opacity=".3" />
    <motion.g style={{ transformBox: "fill-box", transformOrigin: "bottom center" }} animate={sway}
      transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}>
      {s === 0 && <>
        <path d="M80 113 C80 106 80 101 80 96" stroke={LEAF_DARK} strokeWidth="4" strokeLinecap="round" fill="none" />
        <ellipse cx="72" cy="97" rx="9" ry="5" fill={LEAF} transform="rotate(-28 72 97)" />
        <ellipse cx="88" cy="94" rx="9" ry="5" fill={LEAF} transform="rotate(28 88 94)" />
      </>}
      {s >= 1 && <rect x="77" y={118 - stem} width="6" height={stem} rx="3" fill={LEAF_DARK} />}
      {s >= 1 && <>
        <ellipse cx="68" cy={122 - stem * 0.55} rx="13" ry="7" fill={LEAF} transform={`rotate(-30 68 ${122 - stem * 0.55})`} />
        <ellipse cx="92" cy={118 - stem * 0.75} rx="13" ry="7" fill={LEAF} transform={`rotate(30 92 ${118 - stem * 0.75})`} />
      </>}
      {s >= 2 && <ellipse cx="66" cy={116 - stem * 0.95} rx="14" ry="8" fill={LEAF} transform={`rotate(-25 66 ${116 - stem * 0.95})`} />}
      {s >= 3 && <g fill={LEAF}>
        <circle cx={80 - (s === 3 ? 14 : 22)} cy={118 - stem} r={s === 3 ? 14 : 20} />
        <circle cx={80 + (s === 3 ? 14 : 22)} cy={118 - stem} r={s === 3 ? 14 : 20} />
        <circle cx="80" cy={106 - stem} r={s === 3 ? 18 : 26} />
      </g>}
      {s >= 3 && <circle cx={s === 3 ? 72 : 66} cy={100 - stem} r={s === 3 ? 6 : 9} fill="#8fe3a6" opacity=".8" />}
      {s === 4 && <>
        <circle cx="58" cy="44" r="5" fill="#f5c451" /><circle cx="100" cy="36" r="5" fill="#f5c451" /><circle cx="88" cy="58" r="4" fill="#e8798a" />
      </>}
    </motion.g>
    {/* pot */}
    <path d="M46 118 L114 118 L106 160 L54 160 Z" fill="#7a2638" />
    <rect x="42" y="112" width="76" height="12" rx="5" fill="#94304a" />
    <text x="80" y="146" textAnchor="middle" fontSize="12" fontWeight="900" letterSpacing="2" fill="#f6e3cc" fontFamily="system-ui, sans-serif">CUT</text>
  </svg>;
}

/** Keeps the hint bubble inside the card: in a right-to-left row the first spot is at the right edge, the last at the left. */
function hintEdge(pos: number, total: number) { return total > 1 && pos === 0 ? "right-[-6px]" : total > 1 && pos === total - 1 ? "left-[-6px]" : "left-1/2 -translate-x-1/2"; }
function tailEdge(pos: number, total: number) { return total > 1 && pos === 0 ? "right-[30px]" : total > 1 && pos === total - 1 ? "left-[30px]" : "left-1/2 -translate-x-1/2"; }

const HUES = ["#f5c451", "#8fd0ff", "#e8798a", "#b98cff", "#58cc7a", "#ffb36b"];
const initial = (n: string) => Array.from(n.trim())[0] ?? "؟";

/**
 * friends: names of people already in the tree, newest first. slots: how many empty seeds to show.
 * line: the one short sentence above the plant. onSeed: what tapping an empty seed does.
 * fresh: how many of the newest friends joined since the member last looked (they get a "new" mark
 * and a short "your tree grew" moment). levels and progress say who came how, and how far the next prize is.
 */
export default function GrowTree({ friends, slots, stage, line, onSeed, seedLabel, fresh = 0, levels, progress, beside }: {
  friends: readonly string[]; slots: number; stage: number; line: string; onSeed: () => void; seedLabel: string;
  fresh?: number; levels?: { direct: number; level2: number }; progress?: { have: number; target: number };
  /** Something small that sits on the plant's other side, such as the "how it works" story circle. */
  beside?: ReactNode;
}) {
  const {lang,dir,t,locale} = useClubLanguage();
  const reduced = useReducedMotion();
  const shown = friends.slice(0, 4);
  const empty = Math.max(0, Math.min(5 - shown.length, slots));
  const sad = friends.length === 0;
  const newOnes = Math.max(0, Math.min(fresh, shown.length));
  const newNames = shown.slice(0, newOnes).join(t(" و"," and "));
  return <section aria-label={t("شجرتك", "Your tree")} data-testid="club-grow-tree" className="flex flex-col items-center text-center">
    {newOnes > 0 && <motion.p role="status" data-testid="club-tree-grew"
      className="mb-2 rounded-full bg-[#58cc7a] px-4 py-1.5 text-[14px] font-black text-[#0b2a15] shadow-[0_3px_0_#2e9a4f]"
      initial={reduced ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 14 }}>
      🌱 {t("شجرتك كبرت!","Your tree grew!")} {newNames} {newOnes === 1 ? t("دخل", "joined") : t("دخلوا", "joined")} {t("بكودك","with your code")}
    </motion.p>}
    <motion.p className="text-[19px] font-black leading-8 text-[#ffe3b0] [text-shadow:0_2px_0_#140c11]" data-testid="club-grow-line"
      initial={reduced ? false : { opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }}>{line}</motion.p>
    <div className="mt-3 flex items-end justify-center gap-1">
      <motion.div className="-me-3 mb-1" initial={reduced ? false : { x: 24, opacity: 0, rotate: 8 }} animate={{ x: 0, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 15, delay: 0.35 }}><Shanabo mood={sad ? "oops" : "happy"} size={76} /></motion.div>
      <motion.div style={{ transformOrigin: "50% 92%" }} initial={reduced ? false : { scale: 0.55, y: 10, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.15 }}><Plant stage={stage} /></motion.div>
      {beside && <motion.div className="ms-1 self-start pt-2" data-testid="club-grow-beside" initial={reduced ? false : { scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 16, delay: 0.5 }}>{beside}</motion.div>}
    </div>
    <ul className={(empty > 0 ? "mt-12" : "mt-4") + " flex flex-wrap items-center justify-center gap-3"} aria-label={t("أصحابك في الشجرة", "Friends in your tree")}>
      {shown.map((f, i) => <motion.li key={f + i} data-testid={i < newOnes ? "club-friend-new" : "club-friend"}
        initial={reduced ? false : { scale: 0 }} animate={i < newOnes && !reduced ? { scale: [0, 1.25, 1] } : { scale: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 18, delay: i * 0.08 }}
        className={"relative grid h-14 w-14 place-items-center rounded-full text-[20px] font-black text-[#1b0f14] shadow-[0_4px_0_rgba(0,0,0,.35)]" + (i < newOnes ? " ring-4 ring-[#58cc7a] ring-offset-2 ring-offset-[#2b1720]" : "")}
        style={{ background: HUES[i % HUES.length] }} title={f} aria-label={i < newOnes ? t(`${f} (جديد)`,`${f} (new)`) : f}>{initial(f)}
        {i < newOnes && <span aria-hidden="true" className="absolute -top-2 rounded-full bg-[#58cc7a] px-1.5 text-[10px] font-black leading-4 text-[#0b2a15]">{t("جديد", "New")}</span>}
      </motion.li>)}
      {Array.from({ length: empty }, (_, i) => <motion.li key={"seed" + i} className="relative"
        initial={reduced ? false : { scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 16, delay: 0.3 + (shown.length + i) * 0.08 }}>
        {i === 0 && <span aria-hidden="true" className={"pointer-events-none absolute -top-10 z-10 " + hintEdge(shown.length, shown.length + empty)}>
          <motion.span data-testid="club-seed-hint"
            className="relative block whitespace-nowrap rounded-full bg-[#58cc7a] px-3 py-1 text-[12px] font-black text-[#0b2a15] shadow-[0_3px_0_#2e9a4f]"
            initial={reduced ? false : { opacity: 0, y: 6 }} animate={reduced ? { opacity: 1 } : { opacity: 1, y: [0, -4, 0] }}
            transition={reduced ? undefined : { opacity: { delay: 0.9 }, y: { duration: 1.6, repeat: Infinity, ease: "easeInOut", delay: 0.9 } }}>
            {t("دوس هنا عشان تكبر","Tap here to grow")}
            <span className={"absolute -bottom-1 h-2.5 w-2.5 rotate-45 bg-[#58cc7a] " + tailEdge(shown.length, shown.length + empty)} />
          </motion.span>
        </span>}
        <button type="button" onClick={onSeed} aria-label={seedLabel} data-testid="club-seed"
          className="relative grid h-14 w-14 place-items-center rounded-full border-2 border-dashed border-[#58cc7a] bg-[#58cc7a]/10 text-[#8fe3a6] [touch-action:manipulation] active:translate-y-[2px]">
          {!reduced && i === 0 && <motion.span aria-hidden="true" className="absolute inset-0 rounded-full bg-[#58cc7a]/30 blur-md"
            animate={{ opacity: [0.2, 0.7, 0.2] }} transition={{ duration: 2, repeat: Infinity }} />}
          <Plus className="relative h-7 w-7" strokeWidth={3} aria-hidden="true" />
        </button>
      </motion.li>)}
    </ul>
    {levels && (levels.direct > 0 || levels.level2 > 0) && <p data-testid="club-tree-levels" className="mt-3 text-[13px] font-bold text-[#e7cfb9]">
      {levels.direct} {t("جم بكودك","joined with your code")}{levels.level2 > 0 ? t(` · ${levels.level2} جم عن طريق أصحابك`,` · ${levels.level2} joined through your friends`) : ""}
    </p>}
    {progress && progress.target > 0 && <div className="mt-2 w-full max-w-[260px]" data-testid="club-tree-progress"
      role="progressbar" aria-valuemin={0} aria-valuemax={progress.target} aria-valuenow={Math.min(progress.have, progress.target)} aria-label={t("لحد الجايزة الجاية", "Towards your next reward")}>
      <div className="h-2.5 overflow-hidden rounded-full bg-black/30">
        <motion.div className="h-full rounded-full bg-[#58cc7a]" initial={reduced ? false : { width: 0 }}
          animate={{ width: `${Math.min(100, Math.round((progress.have / progress.target) * 100))}%` }} transition={{ duration: 0.9, ease: "easeOut", delay: 0.4 }} />
      </div>
      <p className="mt-1 text-[12px] text-[#e7cfb9] tabular-nums">{Math.min(progress.have, progress.target)} {t("من","of")} {progress.target}</p>
    </div>}
  </section>;
}
