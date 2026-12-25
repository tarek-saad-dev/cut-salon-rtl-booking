"use client";
import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";

const COLORS = ["#f2c46d", "#f6e3cc", "#e8798a", "#58cc7a", "#8fd0ff", "#c9a2ff"];

/**
 * A one-shot confetti burst from the middle of its box. Plain DOM pieces animated with
 * framer-motion, so no extra library ships to phones. Nothing renders with reduced motion.
 */
export default function Confetti({ burst, pieces = 42 }: { burst: number; pieces?: number }) {
  const reduced = useReducedMotion();
  const bits = useMemo(() => Array.from({ length: pieces }, (_, i) => {
    const angle = (Math.PI * 2 * i) / pieces + (Math.random() - 0.5) * 0.5;
    const dist = 110 + Math.random() * 160;
    return {
      id: burst + "-" + i,
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist * 0.75 - 40,
      fall: 120 + Math.random() * 140,
      rotate: (Math.random() - 0.5) * 720,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 10,
      round: Math.random() > 0.65,
      color: COLORS[i % COLORS.length],
      delay: Math.random() * 0.12,
    };
  }), [burst, pieces]);
  if (reduced || burst <= 0) return null;
  return <div aria-hidden="true" data-testid="club-confetti" className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-visible">
    {bits.map(b => <motion.span key={b.id}
      className="absolute block"
      style={{ width: b.w, height: b.round ? b.w : b.h, background: b.color, borderRadius: b.round ? 999 : 2 }}
      initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }}
      animate={{ x: [0, b.x, b.x * 1.1], y: [0, b.y, b.y + b.fall], opacity: [1, 1, 0], rotate: b.rotate, scale: 1 }}
      transition={{ duration: 1.6, delay: b.delay, ease: [0.16, 0.8, 0.4, 1], times: [0, 0.35, 1] }} />)}
  </div>;
}
