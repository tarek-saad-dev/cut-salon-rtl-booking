"use client";
/**
 * Entrance motion shared by every CUT CLUB screen: things glide in, overshoot a hair and settle
 * into place, one after another. Only transform and opacity move, so nothing around them shifts.
 * With reduced motion everything simply appears.
 */
import { useClubLanguage } from "../clubLanguage";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Coins, Gem } from "lucide-react";

const settle = { type: "spring", stiffness: 340, damping: 19, mass: 0.9 } as const;

/** One block of a screen. `order` sets its place in the line, so blocks arrive top to bottom. */
export function Settle({ order = 0, children, className = "", from = "up", as = "div", testId }: {
  order?: number; children: ReactNode; className?: string; from?: "up" | "pop"; as?: "div" | "li"; testId?: string;
}) {
  const reduced = useReducedMotion();
  const start = from === "pop" ? { opacity: 0, scale: 0.6 } : { opacity: 0, y: 18, scale: 0.96 };
  const Tag = as === "li" ? motion.li : motion.div;
  return <Tag className={className} data-settle="" data-testid={testId}
    initial={reduced ? false : start} animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ ...settle, delay: 0.04 + Math.min(order, 10) * 0.07 }}>{children}</Tag>;
}

/** A gem that turns slowly in place, like a jewel catching the light. */
export function SpinGem({ className = "h-5 w-5", testId }: { className?: string; testId?: string }) {
  const reduced = useReducedMotion();
  return <motion.span aria-hidden="true" className="inline-grid place-items-center [perspective:200px]" data-testid={testId}
    animate={reduced ? undefined : { rotateY: [0, 360] }}
    transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 1.4, ease: "easeInOut" }}>
    <Gem className={className} />
  </motion.span>;
}

/** A coin that hops now and then. */
export function HopCoin({ className = "h-5 w-5 text-[#f5c451]" }: { className?: string }) {
  const reduced = useReducedMotion();
  return <motion.span aria-hidden="true" className="inline-grid place-items-center"
    animate={reduced ? undefined : { y: [0, -4, 0], rotate: [0, -12, 0] }}
    transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 3.2, ease: "easeOut" }}>
    <Coins className={className} />
  </motion.span>;
}


/** A price as icons and bold numbers: "🪙 ٤٠ + 💎 ١", never a line of plain words. */
export function Price({ coins = 0, gems = 0, size = "md" }: { coins?: number; gems?: number; size?: "md" | "lg" }) {
  const n = size === "lg" ? "text-[30px]" : "text-[17px]";
  const i = size === "lg" ? "h-7 w-7" : "h-[18px] w-[18px]";
  const {t,locale} = useClubLanguage();
  const ar = (value:number) => value.toLocaleString(locale);
  return <span className="inline-flex items-center gap-2 font-black leading-none" data-testid="club-price">
    {coins > 0 && <span className="inline-flex items-center gap-1 text-[#ffe3b0]"><Coins className={i + " text-[#f5c451]"} aria-hidden="true" /><span className={n}>{ar(coins)}</span><span className="sr-only">{t("كوين","coins")}</span></span>}
    {coins > 0 && gems > 0 && <span className="text-[#a99592]" aria-hidden="true">+</span>}
    {gems > 0 && <span className="inline-flex items-center gap-1 text-[#e2ccff]"><Gem className={i + " text-[#d1b3ff]"} aria-hidden="true" /><span className={n}>{ar(gems)}</span><span className="sr-only">{gems === 1 ? t("جوهرة","gem") : t("جواهر","gems")}</span></span>}
  </span>;
}
