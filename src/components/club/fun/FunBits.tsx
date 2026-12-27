"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useReducedMotion } from "framer-motion";
import { useClubLanguage } from "../clubLanguage";
import Shanabo, { type ShanaboMood } from "./Shanabo";



/** A number that counts up from zero the first time it shows, and pops when it changes. */
export function CountUp({ value, className = "", testId }: { value: number; className?: string; testId?: string }) {
  const {locale} = useClubLanguage();
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);
  const prev = useRef<number>(reduced ? value : 0);
  useEffect(() => {
    if (reduced) { setShown(value); prev.current = value; return; }
    const controls = animate(prev.current, value, {
      duration: Math.min(1.2, 0.4 + Math.abs(value - prev.current) / 400),
      ease: "easeOut",
      onUpdate: v => setShown(Math.round(v)),
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, reduced]);
  return <motion.span key={value} dir="ltr" data-testid={testId} className={"inline-block tabular-nums " + className}
    initial={reduced ? false : { scale: 0.85 }} animate={{ scale: [0.85, 1.12, 1] }} transition={{ duration: 0.45 }}>
    {new Intl.NumberFormat(locale, {maximumFractionDigits:2}).format(shown)}
  </motion.span>;
}

/** The mascot with a speech bubble beside it. */
export function MascotSays({ mood = "idle", size = 96, children, tone = "dark" }: {
  mood?: ShanaboMood; size?: number; children: ReactNode; tone?: "dark" | "light";
}) {
  const reduced = useReducedMotion();
  return <div className="flex items-end gap-3" data-testid="club-mascot-says">
    <div className="relative shrink-0">
      <div aria-hidden="true" className="absolute inset-2 rounded-full bg-[#f2c46d]/20 blur-xl" />
      <Shanabo mood={mood} size={size} className="relative" />
    </div>
    <motion.div role="status"
      initial={reduced ? false : { opacity: 0, y: 8, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 22, delay: 0.15 }}
      className={"relative mb-4 max-w-[19rem] rounded-2xl border-2 px-4 py-3 text-sm font-bold leading-7 " +
        (tone === "light" ? "border-[#2b121b]/10 bg-white text-[#2b121b]" : "border-[#e6c5a5]/25 bg-[#2a1820] text-[#fff3e6]")}>
      {/* bubble tail, pointing at the mascot (right side in RTL) */}
      <span aria-hidden="true" className={"absolute -right-[9px] bottom-4 h-4 w-4 rotate-45 border-b-2 border-r-2 " +
        (tone === "light" ? "border-[#2b121b]/10 bg-white" : "border-[#e6c5a5]/25 bg-[#2a1820]")} />
      {children}
    </motion.div>
  </div>;
}

/** A thick, rounded progress bar that fills with a spring and a moving shine. */
export function XpBar({ value, max, label, color = "#f2c46d", testId }: {
  value: number; max: number; label: string; color?: string; testId?: string;
}) {
  const reduced = useReducedMotion();
  const pct = max <= 0 ? 100 : Math.max(0, Math.min(100, Math.round((value / max) * 100)));
  return <div className="relative h-5 overflow-hidden rounded-full bg-black/35 ring-1 ring-white/10"
    role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} data-testid={testId}>
    <motion.div className="relative h-full rounded-full" style={{ background: color }}
      initial={reduced ? false : { width: "0%" }} animate={{ width: Math.max(pct, 4) + "%" }}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 90, damping: 18, delay: 0.2 }}>
      <span aria-hidden="true" className="absolute inset-x-2 top-1 h-1.5 rounded-full bg-white/45" />
      {!reduced && <motion.span aria-hidden="true" className="absolute inset-y-0 w-10 bg-white/30 blur-[2px]"
        animate={{ left: ["-20%", "120%"] }} transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 2.4 }} />}
    </motion.div>
  </div>;
}

/** Children rise in one after another. */
export function Stagger({ children, className = "", delay = 0.06 }: { children: ReactNode[]; className?: string; delay?: number }) {
  const reduced = useReducedMotion();
  return <div className={className}>
    {children.map((c, i) => <motion.div key={i}
      initial={reduced ? false : { opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 24, delay: i * delay }}>{c}</motion.div>)}
  </div>;
}

/** A friendly line from the mascot that changes by day, so the screen never feels the same twice. */
export function lineOfTheDay(lines: readonly string[], seed = new Date()): string {
  const day = Math.floor(seed.getTime() / 86_400_000);
  return lines[((day % lines.length) + lines.length) % lines.length];
}

/** A panel that slides up from the bottom for one decision, above the tab bar and the phone's home bar. */
export function BottomSheet({ open, title, onClose, children, testId }: {
  open: boolean; title: string; onClose: () => void; children: ReactNode; testId?: string;
}) {
  const {lang,dir,t,locale} = useClubLanguage();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return <div className="fixed inset-0 z-[85] flex items-end justify-center [touch-action:manipulation]" data-testid={testId}>
    <button type="button" aria-label={t("إغلاق", "Close")} onClick={onClose} className="absolute inset-0 bg-black/70" />
    <motion.div ref={ref} role="dialog" aria-modal="true" aria-label={title} dir={dir}
      initial={reduced ? false : { y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 34 }}
      className="relative w-full max-w-[560px] rounded-t-[28px] border-t-2 border-[#ffffff1a] bg-[#1d1319] px-5 pt-3 pb-[calc(20px+env(safe-area-inset-bottom))]">
      <span aria-hidden="true" className="mx-auto mb-4 block h-1.5 w-12 rounded-full bg-white/20" />
      <p className="mb-3 text-[19px] font-black text-[#fff6ea]">{title}</p>
      {children}
    </motion.div>
  </div>;
}

/** A quiet "more" row that opens in place, so details stay out of the way until asked for. */
export function More({ title, children, testId }: { title: string; children: ReactNode; testId?: string }) {
  return <details className="group rounded-2xl border-2 border-[#ffffff14] bg-[#1d1319]" data-testid={testId}>
    <summary className="flex h-14 cursor-pointer list-none items-center justify-between px-4 text-[15px] font-bold text-[#f3dcc6] [touch-action:manipulation] [&::-webkit-details-marker]:hidden">
      {title}<span aria-hidden="true" className="text-xl transition-transform group-open:rotate-180">⌄</span>
    </summary>
    <div className="px-4 pb-4">{children}</div>
  </details>;
}
