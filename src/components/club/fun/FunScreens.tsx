"use client";
/**
 * The playful CUT CLUB screens. One main thing per screen, one main button, details only when asked.
 * Home: the member's plant and referral code. Rewards: the mystery box or the store. Challenges: coming soon.
 * Wallet: balance, vouchers and history. Tier: the gem path. Profile: who you are and sign out.
 */
import { useEffect, useState, type ReactNode } from "react";
import { ChevronLeft, Coins, Crown, Gem, Gift, Ticket } from "lucide-react";
import type { VerifiedClubMember } from "../CutClubExperience";
import MovementHistory from "../MovementHistory";
import CutClubLogout from "../CutClubLogout";
import Shanabo from "./Shanabo";
import InviteCard from "./InviteCard";
import TierPath, { type PathTier } from "./TierPath";
import MysteryBoxReveal, { BoxArt, rarityOf } from "./MysteryBoxReveal";
import Celebration from "./Celebration";
import { BottomSheet, CountUp, MascotSays, More, XpBar } from "./FunBits";
import { btnGold, btnGoldSm, btnGhostBig, btnShare } from "./ClubFunContext";
import { buyReward, coinsWord, gemsWordN, newKey, openBox, useCatalog, type Bought } from "./useClubData";
import { chanceLabel, coins, gemsOf, prizeEffect, type BoxResult, type MysteryBox, type Reward } from "../rewardLabels";

export type FunTab = "home" | "rewards" | "challenges" | "wallet" | "memberships" | "profile";
type Go = (tab: FunTab) => void;

const title = "text-[22px] font-black leading-8 text-[#fff6ea]";
const sub = "text-[15px] leading-7 text-[#d8c0ad]";

function firstName(name: string) { return name.trim().split(/\s+/)[0] || name; }
function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Cairo" }).format(new Date()));
  return h >= 5 && h < 12 ? "صباح الفل" : "مساء الفل";
}

/** A tappable row with an icon, two lines and an arrow; rows sit together in one quiet group. */
function Row({ icon, label, detail, onClick, children, testId }: {
  icon: ReactNode; label: string; detail?: string; onClick: () => void; children?: ReactNode; testId?: string;
}) {
  return <button type="button" onClick={onClick} data-testid={testId}
    className="flex min-h-[76px] w-full items-center gap-3 px-4 py-3 text-right [touch-action:manipulation] active:bg-white/[.03]">
    <span className="grid h-12 w-12 shrink-0 place-items-center">{icon}</span>
    <span className="min-w-0 flex-1">
      <span className="block text-[16px] font-black text-[#fff6ea]">{label}</span>
      {detail && <span className="mt-0.5 block text-[14px] text-[#d8c0ad]">{detail}</span>}
      {children}
    </span>
    <ChevronLeft className="h-5 w-5 shrink-0 text-[#a99592]" aria-hidden="true" />
  </button>;
}

export function FunHome({ member, go }: { member: VerifiedClubMember | null; go: Go }) {
  const [hello, setHello] = useState<string | null>(null);
  useEffect(() => { if (member) setHello(`${greeting()} يا ${firstName(member.displayName)}`); }, [member]);
  const { catalog } = useCatalog();
  const box = catalog?.boxes?.find(b => b.stockState === "available") ?? catalog?.boxes?.[0] ?? null;
  const balance = member?.coins ?? catalog?.balance ?? null;
  const gems = member?.gems ?? null;
  const need = box && balance !== null ? Math.max(0, box.priceCoins - balance) : null;
  return <div className="space-y-6" data-testid="club-fun-home">
    {hello && <p className="text-[17px] font-bold text-[#f3dcc6]" suppressHydrationWarning>{hello}</p>}
    <InviteCard />
    <div className="divide-y divide-white/[.07] overflow-hidden rounded-[24px] bg-[#1d1319]">
      {box
        ? <Row testId="club-home-box" onClick={() => go("rewards")} icon={<BoxArt size={52} />} label="صندوق المفاجأة"
          detail={need === null ? `بـ ${coinsWord(box.priceCoins)}` : need === 0 ? `معاك كوينز تكفي تفتحه دلوقتي` : `فاضلك ${coinsWord(need)} وتفتحه`}>
          {need !== null && need > 0 && box.priceCoins > 0 && <span className="mt-2 block"><XpBar value={box.priceCoins - need} max={box.priceCoins} label="الكوينز للصندوق" /></span>}
        </Row>
        : <Row onClick={() => go("rewards")} icon={<Gift className="h-8 w-8 text-[#f5c451]" aria-hidden="true" />} label="المكافآت" detail="اصرف كوينزك على خصومات" />}
      {gems && <Row testId="club-home-tier" onClick={() => go("memberships")} icon={<Crown className="h-8 w-8 text-[#f5c451]" aria-hidden="true" />}
        label={`مستواك ${gems.tierName}`} detail={gems.nextTier ? `فاضلك ${gemsWordN(gems.nextTier.gemsNeeded)} على ${gems.nextTier.name}` : "وصلت لأعلى مستوى"}>
        {gems.nextTier && <span className="mt-2 block"><XpBar value={gems.balance} max={gems.balance + gems.nextTier.gemsNeeded} label={"التقدم لمستوى " + gems.nextTier.name} color="#b98cff" testId="club-fun-tier-bar" /></span>}
      </Row>}
    </div>
  </div>;
}

/** Store and mystery box, one at a time. Every purchase is confirmed in a sheet first. */
export function FunRewards({ go }: { go: Go }) {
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
  const balance = catalog?.balance ?? null;
  const gemBalance = typeof catalog?.gemBalance === "number" ? catalog.gemBalance : null;

  const failed = (reason: "sign-in" | "refused" | "failed") => {
    if (reason === "sign-in") { setStatus("sign-in"); return; }
    setError(reason === "refused" ? "مش متاح دلوقتي: ممكن يكون خلص أو رصيدك أو السعر اتغير. مفيش أي كوين اتخصم." : "حصلت مشكلة في الاتصال. جرّب تاني، ومش هيتخصم منك مرتين.");
    if (reason === "refused") refresh();
  };
  async function doOpen(box: MysteryBox, key: string) {
    setBusy(true); setError(null); setConfirm(null);
    setReveal({ phase: "shaking", result: null, box });
    const [r] = await Promise.all([openBox(box, key, balance, demo), new Promise(res => setTimeout(res, 1300))]);
    setBusy(false);
    if (r.ok) {
      setReveal({ phase: "revealed", result: r.value, box });
      if (demo) setCatalog(c => c && { ...c, balance: r.value.balanceAfter }); else refresh();
    } else { setReveal(null); failed(r.reason); }
  }
  async function doBuy(item: Reward, key: string) {
    if (!catalog) return;
    setBusy(true); setError(null);
    const r = await buyReward(item, key, catalog, demo);
    setBusy(false); setConfirm(null);
    if (r.ok) {
      setBought(r.value);
      if (demo) setCatalog(c => c && { ...c, balance: r.value.balanceAfter, gemBalance: typeof c.gemBalance === "number" ? Math.max(0, c.gemBalance - r.value.gemsCharged) : c.gemBalance });
      else refresh();
    } else failed(r.reason);
  }
  const priceText = (it: Reward) => [it.priceCoins > 0 ? coinsWord(it.priceCoins) : "", gemsOf(it) > 0 ? gemsWordN(gemsOf(it)) : ""].filter(Boolean).join(" + ");
  const missing = (it: Reward) => {
    if (it.stockState === "out_of_stock") return "خلصت";
    if (balance !== null && balance < it.priceCoins) return `ناقصك ${coinsWord(it.priceCoins - balance)}`;
    if (gemBalance !== null && gemBalance < gemsOf(it)) return `ناقصك ${gemsWordN(gemsOf(it) - gemBalance)}`;
    return null;
  };
  const items = [...(catalog?.items ?? [])].sort((a, b) => Number(!!missing(a)) - Number(!!missing(b)) || a.priceCoins - b.priceCoins);
  const box = boxes.find(b => b.stockState === "available") ?? boxes[0] ?? null;
  const canOpen = !!box && !!catalog?.purchaseEnabled && box.purchaseAvailable && box.canAfford !== false;

  return <div className="space-y-5" data-testid="club-fun-rewards">
    <div className="flex items-center justify-between">
      <h1 className={title}>المكافآت</h1>
      {balance !== null && <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#2a1c24] px-4 text-[16px] font-black text-[#ffe3b0]">
        <Coins className="h-5 w-5 text-[#f5c451]" aria-hidden="true" /><CountUp value={balance} testId="club-rewards-balance" /></span>}
    </div>
    {boxes.length > 0 && <div role="tablist" aria-label="نوع المكافآت" className="grid grid-cols-2 rounded-2xl bg-[#1d1319] p-1">
      {(["box", "store"] as const).map(v => <button key={v} type="button" role="tab" aria-selected={shown === v} onClick={() => setView(v)}
        className={"h-12 rounded-xl text-[15px] font-black [touch-action:manipulation] " + (shown === v ? "bg-[#f5c451] text-[#2a1606] shadow-[0_3px_0_#b8860b]" : "text-[#d8c0ad]")}>
        {v === "box" ? "صندوق المفاجأة" : "المتجر"}</button>)}
    </div>}
    {error && <p role="alert" className="rounded-2xl bg-[#3a2410] px-4 py-3 text-[15px] text-[#ffe3b0]">{error}</p>}
    {status === "loading" && <p role="status" className={sub + " py-10 text-center"}>بنجهّز المكافآت…</p>}
    {status === "error" && <p role="alert" className={sub + " py-10 text-center"}>مقدرناش نحمّل المكافآت. جرّب تاني بعد شوية.</p>}
    {status === "sign-in" && <div className="py-8 text-center"><p className={sub}>سجّل دخولك علشان تشوف مكافآتك.</p><a href="/club" className={btnGold + " mt-4 w-full"}>سجّل دخولك</a></div>}

    {status === "ready" && shown === "box" && box && <section aria-label="صندوق المفاجأة" data-testid="mystery-box" className="flex flex-col items-center pt-2 text-center">
      <BoxArt size={170} />
      <p className="mt-1 text-[20px] font-black text-[#fff6ea]">{box.nameAr}</p>
      <p className={sub}>كل فتحة بتكسب جايزة. حظك يا ترى إيه؟</p>
      <button type="button" disabled={!canOpen || busy} onClick={() => setConfirm({ kind: "box", box, key: newKey() })} className={btnGold + " mt-5 w-full"} data-testid="club-open-box">
        {canOpen ? `افتحه بـ ${coinsWord(box.priceCoins)}` : box.stockState === "out_of_stock" ? "الصندوق خلص دلوقتي" : !catalog?.purchaseEnabled ? "الفتح قريب" : balance !== null && balance < box.priceCoins ? `ناقصك ${coinsWord(box.priceCoins - balance)}` : "مش متاح دلوقتي"}
      </button>
      <button type="button" onClick={() => setOdds(o => !o)} aria-expanded={odds} className="mt-4 h-11 text-[15px] font-bold text-[#f3dcc6] underline underline-offset-4">
        {odds ? "إخفاء الجوايز" : "إيه اللي ممكن يطلع؟"}</button>
      {odds && <ul className="mt-2 w-full divide-y divide-white/[.07] text-right" data-testid="mystery-box-odds">
        {box.prizes.map((p, i) => <li key={i} className="flex items-center justify-between gap-3 py-3 text-[15px]" data-testid="mystery-box-prize">
          <span className="flex items-center gap-2 text-[#fff3e6]"><span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: rarityOf(p).color }} />{p.nameAr}</span>
          <span className="tabular-nums text-[#d8c0ad]">{chanceLabel(p.chancePercent)}</span>
        </li>)}
      </ul>}
    </section>}

    {status === "ready" && shown === "store" && (items.length === 0
      ? <p className={sub + " py-10 text-center"}>مفيش مكافآت دلوقتي. أول ما الصالون ينزّل مكافآت هتلاقيها هنا.</p>
      : <ul className="divide-y divide-white/[.07] overflow-hidden rounded-[24px] bg-[#1d1319]" data-testid="club-store-list">
        {items.map(it => {
          const why = missing(it);
          const off = it.kind === "DISCOUNT_PERCENT" && typeof it.discountPercent === "number";
          return <li key={it.id} className="flex min-h-[80px] items-center gap-3 px-4 py-3" data-testid="club-store-item">
            <span className={"grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-[17px] font-black " + (off ? "bg-[#3b1a27] text-[#ffe3b0]" : "bg-[#f5c451] text-[#2a1606]")} dir="ltr">
              {off ? `-${it.discountPercent}%` : <Gift className="h-7 w-7" aria-hidden="true" />}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-black leading-6 text-[#fff6ea]">{it.nameAr}</span>
              <span className="mt-0.5 block text-[14px] text-[#d8c0ad]">{priceText(it)}</span>
            </span>
            {why || !catalog?.purchaseEnabled || !it.purchaseAvailable
              ? <span className="shrink-0 text-[13px] font-bold text-[#a99592]">{why ?? "قريب"}</span>
              : <button type="button" onClick={() => setConfirm({ kind: "item", item: it, key: newKey() })} className={btnGoldSm + " shrink-0"}>اختار</button>}
          </li>;
        })}
      </ul>)}

    <BottomSheet open={!!confirm} title={confirm?.kind === "box" ? "تفتح الصندوق؟" : confirm?.kind === "item" ? confirm.item.nameAr : ""} onClose={() => !busy && setConfirm(null)} testId="club-confirm-sheet">
      {confirm?.kind === "box" && <div className="space-y-4">
        <p className={sub}>هتدفع {coinsWord(confirm.box.priceCoins)}{balance !== null && `، ورصيدك هيبقى ${coinsWord(Math.max(0, balance - confirm.box.priceCoins))}`}. الجايزة بتتحدد لما تفتح.</p>
        <button type="button" disabled={busy} onClick={() => doOpen(confirm.box, confirm.key)} className={btnGold + " w-full"}>افتح الصندوق</button>
        <button type="button" disabled={busy} onClick={() => setConfirm(null)} className={btnGhostBig + " w-full"}>مش دلوقتي</button>
      </div>}
      {confirm?.kind === "item" && <div className="space-y-4">
        <p className={sub}>{confirm.item.kind === "DISCOUNT_PERCENT" && typeof confirm.item.discountPercent === "number" ? `خصم ${confirm.item.discountPercent}% على الخدمة` : "الخدمة ببلاش"}
          {confirm.item.expiresAfterDays !== null && `، والقسيمة صالحة ${confirm.item.expiresAfterDays} يوم`}. هتدفع {priceText(confirm.item)}
          {balance !== null && confirm.item.priceCoins > 0 && `، ورصيدك هيبقى ${coinsWord(Math.max(0, balance - confirm.item.priceCoins))}`}.</p>
        <button type="button" disabled={busy} onClick={() => doBuy(confirm.item, confirm.key)} className={btnGold + " w-full"}>{busy ? "بنشتري…" : "اشتري"}</button>
        <button type="button" disabled={busy} onClick={() => setConfirm(null)} className={btnGhostBig + " w-full"}>مش دلوقتي</button>
      </div>}
    </BottomSheet>
    <MysteryBoxReveal phase={reveal?.phase ?? null} result={reveal?.result ?? null}
      canOpenAgain={!!reveal?.result && reveal.result.balanceAfter >= reveal.box.priceCoins}
      againLabel={reveal ? `افتح كمان بـ ${coinsWord(reveal.box.priceCoins)}` : ""}
      onClose={() => setReveal(null)} onAgain={() => { const b = reveal?.box; setReveal(null); if (b) setConfirm({ kind: "box", box: b, key: newKey() }); }} />
    <Celebration open={!!bought} title={bought ? `${bought.nameAr} بقت بتاعتك!` : ""} onClose={() => setBought(null)} closeLabel="يا سلام">
      <p>القسيمة في محفظتك. في زيارتك الجاية قول للكاشير وهو يطبّقها.</p>
      {bought && <button type="button" onClick={() => { setBought(null); go("wallet"); }} className="mt-1 h-11 text-[15px] font-bold underline underline-offset-4">شوف قسايمي</button>}
    </Celebration>
  </div>;
}

export function FunChallenges({ go }: { go: Go }) {
  return <div className="flex flex-col items-center pt-6 text-center" data-testid="club-fun-challenges">
    <Shanabo mood="wow" size={130} />
    <h1 className={title + " mt-4"}>التحديات جاية قريب</h1>
    <p className={sub + " mt-2 max-w-[22rem]"}>شنبو بيحضّرلك تحديات تكسب منها كوينز وجواهر. أول ما تبدأ هتلاقيها هنا.</p>
    <button type="button" onClick={() => go("home")} className={btnShare + " mt-8 w-full"}>لحد ما تيجي، كبّر شجرتك</button>
  </div>;
}

export function FunWallet({ member, go }: { member: VerifiedClubMember | null; go: Go }) {
  const vouchers = member?.ownedVouchers ?? null;
  const active = vouchers?.filter(v => v.status === "active") ?? [];
  const old = vouchers?.filter(v => v.status !== "active") ?? [];
  return <div className="space-y-7" data-testid="club-fun-wallet">
    <section className="flex flex-col items-center pt-2 text-center" aria-label="رصيدك">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-[#f5c451] shadow-[0_5px_0_#b8860b]"><Coins className="h-9 w-9 text-[#2a1606]" aria-hidden="true" /></span>
      <p className="mt-3 text-[44px] font-black leading-none text-[#fff6ea]">{member?.coins === null || member?.coins === undefined ? "—" : <CountUp value={member.coins} testId="club-wallet-coins" />}</p>
      <p className="mt-1 text-[15px] font-bold text-[#d8c0ad]">كوين</p>
      {member?.gems && <p className="mt-3 inline-flex items-center gap-1.5 text-[16px] font-bold text-[#e2ccff]"><Gem className="h-5 w-5" aria-hidden="true" />
        {gemsWordN(member.gems.available ?? member.gems.balance)}{member.gems.available !== undefined ? " تقدر تصرفها" : ""}</p>}
      <button type="button" onClick={() => go("rewards")} className={btnGold + " mt-6 w-full"}>اصرف كوينزك</button>
    </section>
    <section aria-label="قسايمك">
      <h2 className="mb-2 text-[18px] font-black text-[#fff6ea]">قسايمك</h2>
      {vouchers === null ? <p className={sub}>قسايمك بتظهر بعد ما تسجّل دخولك.</p>
        : active.length === 0 ? <p className={sub}>مفيش قسايم دلوقتي. اشتري مكافأة أو افتح صندوق.</p>
          : <ul className="divide-y divide-white/[.07]">{active.map(v => <li key={v.id} className="flex items-center gap-3 py-3">
            <Ticket className="h-6 w-6 shrink-0 text-[#58cc7a]" aria-hidden="true" />
            <span className="min-w-0 flex-1"><span className="block text-[16px] font-bold text-[#fff6ea]">{v.title}</span>
              {v.expiryLabel && <span className="block text-[14px] text-[#d8c0ad]">{v.expiryLabel}</span>}</span>
            <span className="text-[13px] font-bold text-[#58cc7a]">جاهزة</span>
          </li>)}</ul>}
      {active.length > 0 && <p className="mt-2 text-[14px] text-[#a99592]">في زيارتك قول للكاشير وهو يطبّق القسيمة.</p>}
    </section>
    {member?.movements && member.movements.length > 0 && <More title="آخر حركات الكوينز" testId="club-wallet-history"><MovementHistory initial={member.movements} /></More>}
    {old.length > 0 && <More title="قسايم قديمة"><ul className="divide-y divide-white/[.07]">{old.map(v => <li key={v.id} className="flex justify-between py-3 text-[15px] text-[#d8c0ad]">
      <span>{v.title}</span><span>{v.status === "used" ? "اتستخدمت" : "انتهت"}</span></li>)}</ul></More>}
  </div>;
}

export function FunTier({ member, tiers }: { member: VerifiedClubMember | null; tiers: readonly PathTier[] }) {
  const gems = member?.gems ?? null;
  return <div className="space-y-4" data-testid="club-fun-tier">
    <h1 className={title}>مستواك{gems ? `: ${gems.tierName}` : ""}</h1>
    <MascotSays mood={gems?.nextTier ? "wink" : "happy"} size={84}>
      {gems ? (gems.nextTier ? `${gemsWordN(gems.nextTier.gemsNeeded)} كمان وتوصل ${gems.nextTier.name}.` : "وصلت للقمة!") : "كل صاحب يجي بكودك بيديك جوهرة."}
    </MascotSays>
    <TierPath tiers={tiers} gems={gems ? gems.balance : null} />
  </div>;
}

export function FunProfile({ member, demo }: { member: VerifiedClubMember | null; demo: boolean }) {
  return <div className="space-y-6 pt-2" data-testid="club-fun-profile">
    <div className="flex items-center gap-4">
      <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-full bg-[#f6e3cc]"><Shanabo size={64} /></span>
      <div className="min-w-0">
        <p className="text-[22px] font-black text-[#fff6ea]">{member?.displayName ?? "حسابك"}</p>
        {member && <p dir="ltr" className="text-right text-[14px] tracking-[.1em] text-[#d8c0ad]">{member.memberCode}</p>}
        {member?.tier && <p className="mt-1 text-[15px] font-bold text-[#ffe3b0]">{member.tier}</p>}
      </div>
    </div>
    <p className={sub}>بياناتك ورصيدك بيظهروا ليك انت بس بعد ما تأكد رقمك.</p>
    {member && !demo && <CutClubLogout />}
  </div>;
}
