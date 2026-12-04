"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import BarberPhoto from "./BarberPhoto";
import { listGlobalBarbers, resolveBarberPhotoUrl, resolveBarberDisplayName } from "@/lib/booking-api";
import { useLanguage } from "@/context/LanguageContext";
import { landingCopy } from "@/lib/i18n/landing";
import { tx } from "@/lib/i18n/tx";
import { shouldAvoidSpeculativeWork } from "@/lib/performance/deviceBudget";

type HeroBarber = { id: number; name: string; image: string | null };

/** Optional desktop-only strip; animation and data code are outside the hero shell. */
export default function HeroBarberStrip() {
  const { lang } = useLanguage();
  const t = landingCopy.hero;
  const reduced = useReducedMotion();
  const [barberStrip, setBarberStrip] = useState<HeroBarber[]>([]);
  useEffect(() => {
    let cancelled = false;
    if (shouldAvoidSpeculativeWork()) return;
    listGlobalBarbers()
      .then((res) => {
        if (cancelled) return;
        setBarberStrip(
          (res.data ?? [])
            .filter((b) => b.isBookableOnline && b.id > 0)
            .map((b) => ({
              id: b.id,
              name: resolveBarberDisplayName(b, lang),
              image: resolveBarberPhotoUrl(b),
            })),
        );
      })
      .catch(() => {
        if (!cancelled) setBarberStrip([]);
      });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  return (
    <motion.div
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.65, ease: "easeOut" }}
          className="relative hidden md:block w-full pb-5 pt-3 lg:pb-8 lg:pt-5"
        >
          <div className="absolute top-0 right-0 bottom-0 w-16 md:w-20 z-20 bg-gradient-to-l from-cut-black to-transparent pointer-events-none" />
          <div className="absolute top-0 left-0 bottom-0 w-16 md:w-20 z-20 bg-gradient-to-r from-cut-black to-transparent pointer-events-none" />

          <div
            className="flex gap-3 overflow-x-auto px-6 md:px-16 lg:px-24 scroll-smooth snap-x snap-mandatory scrollbar-hide"
            aria-label={tx(t.barbersStripAria, lang)}
            role="list"
          >
            {barberStrip.map((b, i) => (
              <motion.button
                key={b.id}
                onClick={() =>
                  window.dispatchEvent(new CustomEvent("cut:book-barber", { detail: { name: b.name, image: b.image } }))
                }
                initial={reduced ? false : { opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, delay: 0.75 + i * 0.08, ease: [0.25, 0.46, 0.45, 0.94] }}
                whileHover={reduced ? undefined : { y: -4, transition: { duration: 0.2 } }}
                className="flex-shrink-0 snap-start flex items-center gap-3 px-4 py-3 w-[190px] md:w-[210px] rounded-2xl cursor-pointer cut-card-editorial hover:border-cut-bronze/40 hover:shadow-cut-glow transition-all duration-300"
                role="listitem"
              >
                <div className="w-11 h-11 rounded-full overflow-hidden flex-shrink-0 ring-2 ring-cut-bronze/30">
                  <BarberPhoto src={b.image} name={b.name} imgClassName="w-full h-full object-cover object-top" />
                </div>
                <div className={`flex-1 min-w-0 ${lang === "ar" ? "text-right" : "text-left"}`}>
                  <p className="cut-ar-ui-title text-cut-ivory font-bold text-sm truncate">{b.name}</p>
                  <p className="cut-ar-meta text-cut-ivory/45 text-xs mt-0.5">{tx(t.barberRole, lang)}</p>
                </div>
              </motion.button>
            ))}
          </div>
        </motion.div>
  );
}
