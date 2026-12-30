"use client";
import { useClubLanguage, localizedClubTierName } from "../clubLanguage";
import { motion, useReducedMotion } from "framer-motion";
import { Crown, Gem, LockKeyhole, Star } from "lucide-react";
import Shanabo from "./Shanabo";

export type PathTier = Readonly<{ code: string; label: string; minGems: number }>;

/**
 * The gem ladder as a winding path, one stop per gem, with a big crown at each tier.
 * Shanabo stands on the member's next stop. Visitors see the path with nothing reached.
 */
export default function TierPath({ tiers, gems }: { tiers: readonly PathTier[]; gems: number | null }) {
  const {lang,dir,t,locale} = useClubLanguage();
  const reduced = useReducedMotion();
  const top = Math.max(...tiers.map(t => t.minGems));
  const have = gems ?? -1;
  const stops = Array.from({ length: top + 1 }, (_, i) => ({ i, tier: tiers.find(t => t.minGems === i) ?? null }));
  const nextStop = gems === null ? -1 : Math.min(top, gems + 1);
  return <section aria-label={t("طريق المستويات بالجواهر", "Gem tier path")} data-testid="club-tier-path" className="relative mx-auto max-w-md overflow-hidden py-4">
    <ol className="relative space-y-3">
      {stops.map(({ i, tier }, idx) => {
        const reached = have >= i;
        const isNext = i === nextStop && have < top;
        const offset = Math.round(Math.sin(idx * 0.95) * 60);
        const big = !!tier;
        const size = big ? 84 : 58;
        return <li key={i} className="relative flex flex-col items-center" style={{ transform: `translateX(${offset}px)` }}
          data-testid={"club-tier-stop-" + i} data-reached={reached ? "true" : "false"}>
          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 20, delay: idx * 0.04 }}
            className={"relative grid place-items-center rounded-full " + (reached
              ? big ? "bg-[#f2c46d] text-[#3b2106] shadow-[0_6px_0_#b07d23]" : "bg-[#b98cff] text-white shadow-[0_5px_0_#7c55c4]"
              : "bg-[#3a2a31] text-[#8f7c80] shadow-[0_5px_0_#241a1f]")}
            style={{ width: size, height: size }}
            aria-label={tier ? t(`${localizedClubTierName(lang,tier.code,tier.label)}: ${tier.minGems} جواهر${reached ? "، وصلت له" : ""}`,`${localizedClubTierName(lang,tier.code,tier.label)}: ${tier.minGems} gems${reached ? ", reached" : ""}`) : t(`${i} ${i === 1 ? "جوهرة" : "جواهر"}${reached ? "، معاك" : ""}`,`${i} ${i === 1 ? "gem" : "gems"}${reached ? ", earned" : ""}`)}>
            {isNext && !reduced && <motion.span aria-hidden="true" className="absolute inset-[-8px] rounded-full border-4 border-[#f2c46d]/70"
              animate={{ scale: [1, 1.12, 1], opacity: [0.9, 0.3, 0.9] }} transition={{ duration: 1.6, repeat: Infinity }} />}
            {big ? (reached ? <Crown className="h-9 w-9" aria-hidden="true" /> : <LockKeyhole className="h-8 w-8" aria-hidden="true" />)
              : reached ? <Gem className="h-6 w-6" aria-hidden="true" /> : <Star className="h-5 w-5" aria-hidden="true" />}
          </motion.div>
          {tier && <p className={"mt-2 text-sm font-black tracking-[.12em] " + (reached ? "text-[#ffe3b0]" : "text-[#a99592]")}>{localizedClubTierName(lang,tier.code,tier.label).toUpperCase()}</p>}
          {isNext && <div className="absolute top-0" aria-hidden="true"
            style={offset > 0 ? { right: `calc(50% + ${size / 2 + 6}px)` } : { left: `calc(50% + ${size / 2 + 6}px)` }}>
            <Shanabo mood="wink" size={64} />
          </div>}
        </li>;
      })}
    </ol>
  </section>;
}
