"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Crown, Gift, X } from "lucide-react";
import type { VerifiedClubMember } from "../CutClubExperience";
import Celebration from "./Celebration";
import { HopCoin, SpinGem } from "./Motion";
import { coinsWord, gemsWordN } from "./useClubData";
import { playCutSound } from "@/lib/sound/cutSounds";
import { diffSince, readSnapshot, snapshotOf, writeSnapshot, type SinceLastVisit } from "./sinceLastVisit";

/**
 * A wrapped gift at the top of CUT CLUB when the member earned something at the salon since they last
 * opened it here. Their tap opens it, which is also what lets the sound play (no sound on page load).
 * The first visit on a device only remembers where things stand.
 */
export default function SinceLastVisitGift({ member }: { member: VerifiedClubMember }) {
  const reduced = useReducedMotion();
  const [news, setNews] = useState<SinceLastVisit | null>(null);
  const [open, setOpen] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const prev = readSnapshot(member.memberCode);
    const found = diffSince(prev, member);
    if (found) setNews(found);
    else writeSnapshot(member.memberCode, snapshotOf(member));
  }, [member]);
  useEffect(() => () => { timers.current.forEach(t => window.clearTimeout(t)); }, []);
  if (!news) return null;
  const remember = () => writeSnapshot(member.memberCode, snapshotOf(member));
  const unwrap = () => {
    remember();
    setOpen(true);
    // Coins first, then a gem, then the tier, each in its own moment.
    const order: ("coin" | "gem" | "tier")[] = [];
    if (news.coins > 0) order.push("coin");
    if (news.gems > 0) order.push("gem");
    if (news.tier) order.push("tier");
    order.forEach((s, i) => {
      if (i === 0) playCutSound(s, "club");
      else timers.current.push(window.setTimeout(() => playCutSound(s, "club"), i * 650));
    });
  };
  const close = () => { remember(); setOpen(false); setNews(null); };

  return <>
    {!open && <motion.div data-testid="club-since-last-visit" className="relative mb-4 flex items-center gap-3 rounded-[24px] border-2 border-[#f5c451]/40 bg-gradient-to-l from-[#3b1a27] to-[#2b1720] p-3 shadow-[0_5px_0_#140c11]"
      initial={reduced ? false : { opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
      <button type="button" onClick={unwrap} className="club-tap flex min-h-14 flex-1 items-center gap-3 text-right [touch-action:manipulation]" data-testid="club-since-last-visit-open">
        <motion.span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-[#ffd770] to-[#f5b83d] shadow-[0_4px_0_#b8860b]"
          animate={reduced ? undefined : { rotate: [0, -8, 8, -6, 6, 0] }} transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 1.6 }}>
          <Gift className="h-7 w-7 text-[#2a1606]" aria-hidden="true" /></motion.span>
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-black leading-6 text-[#fff6ea]">جالك حاجات من آخر زيارة!</span>
          <span className="block text-[14px] font-bold text-[#ffe3b0]">دوس وافتحها</span>
        </span>
      </button>
      <button type="button" onClick={close} aria-label="اقفل" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#d8c0ad]"><X className="h-5 w-5" aria-hidden="true" /></button>
    </motion.div>}
    <Celebration open={open} title={news.tier ? `طلعت ${news.tier}!` : "جالك من آخر زيارة"} onClose={close} closeLabel="يا سلام">
      <ul className="space-y-2 py-1 text-[17px] font-black text-[#fff6ea]" data-testid="club-since-last-visit-list">
        {news.coins > 0 && <li className="flex items-center justify-center gap-2"><HopCoin className="h-6 w-6 text-[#f5c451]" />+{coinsWord(news.coins)}</li>}
        {news.gems > 0 && <li className="flex items-center justify-center gap-2"><SpinGem className="h-6 w-6 text-[#d1b3ff]" />+{gemsWordN(news.gems)}</li>}
        {news.tier && <li className="flex items-center justify-center gap-2"><Crown className="h-6 w-6 text-[#f5c451]" aria-hidden="true" />مستواك بقى {news.tier}</li>}
      </ul>
    </Celebration>
  </>;
}
