"use client";
import { useClubLanguage } from "../clubLanguage";
import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Shanabo from "./Shanabo";
import Confetti from "./Confetti";
import { btnGold } from "./ClubFunContext";

/** A short celebration over the page: confetti, a jumping Shanabo and one line of praise. */
export default function Celebration({ open, title, children, onClose, closeLabel = "تمام" }: {
  open: boolean; title: string; children?: ReactNode; onClose: () => void; closeLabel?: string;
}) {
  const {lang,dir,t,locale} = useClubLanguage();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return <AnimatePresence>
    {open && <motion.div role="dialog" aria-modal="true" aria-labelledby="club-celebration-title" data-testid="club-celebration"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0b070a]/85 px-5 backdrop-blur-sm"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div dir={dir} className="relative w-full max-w-sm rounded-[2rem] border-4 border-[#58cc7a] bg-[#1f141a] p-6 text-center shadow-[0_8px_0_#2f9a50]"
        initial={reduced ? false : { scale: 0.6, y: 40 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 16 }}>
        <Confetti burst={1} pieces={44} />
        <div className="-mt-20 flex justify-center"><Shanabo mood="happy" size={110} /></div>
        <p id="club-celebration-title" className="mt-2 text-2xl font-black text-white">{title}</p>
        {children && <div className="mt-2 space-y-1 text-sm leading-7 text-[#e2cdbd]">{children}</div>}
        <button ref={ref} type="button" onClick={onClose} className={btnGold + " mt-5 w-full"}>{closeLabel === "تمام" ? t("تمام","Done") : closeLabel}</button>
      </motion.div>
    </motion.div>}
  </AnimatePresence>;
}
