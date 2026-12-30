"use client";
/**
 * The hero of CUT CLUB: a branch that climbs from the member toward a big gift.
 * Every circle on the branch is one friend who comes with the member's code; the reward under it is
 * what the member will have earned by then, so the numbers grow as the branch climbs. The last spot
 * is a glowing gift chest with the whole total. Shanabo stands at the root and explains it in turns.
 */
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Coins, Gem, Plus } from "lucide-react";
import { useClubLanguage } from "../clubLanguage";
import Shanabo from "./Shanabo";
import { friendsWord, type ActiveTree } from "./useClubData";

/**
 * What the member gets for each friend who pays a first invoice with their code. It comes from the
 * approved coins program in the cashier system (25 coins) plus the gem per new paying friend, and is
 * not part of the tree answer, so it lives here.
 */
export const PER_FRIEND = { coins: 25, gems: 1 } as const;
/** Used only while the tree has not loaded: the cashier system's first tree prize (5 friends, 25 coins). */
const FIRST_STEP = { size: 5, coins: 25, gems: 0 } as const;

const HUES = ["#f5c451", "#8fd0ff", "#e8798a", "#b98cff", "#58cc7a", "#ffb36b"];
const initial = (n: string) => Array.from(n.trim())[0] ?? "؟";

export type PathSpot =
  | { kind: "friend"; name: string; fresh: boolean }
  | { kind: "seed"; gain: { coins: number; gems: number }; first: boolean }
  | { kind: "gift"; gain: { coins: number; gems: number }; bonus: { coins: number; gems: number }; reached: boolean; target: number };

/**
 * The spots between the last prize reached and the next one: friends already in, empty seeds with what
 * the member will have earned by then, and the gift. A long stretch shows the next four friends only.
 */
export function pathSpots(tree: ActiveTree | null, friendsOldestFirst: readonly string[], fallbackSize: number, fresh: number): {
  spots: PathSpot[]; needed: number; skipped: number;
} {
  const size = tree ? tree.size : fallbackSize;
  const next = tree ? tree.milestones.next : size < FIRST_STEP.size ? { ...FIRST_STEP, needed: FIRST_STEP.size - size } : null;
  if (!next) return { spots: [], needed: 0, skipped: 0 };
  const steps = tree ? tree.milestones.steps : [];
  const base = Math.max(0, ...steps.filter(s => s.size <= size).map(s => s.size));
  const span = Math.max(1, next.size - base);
  const inWindow = Math.max(0, size - base);
  const gainFor = (k: number) => ({ coins: k * PER_FRIEND.coins, gems: k * PER_FRIEND.gems });
  const spots: PathSpot[] = [];
  let skipped = 0;
  if (span <= 5) {
    const names = friendsOldestFirst.slice(-inWindow);
    for (let i = 0; i < span - 1; i++) {
      if (i < inWindow) spots.push({ kind: "friend", name: names[i] ?? "؟", fresh: i >= inWindow - fresh });
      else spots.push({ kind: "seed", gain: gainFor(i + 1 - inWindow), first: i === inWindow });
    }
  } else {
    for (let i = 1; i <= 4; i++) spots.push({ kind: "seed", gain: gainFor(i), first: i === 1 });
    skipped = next.needed - 5;
  }
  spots.push({ kind: "gift", gain: gainFor(next.needed), bonus: { coins: next.coins, gems: next.gems }, reached: false, target: next.size });
  return { spots, needed: next.needed, skipped };
}

function Reward({ coins, gems, big = false }: { coins: number; gems: number; big?: boolean }) {
  const { locale } = useClubLanguage();
  const n = (v: number) => v.toLocaleString(locale);
  const i = big ? "h-[18px] w-[18px]" : "h-3 w-3";
  return <span className={"flex flex-col items-center font-black leading-none tabular-nums " + (big ? "gap-1 text-[18px]" : "gap-0.5 text-[12px]")}>
    {coins > 0 && <span className="inline-flex items-center gap-0.5 text-[#ffe3b0]"><Coins className={i + " text-[#f5c451]"} aria-hidden="true" />{n(coins)}</span>}
    {gems > 0 && <span className="inline-flex items-center gap-0.5 text-[#e2ccff]"><Gem className={i + " text-[#d1b3ff]"} aria-hidden="true" />{n(gems)}</span>}
  </span>;
}

/** A gift chest that bounces, opens its lid a crack and sends light out from behind. */
export function GiftChest({ size = 74, open = false }: { size?: number; open?: boolean }) {
  const reduced = useReducedMotion();
  return <span className="relative grid place-items-center" style={{ width: size, height: size }} aria-hidden="true">
    {!reduced && <motion.span className="absolute inset-[-30%] rounded-full"
      style={{ background: "conic-gradient(from 0deg, transparent 0 10%, rgba(245,196,81,.45) 12% 16%, transparent 18% 35%, rgba(245,196,81,.45) 37% 41%, transparent 43% 60%, rgba(245,196,81,.45) 62% 66%, transparent 68% 85%, rgba(245,196,81,.45) 87% 91%, transparent 93%)" }}
      animate={{ rotate: 360 }} transition={{ duration: 9, repeat: Infinity, ease: "linear" }} />}
    <span className="absolute inset-[8%] rounded-full bg-[#f5c451]/25 blur-lg" />
    <motion.svg viewBox="0 0 100 100" width={size} height={size} className="relative"
      animate={reduced ? undefined : { y: [0, -6, 0], rotate: [0, -3, 3, 0] }} transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 1.6, ease: "easeOut" }}>
      <rect x="14" y="46" width="72" height="44" rx="8" fill="#b8402f" />
      <rect x="14" y="46" width="72" height="12" fill="#8f2e22" />
      <rect x="44" y="46" width="12" height="44" fill="#f5c451" />
      <motion.g style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
        animate={reduced ? undefined : open ? { rotate: -18, y: -8 } : { rotate: [0, 0, -10, 0], y: [0, 0, -5, 0] }}
        transition={open ? { duration: 0.4 } : { duration: 1.1, repeat: Infinity, repeatDelay: 1.6 }}>
        <rect x="8" y="30" width="84" height="18" rx="6" fill="#d9523d" />
        <rect x="44" y="30" width="12" height="18" fill="#ffd66b" />
        <path d="M50 30 C36 14 24 22 34 30 Z M50 30 C64 14 76 22 66 30 Z" fill="#ffd66b" stroke="#c9922e" strokeWidth="2" />
      </motion.g>
      <circle cx="26" cy="22" r="3" fill="#fff3c4" /><circle cx="80" cy="16" r="2.5" fill="#fff3c4" /><circle cx="88" cy="40" r="2" fill="#fff3c4" />
    </motion.svg>
  </span>;
}

/** Shanabo explains the path in short turns, one line at a time. */
function useTurns(lines: readonly string[], every = 4200) {
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced || lines.length < 2) return;
    const id = window.setInterval(() => setI(v => (v + 1) % lines.length), every);
    return () => window.clearInterval(id);
  }, [lines.length, every, reduced]);
  return lines[Math.min(i, lines.length - 1)];
}

/** The bouncing "tap here" bubble over the next spot. */
function Hint({ top = "-top-9" }: { top?: string }) {
  const { t } = useClubLanguage();
  const reduced = useReducedMotion();
  return <span aria-hidden="true" className={"pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 " + top}>
                <motion.span data-testid="club-seed-hint"
                  className="relative block whitespace-nowrap rounded-full bg-[#58cc7a] px-2.5 py-1 text-[12px] font-black text-[#0b2a15] shadow-[0_3px_0_#2e9a4f]"
                  initial={reduced ? false : { opacity: 0, y: 6 }} animate={reduced ? { opacity: 1 } : { opacity: 1, y: [0, -4, 0] }}
                  transition={reduced ? undefined : { opacity: { delay: 0.9 }, y: { duration: 1.6, repeat: Infinity, ease: "easeInOut", delay: 0.9 } }}>
                  {t("دوس هنا", "Tap here")}
                  <span className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-[#58cc7a]" />
                </motion.span>
              </span>;
}

/**
 * spots: from pathSpots. onSeed: what tapping an empty spot or the gift does (send the code).
 * tips: what Shanabo says, in turns. fresh: friends who joined since the last look.
 */
export default function RewardPath({ spots, needed, skipped, onSeed, seedLabel, tips, freshNames }: {
  spots: readonly PathSpot[]; needed: number; skipped: number; onSeed: () => void; seedLabel: string;
  tips: readonly string[]; freshNames?: string;
}) {
  const { t, locale } = useClubLanguage();
  const reduced = useReducedMotion();
  const tip = useTurns(tips);
  const done = spots.filter(s => s.kind === "friend").length;
  const hasSeed = spots.some(s => s.kind === "seed");
  const filled = spots.length > 1 ? done / (spots.length - 1) : 0;
  const n = (v: number) => v.toLocaleString(locale);
  return <section aria-label={t("طريقك للهدية الكبيرة", "Your path to the big gift")} data-testid="club-reward-path" className="relative">
    {freshNames && <motion.p role="status" data-testid="club-tree-grew"
      className="mx-auto mb-2 w-fit rounded-full bg-[#58cc7a] px-4 py-1.5 text-[14px] font-black text-[#0b2a15] shadow-[0_3px_0_#2e9a4f]"
      initial={reduced ? false : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 14 }}>
      🌱 {t("شجرتك كبرت!", "Your tree grew!")} {freshNames} {t("دخل بكودك", "joined with your code")}
    </motion.p>}

    {/* Shanabo at the root, talking */}
    <div className="flex items-end gap-2">
      <motion.div className="shrink-0" initial={reduced ? false : { x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 15, delay: 0.3 }}><Shanabo mood={done ? "happy" : "wink"} size={62} /></motion.div>
      <div className="relative mb-3 min-h-[52px] flex-1 rounded-2xl border-2 border-[#e6c5a5]/25 bg-[#1d1117] px-3 py-2">
        <span aria-hidden="true" className="absolute -right-[9px] bottom-3 h-4 w-4 rotate-45 border-b-2 border-r-2 border-[#e6c5a5]/25 bg-[#1d1117]" />
        <AnimatePresence mode="wait"><motion.p key={tip} data-testid="club-shanabo-tip" role="status"
          className="relative text-[14px] font-bold leading-6 text-[#fff3e6]"
          initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }}>
          {tip}</motion.p></AnimatePresence>
      </div>
    </div>

    {/* the branch: climbs from the right (first friend) up to the gift on the left */}
    <div className={"relative mt-3 " + (hasSeed ? "h-[168px]" : "h-[140px]")}>
      <svg aria-hidden="true" viewBox="0 0 100 50" preserveAspectRatio="none" className="absolute inset-x-[6%] top-[34px] h-[70px] w-[88%]">
        <path d="M100 46 C75 46 70 30 50 26 C30 22 22 6 0 4" fill="none" stroke="#5a2a3a" strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <motion.path d="M100 46 C75 46 70 30 50 26 C30 22 22 6 0 4" fill="none" stroke="#58cc7a" strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke"
          initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: Math.max(0.04, filled) }} transition={{ duration: 1.1, ease: "easeOut", delay: 0.5 }} />
      </svg>
      <ol className="absolute inset-0 flex items-start justify-between" aria-label={t("أصحابك والجوايز", "Friends and rewards")}>
        {spots.map((s, i) => {
          const lift = Math.round((i / Math.max(1, spots.length - 1)) * 52);
          const sz = s.kind === "gift" ? 74 : 40 + i * 3;
          return <motion.li key={s.kind + i} className="relative flex flex-col items-center" style={{ marginTop: 76 - lift }}
            initial={reduced ? false : { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 16, delay: 0.25 + i * 0.1 }}>
            {s.kind === "friend" && <span data-testid={s.fresh ? "club-friend-new" : "club-friend"} title={s.name}
              aria-label={s.fresh ? t(`${s.name} (جديد)`, `${s.name} (new)`) : s.name}
              className={"relative grid place-items-center rounded-full text-[18px] font-black text-[#1b0f14] shadow-[0_4px_0_rgba(0,0,0,.35)]" + (s.fresh ? " ring-4 ring-[#58cc7a] ring-offset-2 ring-offset-[#2b1720]" : "")}
              style={{ width: sz, height: sz, background: HUES[i % HUES.length] }}>{initial(s.name)}
              <span aria-hidden="true" className="absolute -bottom-1 -left-1 grid h-5 w-5 place-items-center rounded-full bg-[#58cc7a] text-[#0b2a15]"><Check className="h-3.5 w-3.5" strokeWidth={3.5} /></span>
            </span>}
            {s.kind === "seed" && <>
              {s.first && <Hint />}
              <button type="button" onClick={onSeed} aria-label={seedLabel} data-testid="club-seed"
                className={"relative grid place-items-center rounded-full border-2 border-dashed [touch-action:manipulation] active:translate-y-[2px] " +
                  (s.first ? "border-[#58cc7a] bg-[#1f3a28] text-[#8fe3a6]" : "border-[#e6c5a5]/45 bg-[#1d1117] text-[#e6c5a5]")}
                style={{ width: sz, height: sz }}>
                {!reduced && s.first && <motion.span aria-hidden="true" className="absolute inset-0 rounded-full bg-[#58cc7a]/35 blur-md"
                  animate={{ opacity: [0.2, 0.8, 0.2], scale: [1, 1.15, 1] }} transition={{ duration: 1.8, repeat: Infinity }} />}
                <Plus className="relative h-6 w-6" strokeWidth={3} aria-hidden="true" />
              </button>
              <span className="mt-1.5" data-testid="club-path-reward"><Reward coins={s.gain.coins} gems={s.gain.gems} /></span>
            </>}
            {s.kind === "gift" && <>
              {!hasSeed && <Hint top="-top-7" />}
              <button type="button" onClick={onSeed} data-testid="club-seed" data-gift=""
                aria-label={t(`الهدية الكبيرة: ${n(s.gain.coins + s.bonus.coins)} كوين و${n(s.gain.gems + s.bonus.gems)} جواهر. `, `Big gift: ${s.gain.coins + s.bonus.coins} coins and ${s.gain.gems + s.bonus.gems} gems. `) + seedLabel}
                className="relative -mt-4 [touch-action:manipulation] active:translate-y-[2px]"><GiftChest size={sz} /></button>
              <span className="mt-0.5 rounded-xl bg-[#140c11]/80 px-2 py-1 text-center ring-2 ring-[#f5c451]/60" data-testid="club-gift-total">
                <Reward coins={s.gain.coins + s.bonus.coins} gems={s.gain.gems + s.bonus.gems} big />
              </span>
            </>}
          </motion.li>;
        })}
      </ol>
    </div>
    <p className="mt-1 text-center text-[13px] font-bold text-[#e7cfb9]" data-testid="club-path-left">
      {needed === 1 ? t("فاضلك صاحب واحد على الهدية الكبيرة 🎁", "One more friend to the big gift 🎁")
        : t(`فاضلك ${friendsWord(needed)} على الهدية الكبيرة 🎁`, `${needed} more friends to the big gift 🎁`)}
      {skipped > 0 && <span className="block text-[12px] font-normal text-[#c9b2a3]">{t("الأرقام تحت كل دايرة = اللي هتكسبه لحد هناك", "The numbers show what you'll have earned by then")}</span>}
    </p>
  </section>;
}
