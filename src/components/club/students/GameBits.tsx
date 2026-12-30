"use client";
/**
 * The game pieces of the school and crew pages: the top HUD (level, discount, XP bar), the quest log,
 * the level road, the podium and the level-up moment. Each takes the page's theme, so schools stay
 * gold on maroon and crews teal on navy. Every text color here was checked against its own background.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Crown, Gem, Lock, Sparkles, Trophy } from "lucide-react";
import { playCutSound } from "@/lib/sound/cutSounds";
import type { ClubSchool } from "@/lib/club/clubSchool";
import { THEME, type StudentKind } from "../studentTheme";

const ar = (n: number) => n.toLocaleString("ar-EG");
const BAR: Record<StudentKind, string> = {
  SCHOOL: "bg-[linear-gradient(270deg,#f5c451,#ffe08a)]",
  UNIVERSITY: "bg-[linear-gradient(270deg,#5ee6d6,#8b8cff)]",
};
const GLOW: Record<StudentKind, string> = { SCHOOL: "#f5c451", UNIVERSITY: "#5ee6d6" };

/** The bar fills from empty when the page opens, so progress reads as earned. */
export function XpBar({ kind, value, max, label, testId }: { kind: StudentKind; value: number; max: number; label: string; testId?: string }) {
  const reduced = useReducedMotion();
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 100;
  return <div className="h-3.5 overflow-hidden rounded-full bg-black/40 ring-1 ring-white/10" role="progressbar" aria-label={label}
    aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} data-testid={testId}>
    <motion.div className={"h-full rounded-full " + BAR[kind]} initial={reduced ? false : { width: 0 }} animate={{ width: pct + "%" }}
      transition={{ duration: 1.1, ease: [0.2, 0.8, 0.2, 1], delay: 0.15 }} />
  </div>;
}

/** Top of the page: what you're in, your level, the discount, and how far the next one is. */
export function Hud({ kind, tag, title, sub, level, percent, open, xp, xpLine, story }: {
  kind: StudentKind; tag: string; title: string; sub?: ReactNode; level: number; percent: number; open: boolean;
  xp: { value: number; max: number; label: string } | null; xpLine: string; story?: ReactNode;
}) {
  const t = THEME[kind];
  return <section className={"relative overflow-hidden rounded-[28px] border p-4 sm:p-5 " + t.box} data-testid="club-student-hud">
    <span aria-hidden="true" className="pointer-events-none absolute -top-16 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full opacity-25 blur-3xl" style={{ background: GLOW[kind] }} />
    <div className="relative flex items-start gap-3">
      <div className="relative grid h-[68px] w-[60px] shrink-0 place-items-center" data-testid="club-student-level" aria-label={`المستوى ${ar(level)}`}>
        <svg viewBox="0 0 60 68" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d="M30 2 L56 12 V34 C56 50 44 61 30 66 C16 61 4 50 4 34 V12 Z" fill={GLOW[kind]} />
          <path d="M30 8 L50 16 V34 C50 46 41 55 30 59 C19 55 10 46 10 34 V16 Z" fill="#000" fillOpacity=".18" />
        </svg>
        <span className={"relative text-center leading-none " + (kind === "SCHOOL" ? "text-[#2a1420]" : "text-[#04221f]")}>
          <span className="block text-[10.5px] font-black">مستوى</span>
          <span className="block text-[24px] font-black">{ar(level)}</span>
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <span className={"inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-bold " + t.panel + " " + t.soft}>{tag}</span>
        <h1 className="mt-1 truncate text-[21px] font-black leading-8">{title}</h1>
        {sub && <p className={"truncate text-[13.5px] " + t.soft}>{sub}</p>}
      </div>
      <div data-testid="club-school-percent" className={"shrink-0 rounded-2xl px-3 py-2 text-center " + t.primary}>
        {open ? <><span className="block text-[28px] font-black leading-8">{ar(percent)}%</span><span className="block text-[11.5px] font-bold">خصمكم</span></>
          : <><span className="block text-[15px] font-black leading-6">لسه</span><span className="block text-[11.5px] font-bold">ما بدأش</span></>}
      </div>
    </div>
    {xp && <div className="relative mt-4"><XpBar kind={kind} value={xp.value} max={xp.max} label={xp.label} testId="club-student-xp" /></div>}
    <p className={"relative mt-2 text-[14px] font-bold leading-6 " + t.accentText} data-testid="club-school-next">{xpLine}</p>
    {story && <div className="relative mt-3">{story}</div>}
  </section>;
}

export type Quest = { id: string; title: string; detail?: string; reward?: string; state: "done" | "now" | "locked" };

/** Every step from joining to the top level: done ones ticked, the one to do now lit, the rest locked. */
export function QuestLog({ kind, quests }: { kind: StudentKind; quests: readonly Quest[] }) {
  const t = THEME[kind];
  const done = quests.filter((q) => q.state === "done").length;
  return <section className={"rounded-[24px] border p-4 " + t.line + " " + t.panel} data-testid="club-student-quests" aria-label="المهمات">
    <div className="flex items-center justify-between">
      <h2 className="text-[16px] font-black">المهمات</h2>
      <span className={"rounded-full px-2.5 py-0.5 text-[12.5px] font-black " + t.chip}>{ar(done)} من {ar(quests.length)}</span>
    </div>
    <ol className="mt-3 space-y-2">
      {quests.map((q, i) => {
        const now = q.state === "now", ok = q.state === "done";
        return <motion.li key={q.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * i }}
          data-state={q.state}
          className={"flex items-center gap-3 rounded-2xl border px-3 py-2.5 " + (now ? "border-2 " + t.step : ok ? "border-[#58cc7a]/40 bg-[#58cc7a]/10" : "border-white/8 bg-black/20")}>
          <span className={"grid h-9 w-9 shrink-0 place-items-center rounded-full text-[14px] font-black " +
            (ok ? "bg-[#58cc7a] text-[#0b2a15]" : now ? t.chip + " motion-safe:animate-pulse" : "bg-white/10 " + t.soft)}>
            {ok ? <Check size={17} aria-hidden="true" /> : now ? ar(i + 1) : <Lock size={15} aria-hidden="true" />}</span>
          <span className="min-w-0 flex-1">
            <span className={"block text-[14.5px] font-black leading-6 " + (ok ? "text-[#c9f5d6] line-through decoration-[#58cc7a]/60" : now ? "" : t.soft)}>{q.title}</span>
            {q.detail && <span className={"block text-[12.5px] leading-5 " + t.soft}>{q.detail}</span>}
          </span>
          {q.reward && <span className={"shrink-0 rounded-full px-2 py-0.5 text-[12px] font-black " + (ok ? "bg-[#58cc7a]/20 text-[#c9f5d6]" : now ? t.chip : "bg-white/10 " + t.soft)}>{q.reward}</span>}
        </motion.li>;
      })}
    </ol>
  </section>;
}

export type RoadNode = { members: number; percent: number; gem?: boolean; state: "done" | "now" | "locked" };

/** The level road: one stop per level, with the discount on it and the members it needs under it. */
export function LevelRoad({ kind, nodes, unit, title }: { kind: StudentKind; nodes: readonly RoadNode[]; unit: string; title: string }) {
  const t = THEME[kind];
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>("[data-state=now]");
    el?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [nodes]);
  return <section className={"rounded-[24px] border p-4 " + t.line + " " + t.panel} data-testid="club-student-road" aria-label={title}>
    <h2 className="flex items-center gap-2 text-[16px] font-black"><Trophy size={16} className={t.accentIcon} aria-hidden="true" />{title}</h2>
    <ol ref={ref} className="relative mt-4 flex gap-1 overflow-x-auto pb-2 [scrollbar-width:none]">
      {nodes.map((n, i) => {
        const now = n.state === "now", ok = n.state === "done", last = i === nodes.length - 1;
        return <li key={n.members + "-" + i} data-state={n.state} className="relative flex w-[74px] shrink-0 flex-col items-center">
          {!last && <span aria-hidden="true" className={"absolute top-6 h-1 w-[78px] rounded-full " + (ok ? BAR[kind] : "bg-white/15")} style={{ left: -41 }} />}
          <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.06 * i, type: "spring", stiffness: 420, damping: 18 }}
            className={"relative z-10 grid h-[52px] w-[52px] place-items-center rounded-full border-[3px] text-[14px] font-black " +
              (ok ? t.chip + " border-transparent" : now ? "border-current bg-black/50 " + t.accentText : "border-white/15 bg-black/40 " + t.soft)}
            style={now ? { boxShadow: `0 0 0 4px ${GLOW[kind]}33, 0 0 22px ${GLOW[kind]}88` } : undefined}>
            {last && !ok ? <Crown size={20} aria-hidden="true" /> : <span dir="ltr">{ar(n.percent)}%</span>}
            {n.gem && <span className="absolute -top-1.5 -right-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#b3a8ff] text-[#1c1450]"><Gem size={11} aria-hidden="true" /></span>}
          </motion.span>
          <span className={"mt-1.5 text-center text-[12px] font-bold leading-4 " + (now ? t.accentText : t.soft)}>
            {now ? "الجاي" : last && !ok ? `${ar(n.percent)}%` : ""}
            <span className="block">{ar(n.members)} {unit}</span></span>
        </li>;
      })}
    </ol>
  </section>;
}

/** Top three on a podium, the rest in a list. Your own school or crew is marked. */
export function Podium({ kind, board, title }: { kind: StudentKind; board: ClubSchool["board"]; title: string }) {
  const t = THEME[kind];
  if (board.length < 2) return null;
  const top = board.slice(0, 3);
  const order = [top[1], top[0], top[2]].filter(Boolean) as typeof top;
  const h = (rank: number) => (rank === 0 ? "h-24" : rank === 1 ? "h-16" : "h-12");
  const medal = ["bg-[#f5c451] text-[#2a1420]", "bg-[#d9dde1] text-[#1b1411]", "bg-[#cf9466] text-[#1b1411]"];
  return <section className={"rounded-[24px] border p-4 " + t.line + " " + t.panel} data-testid="club-school-board" aria-label={title}>
    <h2 className="flex items-center gap-2 text-[16px] font-black"><Trophy size={16} className={t.accentIcon} aria-hidden="true" />{title}</h2>
    <div className="mt-4 grid grid-cols-3 items-end gap-2">
      {order.map((b) => {
        const rank = board.indexOf(b);
        return <motion.div key={b.id} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.12 * (2 - rank), type: "spring", stiffness: 260, damping: 20 }}
          className="flex min-w-0 flex-col items-center">
          {rank === 0 && <Crown size={20} className="text-[#ffe08a]" aria-hidden="true" />}
          <span className={"mt-1 line-clamp-2 min-h-10 text-center text-[12.5px] font-bold leading-5 " + (b.mine ? t.accentText : "")}>{b.name}{b.mine ? " (إنتو)" : ""}</span>
          <span className="text-[12px] tabular-nums text-[#fff6ea]">{ar(b.percent)}% · {ar(b.activeMembers)}</span>
          <div className={"mt-1 grid w-full place-items-start justify-center rounded-t-2xl pt-2 " + h(rank) + " " + (b.mine ? t.chip : "bg-white/10")}>
            <span className={"grid h-8 w-8 place-items-center rounded-full text-[14px] font-black " + medal[rank]}>{ar(rank + 1)}</span>
          </div>
        </motion.div>;
      })}
    </div>
    {board.length > 3 && <ol className="mt-3 space-y-1.5">{board.slice(3).map((b, i) =>
      <li key={b.id} className={"flex items-center gap-3 rounded-2xl px-3 py-2 text-[14px] " + (b.mine ? "border font-black " + t.step : "bg-black/20 " + t.soft)}>
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-[13px] font-black">{ar(i + 4)}</span>
        <span className="min-w-0 flex-1 truncate">{b.name}{b.mine ? " · إنتو هنا" : ""}</span>
        <span className="shrink-0 tabular-nums">{ar(b.activeMembers)} · {ar(b.percent)}%</span></li>)}</ol>}
  </section>;
}

/** Remembers the last discount seen on this device; a higher one now opens the level-up moment once. */
export function useLevelUp(key: string | null, percent: number, open: boolean) {
  const [shown, setShown] = useState<{ from: number; to: number } | null>(null);
  useEffect(() => {
    if (!key) return;
    const now = open ? percent : 0;
    try {
      if (new URLSearchParams(window.location.search).get("celebrate") === "1") { setShown({ from: Math.max(0, now - 1), to: now }); return; }
      const k = "cutclub-student-last-v1-" + key;
      const before = Number(window.localStorage.getItem(k) ?? NaN);
      if (Number.isFinite(before) && now > before) setShown({ from: before, to: now });
      window.localStorage.setItem(k, String(now));
    } catch { /* private mode: no celebration */ }
  }, [key, percent, open]);
  return { shown, close: () => setShown(null) };
}

/** The level-up moment: a burst, the new discount counting in, a sound, and one button. */
export function LevelUp({ kind, shown, onClose, line }: { kind: StudentKind; shown: { from: number; to: number } | null; onClose: () => void; line: string }) {
  const t = THEME[kind];
  const reduced = useReducedMotion();
  useEffect(() => { if (shown) playCutSound("tier", "club"); }, [shown]);
  return <AnimatePresence>
    {shown && <motion.div role="dialog" aria-modal="true" aria-label="مستوى جديد" data-testid="club-student-levelup"
      className="fixed inset-0 z-[80] grid place-items-center bg-black/75 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div onClick={(e) => e.stopPropagation()} initial={reduced ? false : { scale: 0.6, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 300, damping: 16 }}
        className={"relative w-full max-w-sm overflow-hidden rounded-[32px] border-2 p-6 text-center " + t.box}>
        {!reduced && <motion.span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[34%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 opacity-30"
          style={{ background: `repeating-conic-gradient(${GLOW[kind]} 0deg 10deg, transparent 10deg 30deg)` }}
          animate={{ rotate: 360 }} transition={{ duration: 16, repeat: Infinity, ease: "linear" }} />}
        <Sparkles size={30} className={"relative mx-auto " + t.accentIcon} aria-hidden="true" />
        <p className={"relative mt-2 text-[14px] font-black tracking-wide " + t.accentText}>مستوى جديد!</p>
        <p className="relative mt-1 text-[54px] font-black leading-[1.1]" dir="ltr">{ar(shown.to)}%</p>
        <p className={"relative text-[14px] " + t.soft}>كان {ar(shown.from)}%</p>
        <p className="relative mt-3 text-[16px] font-bold leading-7">{line}</p>
        <button type="button" onClick={onClose} data-testid="club-student-levelup-ok"
          className={"relative mt-5 h-14 w-full rounded-2xl text-[17px] font-black active:translate-y-[4px] " + t.primary}>يلا بينا</button>
      </motion.div>
    </motion.div>}
  </AnimatePresence>;
}
