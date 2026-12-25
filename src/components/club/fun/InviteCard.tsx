"use client";
import { useState } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import GrowTree from "./GrowTree";
import Celebration from "./Celebration";
import { BottomSheet } from "./FunBits";
import { btnGold, btnShare, btnSoft } from "./ClubFunContext";
import { friendsWord, milestonePrize, useReferral, useTree, type ActiveTree } from "./useClubData";

const shareText = (code: string) => `استخدم كودي ${code} في CUT Salon وخد خصم على أول زيارة ليك.`;
const waLink = (code: string) => `https://wa.me/?text=${encodeURIComponent(shareText(code))}`;

/** "كبّرها بـ٥ أصحاب" with the right Arabic count. */
function growBy(n: number) { return n === 1 ? "بصاحب واحد" : n === 2 ? "بصاحبين" : `بـ${friendsWord(n)}`; }

/** How grown the plant is: one of five stages between the last prize reached and the next one. */
export function plantStage(tree: ActiveTree | null, fallbackFriends: number): number {
  if (!tree) return Math.min(4, fallbackFriends);
  const next = tree.milestones.next;
  if (!next) return 4;
  const base = Math.max(0, ...tree.milestones.steps.filter(s => s.size <= tree.size).map(s => s.size));
  return Math.max(0, Math.min(4, Math.floor((4 * (tree.size - base)) / Math.max(1, next.size - base))));
}

/** The code as a ticket. Tapping it copies the code. */
function Ticket({ code, onCopy }: { code: string; onCopy: () => void }) {
  return <button type="button" onClick={onCopy} aria-label={"انسخ كود الدعوة " + code} data-testid="club-code-ticket"
    className="relative block w-full overflow-hidden rounded-2xl border-2 border-dashed border-[#f5c451]/70 bg-[#140c11] px-4 py-3 text-center [touch-action:manipulation]">
    <span aria-hidden="true" className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#2b1720]" />
    <span aria-hidden="true" className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-[#2b1720]" />
    <span className="block text-[12px] font-bold text-[#d8c0ad]">كودك</span>
    <span dir="ltr" className="mt-0.5 block break-all font-mono text-[17px] font-black tracking-[.06em] text-[#ffe3b0]">{code}</span>
  </button>;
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
  const code = referral && referral.status === "ACTIVE" ? referral.code : null;
  const friends = tree ? tree.nodes.filter(n => n.depth === 1).map(n => n.name) : [];
  const count = tree ? tree.size : referral && referral.status !== "LINK_REQUIRED" ? referral.summary.successfulReferrals : 0;
  const next = tree?.milestones.next ?? null;
  const line = !code ? (status === "loading" ? "…" : "شجرتك مستنية كودك")
    : next ? `كبّرها ${growBy(next.needed)} وخد ${milestonePrize(next)}`
      : "كل صاحب يجي بكودك بيكسبك كوينز وجوهرة";
  const copy = async () => {
    if (!code) return;
    try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); }
  };
  const onActivate = async () => {
    setBusy(true); setNote(null);
    const r = await activate();
    setBusy(false);
    if (r === "ok") setParty(true);
    else if (r === "paid-visit") setNote("كودك بيطلع بعد أول زيارة مدفوعة في الصالون.");
    else setNote("مقدرناش نطلّع الكود دلوقتي. جرّب تاني بعد شوية.");
  };
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return <section aria-label="ادعي صحابك" data-testid="club-invite-card"
    className="rounded-[28px] border-2 border-[#f5c451]/30 bg-gradient-to-b from-[#3b1a27] to-[#2b1720] px-5 pt-5 pb-6 shadow-[0_6px_0_#140c11]">
    <GrowTree friends={friends} slots={next ? next.needed : 3} stage={plantStage(tree, count)} line={line}
      seedLabel={code ? "ابعت كودك لصاحب يكبّر شجرتك" : "طلّع كودك وابدأ شجرتك"}
      onSeed={() => {
        if (code) setSheet(true);
        else if (referral?.status === "NOT_ACTIVATED" && referral.canActivate) void onActivate();
        else if (typeof window !== "undefined") window.location.assign("/book");
      }} />
    <div className="mt-5 space-y-3">
      {code && <>
        <Ticket code={code} onCopy={copy} />
        <a href={waLink(code)} target="_blank" rel="noopener noreferrer" className={btnShare + " w-full"} data-testid="club-share-whatsapp">
          <MessageCircle className="h-5 w-5" aria-hidden="true" />ابعت كودك على واتساب
        </a>
        <div className="flex gap-3">
          <button type="button" onClick={copy} className={btnSoft + " flex-1"}>
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}{copied ? "اتنسخ" : "انسخ الكود"}
          </button>
          {canShare && <button type="button" onClick={() => { navigator.share({ text: shareText(code) }).catch(() => undefined); }} className={btnSoft + " flex-1"}>مشاركة</button>}
        </div>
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
      {code && count > 0 && <p className="text-center text-[14px] text-[#d8c0ad]">جالك {friendsWord(count)} بكودك</p>}
    </div>

    <BottomSheet open={sheet && !!code} title="ابعت كودك لصاحب" onClose={() => setSheet(false)} testId="club-share-sheet">
      {code && <div className="space-y-3">
        <p className="text-[15px] leading-7 text-[#e7cfb9]">صاحبك ياخد خصم على أول زيارة، وانت تكبّر شجرتك.</p>
        <Ticket code={code} onCopy={copy} />
        <a href={waLink(code)} target="_blank" rel="noopener noreferrer" className={btnShare + " w-full"}>
          <MessageCircle className="h-5 w-5" aria-hidden="true" />ابعته على واتساب
        </a>
        <button type="button" onClick={copy} className={btnSoft + " w-full"}>{copied ? "اتنسخ" : "انسخ الكود"}</button>
      </div>}
    </BottomSheet>
    <Celebration open={party} title="كودك جاهز!" onClose={() => setParty(false)} closeLabel="يلا أشاركه">
      <p>ابعته لصحابك، وكل صاحب يدفع أول فاتورة بيكبّر شجرتك.</p>
    </Celebration>
  </section>;
}
