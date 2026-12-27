"use client";
/**
 * Every voucher the member won or bought stays pinned at the top of CUT CLUB, like a golden ticket,
 * until it is used at the salon. A new one lands with a bounce and confetti so it feels earned.
 * Vouchers come from the member's account; ones won in this visit show at once, before the page reloads.
 */
import { useClubLanguage, localizedClubLabel } from "../clubLanguage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, Scissors, Ticket } from "lucide-react";
import Confetti from "./Confetti";
import { BottomSheet } from "./FunBits";
import { btnGold } from "./ClubFunContext";

export type PinnedVoucher = Readonly<{ id: string; title: string; expiryLabel: string | null; fresh?: boolean }>;
type Pin = { earned: readonly PinnedVoucher[]; add: (v: { title: string; expiresAfterDays: number | null }) => void; landed: number };
const Ctx = createContext<Pin>({ earned: [], add: () => undefined, landed: 0 });

export function VoucherPinProvider({ children, accountCount }: { children: ReactNode; accountCount: number }) {
  const [earned, setEarned] = useState<PinnedVoucher[]>([]);
  const [landed, setLanded] = useState(0);
  const seen = useRef(accountCount);
  // Once the account itself lists more vouchers (after a reload or refresh), the local copies are no longer needed.
  useEffect(() => { if (accountCount > seen.current) { setEarned([]); } seen.current = accountCount; }, [accountCount]);
  const add = useCallback((v: { title: string; expiresAfterDays: number | null }) => {
    setEarned(list => [{ id: "new-" + Date.now() + "-" + list.length, title: v.title, fresh: true,
      expiryLabel: v.expiresAfterDays !== null ? `صالحة ${v.expiresAfterDays} يوم` : null }, ...list]);
    setLanded(n => n + 1);
  }, []);
  const value = useMemo(() => ({ earned, add, landed }), [earned, add, landed]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useVoucherPin() { return useContext(Ctx); }

/** A voucher drawn as a ticket stub: the offer big on the right, the scissors stub on the left. */
export function VoucherTicket({ v }: { v: PinnedVoucher }) {
  const {lang,dir,t,locale} = useClubLanguage();
  return <div className="relative flex min-h-[88px] items-stretch overflow-hidden rounded-2xl bg-gradient-to-l from-[#ffd770] to-[#f5b83d] text-[#2a1606] shadow-[0_5px_0_#b8860b]"
    data-testid="club-voucher-ticket">
    <span aria-hidden="true" className="absolute left-[74px] top-[-9px] h-[18px] w-[18px] rounded-full bg-[#1d1319]" />
    <span aria-hidden="true" className="absolute bottom-[-9px] left-[74px] h-[18px] w-[18px] rounded-full bg-[#1d1319]" />
    <div className="min-w-0 flex-1 px-4 py-3">
      <p className="text-[17px] font-black leading-6">{localizedClubLabel(lang,v.title)}</p>
      <p className="mt-1 text-[13px] font-bold text-[#6b4510]">{v.expiryLabel ? localizedClubLabel(lang,v.expiryLabel) : t("جاهزة تستخدمها", "Ready to use")}{v.fresh ? t(" · جديدة", " · New") : ""}</p>
    </div>
    <div className="grid w-[83px] shrink-0 place-items-center border-r-2 border-dashed border-[#2a1606]/25">
      <Scissors className="h-7 w-7 -rotate-45" aria-hidden="true" />
    </div>
  </div>;
}

/** The pinned strip. Sticks under the site's top bar while the page scrolls. */
export default function VoucherPin({ account }: { account: readonly PinnedVoucher[] | null }) {
  const {lang,dir,t,locale} = useClubLanguage();
  const reduced = useReducedMotion();
  const { earned, landed } = useVoucherPin();
  const all = useMemo(() => [...earned, ...(account ?? [])], [earned, account]);
  const [open, setOpen] = useState(false);
  const [burst, setBurst] = useState(0);
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } if (landed) setBurst(b => b + 1); }, [landed]);
  const top = all[0];
  return <>
    <AnimatePresence initial={false}>
      {top && <motion.div key="pin" className="sticky top-[calc(var(--cut-mobile-nav-total,0px)+10px)] z-40 mb-5 xl:top-[88px]"
        initial={reduced ? false : { opacity: 0, y: -20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20 }}
        transition={{ type: "spring", stiffness: 360, damping: 22 }}>
        <motion.button type="button" onClick={() => setOpen(true)} data-testid="club-voucher-pin" data-count={all.length}
          aria-label={all.length > 1 ? t(`عندك ${all.length} قسايم جاهزة، أولها ${localizedClubLabel(lang,top.title)}`,`${all.length} vouchers ready, first: ${localizedClubLabel(lang,top.title)}`) : t(`قسيمتك جاهزة: ${localizedClubLabel(lang,top.title)}`,`Your voucher is ready: ${localizedClubLabel(lang,top.title)}`)}
          key={"b" + burst}
          animate={burst && !reduced ? { scale: [1, 1.08, 0.97, 1], rotate: [0, -2, 1.5, 0] } : undefined} transition={{ duration: 0.6 }}
          className="relative flex h-16 w-full items-center gap-3 overflow-visible rounded-2xl bg-gradient-to-l from-[#ffd770] to-[#f5b83d] px-3 text-start text-[#2a1606] shadow-[0_5px_0_#b8860b,0_12px_24px_rgba(0,0,0,.35)] [touch-action:manipulation] active:translate-y-[3px] active:shadow-[0_2px_0_#b8860b]">
          <span aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-2xl">
            {!reduced && <motion.span className="absolute inset-y-0 w-20 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent"
              initial={{ left: "-30%" }} animate={{ left: ["-30%", "130%"] }} transition={{ duration: 1.3, repeat: Infinity, repeatDelay: 4, ease: "easeInOut" }} />}
          </span>
          <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2a1606] text-[#ffd770]">
            <Ticket className="h-6 w-6" aria-hidden="true" />
            {all.length > 1 && <span className="absolute -left-2 -top-2 grid h-6 min-w-6 place-items-center rounded-full bg-[#e8798a] px-1 text-[12px] font-black text-white ring-2 ring-[#ffd770]">{all.length}</span>}
          </span>
          <span className="relative min-w-0 flex-1">
            <span className="block text-[12px] font-black text-[#6b4510]">{top.fresh ? t("كسبتها! قسيمتك جاهزة", "You won! Your voucher is ready") : t("قسيمتك جاهزة", "Your voucher is ready")}</span>
            <span className="block truncate text-[16px] font-black leading-6">{localizedClubLabel(lang,top.title)}</span>
          </span>
          <span className="relative flex shrink-0 items-center gap-0.5 text-[13px] font-black">{t("استخدمها", "Use it")}<ChevronLeft className="h-4 w-4" aria-hidden="true" /></span>
          <Confetti burst={burst} pieces={30} />
        </motion.button>
      </motion.div>}
    </AnimatePresence>
    <BottomSheet open={open} title={all.length > 1 ? t(`قسايمك (${all.length})`,`Your vouchers (${all.length})`) : t("قسيمتك", "Your voucher")} onClose={() => setOpen(false)} testId="club-voucher-sheet">
      <div className="space-y-4">
        <div className="max-h-[48vh] space-y-3 overflow-y-auto pb-2 pt-1">{all.map(v => <VoucherTicket key={v.id} v={v} />)}</div>
        <p className="text-[15px] leading-7 text-[#e7cfb9]">{t("في زيارتك الجاية قول للكاشير إن معاك قسيمة، وهو يطبّقها على الخدمة. هتفضل هنا لحد ما تستخدمها.", "Tell the cashier you have a voucher on your next visit. It stays here until you use it.")}</p>
        <a href="/book" className={btnGold + " w-full"}>{t("احجز زيارتك", "Book your visit")}</a>
      </div>
    </BottomSheet>
  </>;
}
