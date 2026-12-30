"use client";
/**
 * The playful CUT CLUB inside the website: the site's own top bar, one centered column, and a tab bar
 * at the bottom on phones. Taps never zoom (touch-action: manipulation), and the column leaves room for
 * the tab bar and the phone's home bar so no button sits half under it.
 */
import { useEffect, useState, type MouseEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Gift, House, Trophy, UserRound, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import MainNav from "@/components/MainNav";
import GlobalMobileNav from "@/components/GlobalMobileNav";
import type { ClubArea, VerifiedClubMember } from "../CutClubExperience";
import type { PathTier } from "./TierPath";
import { FunChallenges, FunHome, FunProfile, FunRewards, FunTier, FunWallet, type FunTab } from "./FunScreens";
import { FunPasses } from "./FunPasses";
import StudentArena from "../students/StudentArena";
import VoucherPin, { VoucherPinProvider } from "./VoucherPin";
import CutClubStoryRing from "../CutClubStory";
import { ClubSoundToggle } from "./ClubSound";
import SinceLastVisitGift from "./SinceLastVisit";
import { useClubLanguage } from "../clubLanguage";
import { armCutSounds, playCutSound } from "@/lib/sound/cutSounds";

const tabs: readonly { id: FunTab; label: string; en: string; icon: LucideIcon }[] = [
  { id: "home", label: "الرئيسية", en: "Home", icon: House },
  { id: "rewards", label: "المكافآت", en: "Rewards", icon: Gift },
  { id: "challenges", label: "التحديات", en: "Challenges", icon: Trophy },
  { id: "wallet", label: "محفظتي", en: "Wallet", icon: Wallet },
  { id: "profile", label: "حسابي", en: "Account", icon: UserRound },
];
/** Old links keep working: the referrals page is now the home page, where the code lives. */
export function tabFor(area: ClubArea): FunTab {
  return area === "referrals" ? "home" : area === "memberships" ? "memberships" : area === "passes" ? "passes" : area === "school" || area === "crew" ? area : (tabs.some(t => t.id === area) ? area as FunTab : "home");
}
const pathFor = (tab: FunTab) => tab === "home" ? "/club" : "/club/" + tab;

export default function FunShell({ member, initialArea, privateMode, tiers, demo, story = false, sinceLastVisit = false, passes = false }: {
  member: VerifiedClubMember | null; initialArea: ClubArea; privateMode: boolean; tiers: readonly PathTier[]; demo: boolean; story?: boolean;
  /** «جالك إيه من آخر زيارة» gift (CUT_CLUB_SINCE_LAST_VISIT_ENABLED). */
  sinceLastVisit?: boolean;
  /** CUT PASS inside CUT CLUB (CUT_PASS_CLUB_ENABLED). */
  passes?: boolean;
}) {
  const {lang,dir,t} = useClubLanguage();
  const reduced = useReducedMotion();
  // The layout reserves room for the campaign bar, which CUT CLUB doesn't show. Without this the top bar
  // floats below an empty strip where the page shows through (older browsers without CSS :has()).
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.getPropertyValue("--cut-campaign-bar-height");
    root.style.setProperty("--cut-campaign-bar-height", "0px");
    return () => { if (before) root.style.setProperty("--cut-campaign-bar-height", before); else root.style.removeProperty("--cut-campaign-bar-height"); };
  }, []);
  // Sounds (owner 2026-12-27: every press inside CUT CLUB has a sound): moving between tabs gives a
  // scissors snip, any other button or link a soft tap. Audio unlocks on the first tap.
  useEffect(() => { armCutSounds("club"); }, []);
  const onTap = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("button, a[href], [role=tab], [role=switch]");
    if (!el || (el as HTMLButtonElement).disabled || el.getAttribute("aria-disabled") === "true" || el.closest("[data-no-tap]")) return;
    playCutSound(el.closest("[data-club-nav]") || el.getAttribute("role") === "tab" ? "snip" : "tap", "club");
  };
  const [tab, setTab] = useState<FunTab>(tabFor(initialArea));
  useEffect(() => {
    if (!privateMode) return;
    const onPop = () => setTab(tabFor((window.location.pathname.split("/")[2] || "home") as ClubArea));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [privateMode]);
  const go = (next: FunTab) => {
    setTab(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0 });
      if (privateMode && window.location.pathname !== pathFor(next)) window.history.pushState(null, "", pathFor(next));
    }
  };
  let screen;
  if (tab === "rewards") screen = <FunRewards go={go} />;
  else if (tab === "challenges") screen = <FunChallenges go={go} />;
  else if (tab === "wallet") screen = <FunWallet member={member} go={go} />;
  else if (tab === "memberships") screen = <FunTier member={member} tiers={tiers} />;
  else if (tab === "profile") screen = <FunProfile member={member} demo={demo} />;
  else if (tab === "passes" && passes) screen = <FunPasses />;
  else if (tab === "school" || tab === "crew") screen = <StudentArena kind={tab === "crew" ? "UNIVERSITY" : "SCHOOL"} go={go} />;
  else screen = <FunHome member={member} go={go} passes={passes} />;
  const activeTab = tab === "memberships" || tab === "passes" || tab === "school" || tab === "crew" ? "home" : tab;
  const accountVouchers = member?.ownedVouchers ? member.ownedVouchers.filter(v => v.status === "active") : null;

  return <VoucherPinProvider accountCount={accountVouchers?.length ?? 0}><div dir={dir} lang={lang} data-testid="cut-club-experience" data-fun-ui="on"
    onClickCapture={onTap} className="min-h-dvh overflow-x-clip bg-[#140c11] font-body text-[#fff6ea] [touch-action:manipulation] [-webkit-tap-highlight-color:transparent]">
    <GlobalMobileNav />
    <MainNav />
    <div className="mx-auto w-full max-w-[560px] px-4 pt-4 pb-[calc(104px+env(safe-area-inset-bottom))] md:pb-16">
      <nav data-club-nav aria-label={t("أقسام CUT CLUB","CUT CLUB sections")} className="mb-6 hidden grid-cols-5 gap-1 rounded-2xl bg-[#1d1319] p-1 md:grid">
        {tabs.map(t => <button key={t.id} type="button" onClick={() => go(t.id)} aria-current={activeTab === t.id ? "page" : undefined}
          className={"flex h-12 items-center justify-center gap-1.5 rounded-xl text-[14px] font-black " + (activeTab === t.id ? "bg-[#f5c451] text-[#2a1606] shadow-[0_3px_0_#b8860b]" : "text-[#d8c0ad] hover:bg-white/[.04]")}>
          <t.icon className="h-4 w-4" aria-hidden="true" />{lang === "en" ? t.en : t.label}</button>)}
      </nav>
      <div className="mb-2 flex justify-end"><ClubSoundToggle /></div>
      {sinceLastVisit && member && !demo && <SinceLastVisitGift member={member} />}
      {story && tab === "home" && <CutClubStoryRing />}
      {tab !== "wallet" && <VoucherPin account={accountVouchers} />}
      <main id="cut-club-content">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16 }}>{screen}</motion.div>
        </AnimatePresence>
      </main>
    </div>
    <nav data-club-nav aria-label={t("CUT CLUB الموبايل","CUT CLUB mobile")} className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-white/[.06] bg-[#1a1016] pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="mx-auto grid h-[68px] max-w-[560px] grid-cols-5">
        {tabs.map(t => {
          const on = activeTab === t.id;
          return <button key={t.id} type="button" onClick={() => go(t.id)} aria-label={lang === "en" ? t.en : t.label} aria-current={on ? "page" : undefined}
            className="flex flex-col items-center justify-center gap-1 text-[11px] font-bold [touch-action:manipulation]">
            <span className={"relative grid h-8 w-14 place-items-center rounded-full " + (on ? "text-[#ffd770]" : "text-[#a99592]")}>
              {on && <motion.span layoutId="club-tab-pill" aria-hidden="true" className="absolute inset-0 rounded-full bg-[#f5c451]/20"
                transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 34 }} />}
              <motion.span key={on ? "on" : "off"} className="relative grid place-items-center" initial={on && !reduced ? { scale: 0.6, y: 4 } : false}
                animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 520, damping: 14 }}>
                <t.icon className="h-[22px] w-[22px]" aria-hidden="true" strokeWidth={on ? 2.6 : 2} /></motion.span></span>
            <span className={on ? "text-[#ffd770]" : "text-[#a99592]"}>{lang === "en" ? t.en : t.label}</span>
          </button>;
        })}
      </div>
    </nav>
  </div></VoucherPinProvider>;
}
