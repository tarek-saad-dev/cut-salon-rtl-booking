"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Copy, MessageCircle } from "lucide-react";
import GrowTree from "./GrowTree";
import Celebration from "./Celebration";
import { playCutSound } from "@/lib/sound/cutSounds";
import Confetti from "./Confetti";
import Shanabo from "./Shanabo";
import { Settle } from "./Motion";
import { BottomSheet } from "./FunBits";
import { btnGold, btnShare, btnSoft } from "./ClubFunContext";
import { friendsWord, milestonePrize, useReferral, useTree, type ActiveTree } from "./useClubData";
import { inviteLink } from "@/lib/booking/inviteCode";

const shareText = (code: string) => `استخدم كودي ${code} في CUT Salon وخد خصم على أول زيارة ليك.\nاحجز من هنا: ${inviteLink(code)}`;
const waLink = (code: string) => `https://wa.me/?text=${encodeURIComponent(shareText(code))}`;

/** "كبّرها بـ٥ أصحاب" with the right Arabic count. */
function growBy(n: number) { return n === 1 ? "بصاحب واحد" : n === 2 ? "بصاحبين" : `بـ${friendsWord(n)}`; }

/** How grown the plant is: one of five stages between the last prize reached and the next one. */
const SEEN_KEY = "cutclub.tree.seenDirect";
/**
 * How many friends joined since this device last showed the tree. The first look only remembers the
 * count (no celebration). The count is saved after the moment is shown, so it plays once.
 */
export function useTreeGrowth(direct: number | null): number {
  const [fresh, setFresh] = useState(0);
  useEffect(() => {
    if (direct === null || typeof window === "undefined") return;
    let seen: number | null = null;
    try { const raw = window.localStorage.getItem(SEEN_KEY); seen = raw === null ? null : Number(raw); } catch { seen = null; }
    if (seen !== null && Number.isSafeInteger(seen) && direct > seen) setFresh(direct - seen);
    try { window.localStorage.setItem(SEEN_KEY, String(direct)); } catch { /* private mode: no memory, no harm */ }
  }, [direct]);
  return fresh;
}

export function plantStage(tree: ActiveTree | null, fallbackFriends: number): number {
  if (!tree) return Math.min(4, fallbackFriends);
  const next = tree.milestones.next;
  if (!next) return 4;
  const base = Math.max(0, ...tree.milestones.steps.filter(s => s.size <= tree.size).map(s => s.size));
  return Math.max(0, Math.min(4, Math.floor((4 * (tree.size - base)) / Math.max(1, next.size - base))));
}

/** The code as a ticket with a shine that sweeps across it. Tapping it copies the code with a little stamp. */
function Ticket({ code, onCopy, copied }: { code: string; onCopy: () => void; copied: boolean }) {
  const reduced = useReducedMotion();
  const [burst, setBurst] = useState(0);
  return <motion.button type="button" onClick={() => { onCopy(); setBurst(b => b + 1); }} aria-label={"انسخ كود الدعوة " + code} data-testid="club-code-ticket"
    animate={burst && !reduced ? { scale: [1, 0.94, 1.04, 1], rotate: [0, -1.5, 1, 0] } : undefined} transition={{ duration: 0.45 }}
    className="relative block w-full overflow-visible rounded-2xl border-2 border-dashed border-[#f5c451]/70 bg-[#140c11] px-4 py-3 text-center [touch-action:manipulation]">
    <span aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-2xl">
      {!reduced && <motion.span className="absolute inset-y-0 w-16 -skew-x-12 bg-gradient-to-r from-transparent via-[#ffe3b0]/25 to-transparent"
        initial={{ left: "-30%" }} animate={{ left: ["-30%", "130%"] }} transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 3.2, ease: "easeInOut", delay: 0.8 }} />}
    </span>
    <span aria-hidden="true" className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#2b1720]" />
    <span aria-hidden="true" className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#2b1720]" />
    <span className="relative block text-[12px] font-bold text-[#d8c0ad]">{copied ? "اتنسخ! ابعته لصاحبك" : "كودك · دوس عليه تنسخه"}</span>
    <span dir="ltr" data-testid="club-code-text" className={"relative mt-0.5 block break-all font-mono font-black text-[#ffe3b0] " + (code.length > 20 ? "text-[14px] tracking-[0] min-[380px]:text-[15px]" : code.length > 14 ? "text-[17px] tracking-[.03em]" : "text-[19px] tracking-[.08em]")}>{code}</span>
    <AnimatePresence>{copied && <motion.span key="ok" aria-hidden="true"
      className="absolute -top-3 left-3 grid h-8 w-8 place-items-center rounded-full bg-[#58cc7a] text-[#0b2a15] shadow-[0_3px_0_#2e9a4f]"
      initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 16 }}>
      <Check className="h-5 w-5" strokeWidth={3} /></motion.span>}</AnimatePresence>
    <Confetti burst={burst} pieces={18} />
  </motion.button>;
}

/** The WhatsApp button breathes now and then, so the main step is always the one that catches the eye. */
function ShareButton({ code, onShared, label, testId }: { code: string; onShared: () => void; label: string; testId?: string }) {
  const reduced = useReducedMotion();
  return <motion.a href={waLink(code)} target="_blank" rel="noopener noreferrer" onClick={onShared} className={btnShare + " w-full"} data-testid={testId}
    animate={reduced ? undefined : { scale: [1, 1.035, 1] }} transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 3.5, ease: "easeInOut", delay: 1.4 }}>
    <motion.span aria-hidden="true" className="inline-grid" animate={reduced ? undefined : { rotate: [0, -14, 12, -6, 0] }}
      transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 3.7, delay: 1.5 }}><MessageCircle className="h-6 w-6" /></motion.span>
    {label}
  </motion.a>;
}

/**
 * The heart of CUT CLUB: the member's plant, their code and one big button to send it.
 * Every empty seed on the plant opens the same "send your code" sheet.
 */
export default function InviteCard() {
  const { referral, status, activate } = useReferral();
  const { tree } = useTree();
  const [sheet, setSheet] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [party, setParty] = useState(false);
  const [thanks, setThanks] = useState(false);
  const sharedAt = useRef(0);
  useEffect(() => {
    const back = () => {
      if (document.visibilityState !== "visible" || !sharedAt.current) return;
      if (Date.now() - sharedAt.current < 10 * 60_000) setThanks(true);
      sharedAt.current = 0;
    };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);
  const onShared = () => { sharedAt.current = Date.now(); };
  const code = referral && referral.status === "ACTIVE" ? referral.code : null;
  // Newest first, so a friend who just joined shows on the plant right away.
  const friends = tree ? tree.nodes.filter(n => n.depth === 1).map(n => n.name).reverse() : [];
  const fresh = useTreeGrowth(tree ? tree.direct : null);
  const count = tree ? tree.size : referral && referral.status !== "LINK_REQUIRED" ? referral.summary.successfulReferrals : 0;
  const next = tree?.milestones.next ?? null;
  const line = !code ? (status === "loading" ? "…" : "شجرتك مستنية كودك")
    : next ? `كبّرها ${growBy(next.needed)} وخد ${milestonePrize(next)}`
      : "كل صاحب يجي بكودك بيكسبك كوينز وجوهرة";
  const copy = async () => {
    if (!code) return;
    try { await navigator.clipboard.writeText(code); setCopied(true); playCutSound("copy", "club"); setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); }
  };
  const onActivate = async () => {
    setBusy(true); setNote(null);
    const r = await activate();
    setBusy(false);
    if (r === "ok") { setParty(true); playCutSound("gem", "club"); }
    else if (r === "paid-visit") setNote("كودك بيطلع بعد أول زيارة مدفوعة في الصالون.");
    else setNote("مقدرناش نطلّع الكود دلوقتي. جرّب تاني بعد شوية.");
  };
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return <section aria-label="ادعي صحابك" data-testid="club-invite-card"
    className="rounded-[28px] border-2 border-[#f5c451]/30 bg-gradient-to-b from-[#3b1a27] to-[#2b1720] px-5 pt-5 pb-6 shadow-[0_6px_0_#140c11]">
    <Settle order={0}><GrowTree friends={friends} slots={next ? next.needed : 3} stage={plantStage(tree, count)} line={line}
      fresh={fresh} levels={tree ? { direct: tree.direct, level2: tree.level2 } : undefined}
      progress={tree && next ? { have: tree.size, target: next.size } : undefined}
      seedLabel={code ? "ابعت كودك لصاحب يكبّر شجرتك" : "طلّع كودك وابدأ شجرتك"}
      onSeed={() => {
        if (code) setSheet(true);
        else if (referral?.status === "NOT_ACTIVATED" && referral.canActivate) void onActivate();
        else if (typeof window !== "undefined") window.location.assign("/book");
      }} /></Settle>
    <div className="mt-5 space-y-3">
      {code && <>
        <Settle order={2}><Ticket code={code} onCopy={copy} copied={copied} /></Settle>
        <Settle order={3}><ShareButton code={code} onShared={onShared} label="ابعت كودك على واتساب" testId="club-share-whatsapp" /></Settle>
        <Settle order={4} className="flex gap-3">
          <button type="button" onClick={copy} className={btnSoft + " flex-1"}>
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}{copied ? "اتنسخ" : "انسخ الكود"}
          </button>
          {canShare && <button type="button" onClick={() => { onShared(); navigator.share({ text: shareText(code) }).then(() => { setThanks(true); playCutSound("tree", "club"); }).catch(() => undefined); }} className={btnSoft + " flex-1"}>مشاركة</button>}
        </Settle>
      </>}
      {!code && referral?.status === "NOT_ACTIVATED" && referral.canActivate &&
        <button type="button" disabled={busy} onClick={onActivate} className={btnGold + " w-full"} data-testid="club-activate-code">
          {busy ? "بنطلّع كودك…" : "طلّع كودي"}
        </button>}
      {!code && referral?.status === "NOT_ACTIVATED" && !referral.canActivate && <>
        <p className="text-center text-[15px] leading-7 text-[#e7cfb9]">كودك بيطلع بعد أول زيارة مدفوعة في الصالون.</p>
        <a href="/book" className={btnGold + " w-full"}>احجز زيارتك</a>
      </>}
      {!code && referral?.status === "LINK_REQUIRED" && <>
        <p className="text-center text-[15px] leading-7 text-[#e7cfb9]">اطلب من الكاشير في زيارتك الجاية يربط حسابك، وكودك هيظهر هنا.</p>
        <a href="/book" className={btnGold + " w-full"}>احجز زيارتك</a>
      </>}
      {status === "sign-in" && <a href="/club" className={btnGold + " w-full"}>سجّل دخولك</a>}
      {(status === "off" || status === "error") && <p className="text-center text-[15px] text-[#e7cfb9]">كود الدعوة مش متاح دلوقتي.</p>}
      {note && <p role="status" className="text-center text-[15px] text-[#ffe3b0]">{note}</p>}
      {code && count > 0 && <Settle order={5}><p className="text-center text-[14px] text-[#d8c0ad]">جالك {friendsWord(count)} بكودك</p></Settle>}
      <AnimatePresence>{thanks && <motion.div key="thanks" role="status" data-testid="club-share-thanks"
        initial={{ opacity: 0, y: 10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
        transition={{ type: "spring", stiffness: 380, damping: 20 }}
        className="relative flex items-center gap-3 rounded-2xl bg-[#1f3a28] px-3 py-3 text-right">
        <Confetti burst={1} pieces={24} />
        <Shanabo mood="happy" size={54} />
        <p className="flex-1 text-[14px] font-bold leading-6 text-[#d7f7e0]">برافو! أول ما صاحبك يدفع أول فاتورة، شجرتك هتكبر.</p>
        <button type="button" onClick={() => setThanks(false)} className="h-11 px-2 text-[13px] font-bold text-[#9fe0b2]">تمام</button>
      </motion.div>}</AnimatePresence>
    </div>

    <BottomSheet open={sheet && !!code} title="ابعت كودك لصاحب" onClose={() => setSheet(false)} testId="club-share-sheet">
      {code && <div className="space-y-3">
        <p className="text-[15px] leading-7 text-[#e7cfb9]">صاحبك ياخد خصم على أول زيارة، وانت تكبّر شجرتك.</p>
        <Ticket code={code} onCopy={copy} copied={copied} />
        <ShareButton code={code} onShared={() => { onShared(); setSheet(false); }} label="ابعته على واتساب" />
        <button type="button" onClick={copy} className={btnSoft + " w-full"}>{copied ? "اتنسخ" : "انسخ الكود"}</button>
      </div>}
    </BottomSheet>
    <Celebration open={party} title="كودك جاهز!" onClose={() => setParty(false)} closeLabel="يلا أشاركه">
      <p>ابعته لصحابك، وكل صاحب يدفع أول فاتورة بيكبّر شجرتك.</p>
    </Celebration>
  </section>;
}
