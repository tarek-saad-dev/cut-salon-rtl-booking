"use client";
import { useEffect, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarDays, Coins, Gem, Gift, Ticket, Users } from "lucide-react";
import { CountUp, MascotSays, XpBar, lineOfTheDay } from "./FunBits";
import { chunkyCream, chunkyGhost, chunkyGold } from "./ClubFunContext";
import type { ShanaboMood } from "./Shanabo";

type Member = Readonly<{
  displayName: string; tier: string | null; coins: number | null;
  ownedVouchers: readonly { status: string }[] | null;
  gems?: Readonly<{ balance: number; tierName: string; available?: number;
    nextTier: Readonly<{ name: string; gemsNeeded: number }> | null }> | null;
}>;

/** Playful lines from Shanabo. Short, warm, never guilt. */
export const MASCOT_LINES = [
  "كل قصّة بتقرّبك من مكافأة جديدة.",
  "شنبك يستاهل الدلع النهارده.",
  "صندوق المفاجأة بيبصلك… افتحه لو تقدر.",
  "صاحبك محتاج قصّة؟ ابعتله كودك وخدوا انتو الاتنين.",
  "الكوينز بتتلم، والمكافآت بتستنى.",
  "الجواهر نادرة، وانت شكلك من النوع النادر.",
] as const;

function greeting(now: Date) {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Cairo" }).format(now));
  return h >= 5 && h < 12 ? "صباح الفل" : h >= 12 && h < 17 ? "يومك فل" : "مساء الفل";
}
const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

function Tile({ icon, label, children, glow, delay }: { icon: ReactNode; label: string; children: ReactNode; glow: string; delay: number }) {
  const reduced = useReducedMotion();
  return <motion.div initial={reduced ? false : { opacity: 0, y: 16, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ type: "spring", stiffness: 320, damping: 20, delay }}
    className="relative overflow-hidden rounded-3xl border-2 border-white/10 bg-[#1f141a] p-3 shadow-[0_5px_0_rgba(0,0,0,.35)] sm:p-4">
    <span aria-hidden="true" className="absolute -left-6 -top-6 h-20 w-20 rounded-full blur-2xl" style={{ background: glow }} />
    <div className="relative flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
      <motion.span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl" style={{ background: glow }}
        initial={reduced ? false : { rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ duration: 0.7, delay: delay + 0.1 }}>{icon}</motion.span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-bold text-[#d8c0ad] sm:text-xs">{label}</p>
        <p className="mt-0.5 text-2xl font-black text-[#fff8ef]">{children}</p>
      </div>
    </div>
  </motion.div>;
}

/** The top of the wallet in the playful look: Shanabo says hi, balances count up, the next tier fills. */
export default function FunWalletHero({ member, go }: { member: Member | null; go: (area: "rewards" | "referrals" | "memberships") => void }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); }, []);
  const gems = member?.gems ?? null;
  const active = member?.ownedVouchers ? member.ownedVouchers.filter(v => v.status === "active").length : null;
  const mood: ShanaboMood = !member ? "wink" : (member.coins ?? 0) >= 60 ? "happy" : "idle";
  const line = !member ? "سجّل دخولك، وأنا أوريك كنزك."
    : (member.coins ?? 0) >= 60 ? "معاك كوينز تكفي صندوق مفاجأة! جرّب حظك؟"
      : now ? lineOfTheDay(MASCOT_LINES, now) : MASCOT_LINES[0];
  const need = gems?.nextTier ? gems.nextTier.gemsNeeded : 0;
  return <section aria-label="أهلًا بيك في CUT CLUB" data-testid="club-fun-hero" className="mb-6 space-y-4">
    <div className="relative overflow-hidden rounded-[2rem] border-2 border-[#f2c46d]/25 bg-gradient-to-bl from-[#7a2638] via-[#3e1726] to-[#170d13] p-5 sm:p-7">
      <span aria-hidden="true" className="absolute -bottom-16 -left-10 h-48 w-48 rounded-full border-[28px] border-[#f2c46d]/[.07]" />
      <p className="relative text-2xl font-black text-[#fff6ea] sm:text-3xl" suppressHydrationWarning>
        {member ? `${now ? greeting(now) : "أهلًا"} يا ${firstName(member.displayName)}!` : "أهلًا بيك في CUT CLUB!"}
      </p>
      <div className="relative mt-3"><MascotSays mood={mood} size={104}>{line}</MascotSays></div>
      {gems?.nextTier && <div className="relative mt-2 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-[#f3dcc6]">
          <span>{gems.tierName}</span><span>{gems.nextTier.name}</span>
        </div>
        <XpBar value={gems.balance} max={gems.balance + need} label={`التقدم لمستوى ${gems.nextTier.name}`} testId="club-fun-tier-bar" />
        <p className="text-sm font-bold text-[#ffe3b0]">فاضلك {need} {need === 1 ? "جوهرة" : need === 2 ? "جوهرتين" : "جواهر"} وتبقى {gems.nextTier.name}. يلا بينا!</p>
      </div>}
      {gems && !gems.nextTier && <p className="relative mt-2 text-sm font-bold text-[#ffe3b0]">وصلت لأعلى مستوى بالجواهر. اسطورة!</p>}
    </div>
    {member && <div className={"grid gap-3 " + (gems ? "grid-cols-3" : "grid-cols-2")}>
      <Tile label="CUT Coins" glow="#f2c46d55" delay={0.05} icon={<Coins className="h-6 w-6 text-[#ffe0a3]" aria-hidden="true" />}>
        {member.coins === null ? "—" : <CountUp value={member.coins} testId="club-fun-coins" />}
      </Tile>
      {gems && <Tile label="جواهر" glow="#b98cff55" delay={0.12} icon={<Gem className="h-6 w-6 text-[#e2ccff]" aria-hidden="true" />}>
        <CountUp value={gems.available ?? gems.balance} testId="club-fun-gems" />
      </Tile>}
      <Tile label="قسايم مستنياك" glow="#58cc7a44" delay={0.19} icon={<Ticket className="h-6 w-6 text-[#bff3cf]" aria-hidden="true" />}>
        {active === null ? "—" : <CountUp value={active} />}
      </Tile>
    </div>}
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={() => go("rewards")} className={chunkyGold}><Gift className="h-4 w-4" aria-hidden="true" />صندوق المفاجأة والمتجر</button>
      <button type="button" onClick={() => go("referrals")} className={chunkyCream}><Users className="h-4 w-4" aria-hidden="true" />ادعي صاحبك</button>
      <a href="/book" className={chunkyGhost}><CalendarDays className="h-4 w-4" aria-hidden="true" />احجز قصّتك</a>
    </div>
  </section>;
}
