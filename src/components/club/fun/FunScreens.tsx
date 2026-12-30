"use client";
/**
 * The playful CUT CLUB screens. One main thing per screen, one main button, details only when asked.
 * Home: the member's plant and referral code. Rewards: the mystery box or the store. Challenges: coming soon.
 * Wallet: balance, vouchers and history. Tier: the gem path. Profile: who you are and sign out.
 */
import { useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, Crown, Gift, Scissors, Ticket } from "lucide-react";
import { usePasses, usePassesSummary } from "./usePasses";
import { PassCard } from "./PassCard";
import { useClubLanguage, localizedRewardName, localizedClubLabel, localizedClubTierName } from "../clubLanguage";
import type { VerifiedClubMember } from "../CutClubExperience";
import MovementHistory from "../MovementHistory";
import CutClubLogout from "../CutClubLogout";
import ClubMemberBookings from "../ClubMemberBookings";
import Shanabo from "./Shanabo";
import InviteCard from "./InviteCard";
import SchoolStadium from "../SchoolStadium";
import LastVisitCard from "../LastVisitCard";
import TierPath, { type PathTier } from "./TierPath";
import MysteryBoxReveal, { BoxArt, rarityOf } from "./MysteryBoxReveal";
import Celebration from "./Celebration";
import { playCutSound } from "@/lib/sound/cutSounds";
import { ClubSoundSettings } from "./ClubSound";
import { BottomSheet, CountUp, MascotSays, More, XpBar } from "./FunBits";
import { btnGold, btnGoldSm, btnGhostBig, btnShare, useClubFun } from "./ClubFunContext";
import PrizeOrbit, { Percent3D } from "./PrizeOrbit";
import { HopCoin, Price, Settle, SpinGem } from "./Motion";
import { useVoucherPin, VoucherTicket } from "./VoucherPin";
import { buyReward, coinsWord as coinWords, gemsWordN as gemWords, newKey, openBox, useCatalog, type Bought } from "./useClubData";
import { chanceLabel, coins, gemsOf, prizeEffect, type BoxResult, type MysteryBox, type Reward } from "../rewardLabels";

export type FunTab = "home" | "rewards" | "challenges" | "wallet" | "memberships" | "profile" | "passes";
type Go = (tab: FunTab) => void;

const title = "text-[22px] font-black leading-8 text-[#fff6ea]";
const sub = "text-[15px] leading-7 text-[#d8c0ad]";

function firstName(name: string) { return name.trim().split(/\s+/)[0] || name; }
function greeting(lang: "ar"|"en") {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Cairo" }).format(new Date()));
  return h >= 5 && h < 12 ? (lang === "en" ? "Good morning" : "صباح الفل") : (lang === "en" ? "Good evening" : "مساء الفل");
}

/** A tappable row with an icon, two lines and an arrow; rows sit together in one quiet group. */
function Row({ icon, label, detail, onClick, children, testId }: {
  icon: ReactNode; label: string; detail?: string; onClick: () => void; children?: ReactNode; testId?: string;
}) {
  return <button type="button" onClick={onClick} data-testid={testId}
    className="flex min-h-[76px] w-full items-center gap-3 px-4 py-3 text-start [touch-action:manipulation] active:bg-white/[.03]">
    <span className="grid h-12 w-12 shrink-0 place-items-center">{icon}</span>
    <span className="min-w-0 flex-1">
      <span className="block text-[16px] font-black text-[#fff6ea]">{label}</span>
      {detail && <span className="mt-0.5 block text-[14px] text-[#d8c0ad]">{detail}</span>}
      {children}
    </span>
    <ChevronLeft className="h-5 w-5 shrink-0 text-[#a99592]" aria-hidden="true" />
  </button>;
}

export function FunHome({ member, go, passes = false, story = false }: { member: VerifiedClubMember | null; go: Go; passes?: boolean; story?: boolean }) {
  const {lang, t, locale} = useClubLanguage();
  const coinsWord = (n:number) => coinWords(n,lang);
  const gemsWordN = (n:number) => gemWords(n,lang);
  const [hello, setHello] = useState<string | null>(null);
  useEffect(() => { if (member) setHello(`${greeting(lang)}${lang === "en" ? ", " : " يا "}${firstName(member.displayName)}`); }, [member,lang]);
  const { catalog } = useCatalog();
  const { demo } = useClubFun();
  const box = catalog?.boxes?.find(b => b.stockState === "available") ?? catalog?.boxes?.[0] ?? null;
  const balance = member?.coins ?? catalog?.balance ?? null;
  const gems = member?.gems ?? null;
  const need = box && balance !== null ? Math.max(0, box.priceCoins - balance) : null;
  return <div className="space-y-6" data-testid="club-fun-home">
    {hello && <Settle order={0}><p className="text-[18px] font-black text-[#f3dcc6]" suppressHydrationWarning>{hello}</p></Settle>}
    <InviteCard story={story} />
    {passes && member && !demo && <PassesRow go={go} />}
    {member && !demo && <LastVisitCard />}
    <SchoolStadium />
    <Settle order={6}><div className="divide-y divide-white/[.07] overflow-hidden rounded-[24px] bg-[#1d1319]">
      {box
        ? <Row testId="club-home-box" onClick={() => go("rewards")} icon={<BoxArt size={52} />} label={t("صندوق المفاجأة", "Mystery box")}
          detail={need === null ? t(`بـ ${coinsWord(box.priceCoins)}`, `${coinsWord(box.priceCoins)}`) : need === 0 ? t("معاك كوينز تكفي تفتحه دلوقتي","You have enough coins to open it now") : t(`فاضلك ${coinsWord(need)} وتفتحه`, `${coinsWord(need)} more to open it`)}>
          {need !== null && need > 0 && box.priceCoins > 0 && <span className="mt-2 block"><XpBar value={box.priceCoins - need} max={box.priceCoins} label={t("الكوينز للصندوق", "Coins towards the box")} /></span>}
        </Row>
        : <Row onClick={() => go("rewards")} icon={<Gift className="h-8 w-8 text-[#f5c451]" aria-hidden="true" />} label={t("المكافآت", "Rewards")} detail={t("اصرف كوينزك على خصومات", "Spend your coins on discounts")} />}
      {gems && <Row testId="club-home-tier" onClick={() => go("memberships")} icon={<SpinGem className="h-8 w-8 text-[#d1b3ff]" />}
        label={t(`مستواك ${localizedClubTierName(lang,gems.tierCode,gems.tierName)}`, `Your tier: ${localizedClubTierName(lang,gems.tierCode,gems.tierName)}`)} detail={gems.nextTier ? t(`فاضلك ${gemsWordN(gems.nextTier.gemsNeeded)} على ${localizedClubTierName(lang,gems.nextTier.code,gems.nextTier.name)}`, `${gemsWordN(gems.nextTier.gemsNeeded)} until ${localizedClubTierName(lang,gems.nextTier.code,gems.nextTier.name)}`) : t("وصلت لأعلى مستوى", "You reached the highest tier")}>
        {gems.nextTier && <span className="mt-2 block"><XpBar value={gems.balance} max={gems.balance + gems.nextTier.gemsNeeded} label={t("التقدم لمستوى ", "Progress towards ") + localizedClubTierName(lang,gems.nextTier.code,gems.nextTier.name)} color="#b98cff" testId="club-fun-tier-bar" /></span>}
      </Row>}
    </div></Settle>
  </div>;
}

/** CUT PASS on the home page: the card in use, or what CUT PASS is. Hidden when there's nothing to show. */
function PassesRow({ go }: { go: Go }) {
  const { t } = useClubLanguage();
  const { view } = usePasses();
  const detail = usePassesSummary(view, t);
  if (!detail) return null;
  const live = view?.mine.find((p) => p.status === "ACTIVE");
  if (live) return <Settle order={5}><PassCard p={live} onOpen={() => go("passes")} /></Settle>;
  return <Settle order={5}><div className="overflow-hidden rounded-[24px] bg-[#1d1319]">
    <Row testId="club-home-passes" onClick={() => go("passes")} icon={<Ticket className="h-8 w-8 text-[#f5c451]" aria-hidden="true" />} label="CUT PASS" detail={detail} />
  </div></Settle>;
}

/** Store and mystery box, one at a time. Every purchase is confirmed in a sheet first. */
export function FunRewards({ go }: { go: Go }) {
  const {lang, t, locale} = useClubLanguage();
  const coinsWord = (n:number) => coinWords(n,lang);
  const gemsWordN = (n:number) => gemWords(n,lang);
  const { catalog, setCatalog, status, setStatus, refresh, demo } = useCatalog();
  const boxes = catalog?.boxes ?? [];
  const [view, setView] = useState<"box" | "store" | null>(null);
  const shown = view ?? (boxes.length ? "box" : "store");
  const [confirm, setConfirm] = useState<{ kind: "box"; box: MysteryBox; key: string } | { kind: "item"; item: Reward; key: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [odds, setOdds] = useState(false);
  const [reveal, setReveal] = useState<{ phase: "shaking" | "revealed"; result: BoxResult | null; box: MysteryBox } | null>(null);
  const [bought, setBought] = useState<Bought | null>(null);
  const [boughtItem, setBoughtItem] = useState<Reward | null>(null);
  const pin = useVoucherPin();
  const balance = catalog?.balance ?? null;
  const gemBalance = typeof catalog?.gemBalance === "number" ? catalog.gemBalance : null;

  const failed = (reason: "sign-in" | "refused" | "failed") => {
    if (reason === "sign-in") { setStatus("sign-in"); return; }
    playCutSound("err", "club");
    setError(reason === "refused" ? t("مش متاح دلوقتي: ممكن يكون خلص أو رصيدك أو السعر اتغير. مفيش أي كوين اتخصم.", "Unavailable: stock, balance or price may have changed. No coins were charged.") : t("حصلت مشكلة في الاتصال. جرّب تاني، ومش هيتخصم منك مرتين.", "Connection problem. Try again; you will not be charged twice."));
    if (reason === "refused") refresh();
  };
  async function doOpen(box: MysteryBox, key: string) {
    setBusy(true); setError(null); setConfirm(null);
    setReveal({ phase: "shaking", result: null, box });
    const [r] = await Promise.all([openBox(box, key, balance, demo), new Promise(res => setTimeout(res, 1300))]);
    setBusy(false);
    if (r.ok) {
      setReveal({ phase: "revealed", result: r.value, box });
      pin.add({ title: r.value.prizeNameAr, expiresAfterDays: box.expiresAfterDays });
      if (demo) setCatalog(c => c && { ...c, balance: r.value.balanceAfter }); else refresh();
    } else { setReveal(null); failed(r.reason); }
  }
  async function doBuy(item: Reward, key: string) {
    if (!catalog) return;
    setBusy(true); setError(null);
    const r = await buyReward(item, key, catalog, demo);
    setBusy(false); setConfirm(null);
    if (r.ok) {
      setBought(r.value); setBoughtItem(item);
      playCutSound("buy", "club");
      pin.add({ title: r.value.nameAr, expiresAfterDays: r.value.expiresAfterDays });
      if (demo) setCatalog(c => c && { ...c, balance: r.value.balanceAfter, gemBalance: typeof c.gemBalance === "number" ? Math.max(0, c.gemBalance - r.value.gemsCharged) : c.gemBalance });
      else refresh();
    } else failed(r.reason);
  }
  const priceText = (it: Reward) => [it.priceCoins > 0 ? coinsWord(it.priceCoins) : "", gemsOf(it) > 0 ? gemsWordN(gemsOf(it)) : ""].filter(Boolean).join(" + ");
  const missing = (it: Reward) => {
    if (it.stockState === "out_of_stock") return t("خلصت", "Sold out");
    if (balance !== null && balance < it.priceCoins) return t(`ناقصك ${coinsWord(it.priceCoins - balance)}`, `Need ${coinsWord(it.priceCoins - balance)} more`);
    if (gemBalance !== null && gemBalance < gemsOf(it)) return t(`ناقصك ${gemsWordN(gemsOf(it) - gemBalance)}`, `Need ${gemsWordN(gemsOf(it) - gemBalance)} more`);
    return null;
  };
  const items = [...(catalog?.items ?? [])].sort((a, b) => Number(!!missing(a)) - Number(!!missing(b)) || a.priceCoins - b.priceCoins);
  const box = boxes.find(b => b.stockState === "available") ?? boxes[0] ?? null;
  const canOpen = !!box && !!catalog?.purchaseEnabled && box.purchaseAvailable && box.canAfford !== false;

  return <div className="space-y-5" data-testid="club-fun-rewards">
    <div className="flex items-center justify-between">
      <h1 className={title}>{t("المكافآت", "Rewards")}</h1>
      {balance !== null && <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#2a1c24] px-4 text-[16px] font-black text-[#ffe3b0]">
        <HopCoin /><CountUp value={balance} testId="club-rewards-balance" /></span>}
    </div>
    {boxes.length > 0 && <div role="tablist" aria-label={t("نوع المكافآت", "Reward type")} className="grid grid-cols-2 rounded-2xl bg-[#1d1319] p-1">
      {(["box", "store"] as const).map(v => <button key={v} type="button" role="tab" aria-selected={shown === v} onClick={() => setView(v)}
        className={"relative h-12 rounded-xl text-[15px] font-black [touch-action:manipulation] " + (shown === v ? "text-[#2a1606]" : "text-[#d8c0ad]")}>
        {shown === v && <motion.span layoutId="club-rewards-seg" aria-hidden="true" className="absolute inset-0 rounded-xl bg-[#f5c451] shadow-[0_3px_0_#b8860b]"
          transition={{ type: "spring", stiffness: 500, damping: 34 }} />}
        <span className="relative">{v === "box" ? t("صندوق المفاجأة", "Mystery box") : t("المتجر", "Store")}</span></button>)}
    </div>}
    {error && <p role="alert" className="rounded-2xl bg-[#3a2410] px-4 py-3 text-[15px] text-[#ffe3b0]">{error}</p>}
    {status === "loading" && <p role="status" className={sub + " py-10 text-center"}>{t("بنجهّز المكافآت…", "Loading rewards…")}</p>}
    {status === "error" && <p role="alert" className={sub + " py-10 text-center"}>{t("مقدرناش نحمّل المكافآت. جرّب تاني بعد شوية.", "Could not load rewards. Try again later.")}</p>}
    {status === "sign-in" && <div className="py-8 text-center"><p className={sub}>{t("سجّل دخولك علشان تشوف مكافآتك.", "Sign in to see your rewards.")}</p><a href="/club" className={btnGold + " mt-4 w-full"}>{t("سجّل دخولك", "Sign in")}</a></div>}

    {status === "ready" && shown === "box" && box && <section aria-label={t("صندوق المفاجأة", "Mystery box")} data-testid="mystery-box" className="flex flex-col items-center pt-2 text-center">
      <Settle order={1} from="pop"><PrizeOrbit prizes={box.prizes} open={odds} onToggle={() => setOdds(o => !o)} /></Settle>
      <Settle order={2}><p className="mt-1 text-[22px] font-black text-[#fff6ea]">{localizedRewardName(lang,box)}</p>
        <p className={sub}>{odds ? t("دي الجوايز اللي ممكن تطلعلك. كل فتحة بتكسب واحدة منهم.", "These are the possible prizes. Every box wins one.") : t("كل فتحة بتكسب جايزة. حظك يا ترى إيه؟", "Every box wins a prize. What will you get?")}</p></Settle>
      <Settle order={3} className="w-full"><button type="button" disabled={!canOpen || busy} onClick={() => setConfirm({ kind: "box", box, key: newKey() })} className={btnGold + " mt-5 w-full"} data-testid="club-open-box">
        {canOpen ? t(`افتحه بـ ${coinsWord(box.priceCoins)}`, `Open for ${coinsWord(box.priceCoins)}`) : box.stockState === "out_of_stock" ? t("الصندوق خلص دلوقتي", "Box sold out") : !catalog?.purchaseEnabled ? t("الفتح قريب", "Opening soon") : balance !== null && balance < box.priceCoins ? t(`ناقصك ${coinsWord(box.priceCoins - balance)}`, `Need ${coinsWord(box.priceCoins - balance)} more`) : t("مش متاح دلوقتي", "Unavailable now")}
      </button></Settle>
      <Settle order={4}><button type="button" onClick={() => setOdds(o => !o)} aria-expanded={odds} data-testid="mystery-box-odds-toggle"
        className="mt-4 h-11 text-[15px] font-bold text-[#f3dcc6] underline underline-offset-4">
        {odds ? t("رجّع الجوايز للصندوق", "Hide prizes") : t("إيه اللي ممكن يطلع؟", "What could you win?")}</button></Settle>
    </section>}

    {status === "ready" && shown === "store" && (items.length === 0
      ? <p className={sub + " py-10 text-center"}>{t("مفيش مكافآت دلوقتي. أول ما الصالون ينزّل مكافآت هتلاقيها هنا.", "No rewards yet. New salon rewards will appear here.")}</p>
      : <ul className="divide-y divide-white/[.07] overflow-hidden rounded-[24px] bg-[#1d1319]" data-testid="club-store-list">
        {items.map((it, idx) => {
          const why = missing(it);
          const off = it.kind === "DISCOUNT_PERCENT" && typeof it.discountPercent === "number";
          return <Settle as="li" key={it.id} order={2 + idx} className={"flex min-h-[84px] items-center gap-3 px-4 py-3 " + (why ? "opacity-80" : "")} testId="club-store-item">
            <span className={"grid h-16 w-16 shrink-0 place-items-center rounded-2xl " + (off ? "bg-[#140c11] ring-2 ring-white/[.06]" : "bg-gradient-to-b from-[#ffd770] to-[#f5b83d] shadow-[0_4px_0_#b8860b]")}>
              {off ? <Percent3D prize={{ nameAr: it.nameAr, kind: "DISCOUNT_PERCENT", discountPercent: it.discountPercent ?? null }} size={24} /> : <Gift className="h-8 w-8 text-[#2a1606]" aria-hidden="true" />}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-black leading-6 text-[#fff6ea]">{localizedRewardName(lang,it)}</span>
              <span className="mt-1.5 block"><Price coins={it.priceCoins} gems={gemsOf(it)} /></span>
            </span>
            {why || !catalog?.purchaseEnabled || !it.purchaseAvailable
              ? <span className="max-w-[90px] shrink-0 text-end text-[13px] font-bold text-[#a99592]">{why ?? t("قريب", "Coming soon")}</span>
              : <button type="button" onClick={() => setConfirm({ kind: "item", item: it, key: newKey() })} className={btnGoldSm + " shrink-0"}>{t("اختار", "Choose")}</button>}
          </Settle>;
        })}
      </ul>)}

    <BottomSheet open={!!confirm} title={confirm?.kind === "box" ? t("تفتح الصندوق؟", "Open the box?") : confirm?.kind === "item" ? localizedRewardName(lang,confirm.item) : ""} onClose={() => !busy && setConfirm(null)} testId="club-confirm-sheet">
      {confirm?.kind === "box" && <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl bg-[#140c11] px-4 py-4">
          <span className="text-[14px] font-bold text-[#d8c0ad]">{t("السعر", "Price")}</span><Price coins={confirm.box.priceCoins} size="lg" /></div>
        <p className={sub}>{t("هتدفع","You will pay")} {coinsWord(confirm.box.priceCoins)}{balance !== null && t(`، ورصيدك هيبقى ${coinsWord(Math.max(0, balance - confirm.box.priceCoins))}`, `, leaving ${coinsWord(Math.max(0, balance - confirm.box.priceCoins))}`)}{t(". الجايزة بتتحدد لما تفتح.",". Your prize is determined when you open it.")}</p>
        <button type="button" disabled={busy} onClick={() => doOpen(confirm.box, confirm.key)} className={btnGold + " w-full"}>{t("افتح الصندوق", "Open box")}</button>
        <button type="button" disabled={busy} onClick={() => setConfirm(null)} className={btnGhostBig + " w-full"}>{t("مش دلوقتي", "Not now")}</button>
      </div>}
      {confirm?.kind === "item" && <div className="space-y-4">
        <div className="flex items-center justify-between rounded-2xl bg-[#140c11] px-4 py-4">
          <span className="text-[14px] font-bold text-[#d8c0ad]">{t("السعر", "Price")}</span><Price coins={confirm.item.priceCoins} gems={gemsOf(confirm.item)} size="lg" /></div>
        <p className={sub}>{confirm.item.kind === "DISCOUNT_PERCENT" && typeof confirm.item.discountPercent === "number" ? t(`خصم ${confirm.item.discountPercent}% على الخدمة`, `${confirm.item.discountPercent}% off the service`) : t("الخدمة ببلاش", "Free service")}
          {confirm.item.expiresAfterDays !== null && t(`، والقسيمة صالحة ${confirm.item.expiresAfterDays} يوم`, `, voucher valid for ${confirm.item.expiresAfterDays} days`)}{t(". هتدفع", ". You will pay")} {priceText(confirm.item)}
          {balance !== null && confirm.item.priceCoins > 0 && t(`، ورصيدك هيبقى ${coinsWord(Math.max(0, balance - confirm.item.priceCoins))}`, `, leaving ${coinsWord(Math.max(0, balance - confirm.item.priceCoins))}`)}.</p>
        <button type="button" disabled={busy} onClick={() => doBuy(confirm.item, confirm.key)} className={btnGold + " w-full"}>{busy ? t("بنشتري…", "Purchasing…") : t("اشتري", "Buy")}</button>
        <button type="button" disabled={busy} onClick={() => setConfirm(null)} className={btnGhostBig + " w-full"}>{t("مش دلوقتي", "Not now")}</button>
      </div>}
    </BottomSheet>
    <MysteryBoxReveal phase={reveal?.phase ?? null} result={reveal?.result ?? null}
      canOpenAgain={!!reveal?.result && reveal.result.balanceAfter >= reveal.box.priceCoins}
      againLabel={reveal ? t(`افتح كمان بـ ${coinsWord(reveal.box.priceCoins)}`, `Open again for ${coinsWord(reveal.box.priceCoins)}`) : ""}
      onClose={() => setReveal(null)} onAgain={() => { const b = reveal?.box; setReveal(null); if (b) setConfirm({ kind: "box", box: b, key: newKey() }); }} />
    <Celebration open={!!bought} title={bought ? t(`${bought.nameAr} بقت بتاعتك!`, `${boughtItem?localizedRewardName(lang,boughtItem):bought.nameAr} is yours!`) : ""} onClose={() => setBought(null)} closeLabel={t("يا سلام", "Great!")}>
      {boughtItem && <div className="flex justify-center pb-1"><Percent3D prize={{ nameAr: boughtItem.nameAr, kind: boughtItem.kind === "DISCOUNT_PERCENT" ? "DISCOUNT_PERCENT" : "FREE_SERVICE", discountPercent: boughtItem.discountPercent ?? null }} size={54} /></div>}
      <p>{t("القسيمة متثبتة فوق لحد ما تستخدمها. في زيارتك الجاية قول للكاشير وهو يطبّقها.", "Your voucher is pinned until you use it. Show it to the cashier on your next visit.")}</p>
      {bought && <button type="button" onClick={() => { setBought(null); go("wallet"); }} className="mt-1 h-11 text-[15px] font-bold underline underline-offset-4">{t("شوف قسايمي", "See my vouchers")}</button>}
    </Celebration>
  </div>;
}

export function FunChallenges({ go }: { go: Go }) {
  const {lang, t, locale} = useClubLanguage();
  return <div className="flex flex-col items-center pt-6 text-center" data-testid="club-fun-challenges">
    <Settle order={0} from="pop"><Shanabo mood="wow" size={130} /></Settle>
    <Settle order={1}><h1 className={title + " mt-4"}>{t("التحديات جاية قريب", "Challenges coming soon")}</h1>
      <p className={sub + " mx-auto mt-2 max-w-[22rem]"}>{t("شنبو بيحضّرلك تحديات تكسب منها كوينز وجواهر. أول ما تبدأ هتلاقيها هنا.", "Shanabo is preparing challenges to earn coins and gems. They will appear here when ready.")}</p></Settle>
    <Settle order={2} className="mt-6 flex items-center justify-center gap-6 text-[#d8c0ad]">
      <span className="flex flex-col items-center gap-1 text-[13px] font-bold"><span className="grid h-14 w-14 place-items-center rounded-full bg-[#f5c451]/15"><HopCoin className="h-7 w-7 text-[#f5c451]" /></span>{t("كوينز", "Coins")}</span>
      <span className="flex flex-col items-center gap-1 text-[13px] font-bold"><span className="grid h-14 w-14 place-items-center rounded-full bg-[#b98cff]/15"><SpinGem className="h-7 w-7 text-[#d1b3ff]" /></span>{t("جواهر", "Gems")}</span>
    </Settle>
    <Settle order={3} className="w-full"><button type="button" onClick={() => go("home")} className={btnShare + " mt-8 w-full"}>{t("لحد ما تيجي، كبّر شجرتك", "Grow your tree in the meantime")}</button></Settle>
  </div>;
}

export function FunWallet({ member, go }: { member: VerifiedClubMember | null; go: Go }) {
  const {lang, t, locale} = useClubLanguage();
  const vouchers = member?.ownedVouchers ?? null;
  const { earned } = useVoucherPin();
  const active = [...earned, ...(vouchers?.filter(v => v.status === "active") ?? [])];
  const old = vouchers?.filter(v => v.status !== "active") ?? [];
  const gems = member?.gems ?? null;
  return <div className="space-y-7" data-testid="club-fun-wallet">
    <Settle order={0}><section className="relative overflow-hidden rounded-[28px] border-2 border-[#f5c451]/25 bg-gradient-to-b from-[#3b1a27] to-[#2b1720] px-5 pt-6 pb-5 text-center shadow-[0_6px_0_#140c11]" aria-label={t("رصيدك", "Your balance")}>
      <p className="text-[14px] font-black text-[#e7cfb9]">{t("رصيدك", "Your balance")}</p>
      <div className="mt-2 flex items-center justify-center gap-3">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-[#f5c451] shadow-[0_5px_0_#b8860b]"><HopCoin className="h-8 w-8 text-[#2a1606]" /></span>
        <span className="text-[56px] font-black leading-none text-[#fff6ea] [text-shadow:0_3px_0_#140c11]">
          {member?.coins === null || member?.coins === undefined ? "—" : <CountUp value={member.coins} testId="club-wallet-coins" />}</span>
      </div>
      <p className="mt-2 text-[15px] font-bold text-[#d8c0ad]">{t("كوين", "Coins")}</p>
      {!!member?.expiredCoins && member.expiredCoins > 0 && <p data-testid="club-wallet-expired" className="mx-auto mt-3 w-fit rounded-full bg-white/[.05] px-3 py-1 text-[13px] font-bold text-[#8e7f7c]">
        <span className="tabular-nums">{member.expiredCoins.toLocaleString(locale)}</span> {t("كوين انتهت صلاحيتها، لأنها أقدم من 90 يوم","coins expired after 90 days")}</p>}
      {gems && <div className="mx-auto mt-4 flex w-fit items-center gap-2 rounded-full bg-[#2c1d3f] px-4 py-2 ring-2 ring-[#b98cff]/40">
        <SpinGem className="h-6 w-6 text-[#d1b3ff]" testId="club-wallet-gem" />
        <span className="text-[22px] font-black leading-none text-[#efe3ff]"><CountUp value={gems.available ?? gems.balance} /></span>
        <span className="text-[14px] font-bold text-[#d1b3ff]">{(gems.available ?? gems.balance) === 1 ? t("جوهرة", "Gem") : t("جواهر", "Gems")}{gems.available !== undefined ? t(" تقدر تصرفها", " available to spend") : ""}</span>
      </div>}
    </section></Settle>
    <Settle order={1}><button type="button" onClick={() => go("rewards")} className={btnGold + " w-full"}>{t("اصرف كوينزك", "Spend your coins")}</button></Settle>
    <Settle order={2}><section aria-label={t("قسايمك", "Your vouchers")}>
      <h2 className="mb-3 flex items-center gap-2 text-[19px] font-black text-[#fff6ea]">{t("قسايمك", "Your vouchers")}
        {active.length > 0 && <span className="grid h-7 min-w-7 place-items-center rounded-full bg-[#58cc7a] px-2 text-[14px] font-black text-[#0b2a15]">{active.length}</span>}</h2>
      {vouchers === null && earned.length === 0 ? <p className={sub}>{t("قسايمك بتظهر بعد ما تسجّل دخولك.", "Your vouchers appear after you sign in.")}</p>
        : active.length === 0 ? <div className="flex items-center gap-3 rounded-2xl bg-[#1d1319] px-4 py-4"><Shanabo mood="wink" size={56} />
          <p className={sub + " flex-1"}>{t("مفيش قسايم دلوقتي. افتح صندوق أو اختار مكافأة وهتلاقيها هنا.", "No vouchers yet. Open a box or choose a reward to find one here.")}</p></div>
          : <ul className="space-y-3">{active.map((v, i) => <Settle as="li" key={v.id} order={3 + i}><VoucherTicket v={v} /></Settle>)}</ul>}
      {active.length > 0 && <p className="mt-3 text-[14px] leading-6 text-[#a99592]">{t("في زيارتك قول للكاشير إن معاك قسيمة، وهو يطبّقها على الخدمة.", "Tell the cashier you have a voucher during your visit to apply it.")}</p>}
    </section></Settle>
    {member?.movements && member.movements.length > 0 && <Settle order={5}><More title={t("آخر حركات الكوينز", "Recent coin activity")} testId="club-wallet-history"><MovementHistory initial={member.movements} /></More></Settle>}
    {old.length > 0 && <Settle order={6}><More title={t("قسايم قديمة", "Past vouchers")}><ul className="divide-y divide-white/[.07]">{old.map(v => <li key={v.id} className="flex justify-between py-3 text-[15px] text-[#d8c0ad]">
      <span>{localizedClubLabel(lang,v.title)}</span><span>{v.status === "used" ? t("اتستخدمت", "Used") : t("انتهت", "Expired")}</span></li>)}</ul></More></Settle>}
  </div>;
}

export function FunTier({ member, tiers }: { member: VerifiedClubMember | null; tiers: readonly PathTier[] }) {
  const {lang, t, locale} = useClubLanguage();
  const coinsWord = (n:number) => coinWords(n,lang);
  const gemsWordN = (n:number) => gemWords(n,lang);
  const gems = member?.gems ?? null;
  return <div className="space-y-4" data-testid="club-fun-tier">
    <Settle order={0} className="flex items-center justify-between gap-3"><h1 className={title}>{t("مستواك","Your tier")}{gems ? `: ${localizedClubTierName(lang,gems.tierCode,gems.tierName)}` : ""}</h1>
      {gems && <span className="inline-flex items-center gap-2 rounded-full bg-[#2c1d3f] px-4 py-2 ring-2 ring-[#b98cff]/40">
        <SpinGem className="h-6 w-6 text-[#d1b3ff]" /><span className="text-[22px] font-black leading-none text-[#efe3ff]"><CountUp value={gems.balance} /></span></span>}</Settle>
    <Settle order={1}><MascotSays mood={gems?.nextTier ? "wink" : "happy"} size={84}>
      {gems ? (gems.nextTier ? t(`${gemsWordN(gems.nextTier.gemsNeeded)} كمان وتوصل ${localizedClubTierName(lang,gems.nextTier.code,gems.nextTier.name)}.`, `${gemsWordN(gems.nextTier.gemsNeeded)} more to reach ${localizedClubTierName(lang,gems.nextTier.code,gems.nextTier.name)}.`) : t("وصلت للقمة!", "You reached the top!")) : t("كل صاحب يجي بكودك بيديك جوهرة.", "Every friend who visits with your code earns you a gem.")}
    </MascotSays></Settle>
    <Settle order={2}><TierPath tiers={tiers} gems={gems ? gems.balance : null} /></Settle>
  </div>;
}

export function FunProfile({ member, demo }: { member: VerifiedClubMember | null; demo: boolean }) {
  const {lang, t, locale} = useClubLanguage();
  return <div className="space-y-6 pt-2" data-testid="club-fun-profile">
    <Settle order={0} className="flex items-center gap-4">
      <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-[#f6e3cc]"><Shanabo size={64} /></span>
      <div className="min-w-0">
        <p className="text-[22px] font-black text-[#fff6ea]">{member?.displayName ?? t("حسابك", "Your account")}</p>
        {member && <p dir="ltr" className="text-start text-[14px] tracking-[.1em] text-[#d8c0ad]">{member.memberCode}</p>}
        {member?.tier && <p className="mt-1 inline-flex items-center gap-1.5 text-[15px] font-bold text-[#ffe3b0]"><Crown className="h-4 w-4 text-[#f5c451]" aria-hidden="true" />{member.tier}</p>}
      </div>
    </Settle>
    {member && <Settle order={1} className="grid grid-cols-2 gap-3">
      <div className="rounded-2xl bg-[#1d1319] px-4 py-4 text-center"><span className="flex items-center justify-center gap-2 text-[30px] font-black text-[#fff6ea]"><HopCoin className="h-6 w-6 text-[#f5c451]" />{member.coins === null ? "—" : <CountUp value={member.coins} />}</span><span className="text-[13px] font-bold text-[#d8c0ad]">{t("كوين", "Coins")}</span></div>
      <div className="rounded-2xl bg-[#1d1319] px-4 py-4 text-center"><span className="flex items-center justify-center gap-2 text-[30px] font-black text-[#fff6ea]"><Scissors className="h-6 w-6 text-[#e8798a]" aria-hidden="true" />{member.completedVisits === null ? "—" : <CountUp value={member.completedVisits} />}</span><span className="text-[13px] font-bold text-[#d8c0ad]">{t("زيارة", "Visits")}</span></div>
    </Settle>}
    <Settle order={2}><ClubMemberBookings demo={demo} /></Settle>
    <Settle order={3}><ClubSoundSettings /></Settle>
    <Settle order={3}><p className={sub}>{t("بياناتك ورصيدك بيظهروا ليك انت بس بعد ما تأكد رقمك.", "Only you can see your data and balance after verifying your number.")}</p></Settle>
    {member && !demo && <Settle order={4}><CutClubLogout /></Settle>}
  </div>;
}
