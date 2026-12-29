"use client";

import { useEffect, useRef, type RefObject } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Crown,
  MapPin,
  MessageCircle,
  Scissors,
  ShoppingBag,
  Sparkles,
  Tag,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { navigationLabels } from "@/lib/i18n/navigation";
import { CLUB_ACCOUNT_HREF, useAccountEntry } from "@/context/AccountEntryContext";
import { localizedPair, localizeHref } from "@/lib/localizedRoutes";
import { publicContact } from "@/lib/branches";
import Shanabo from "@/components/club/fun/Shanabo";

import { MOBILE_MENU_ID } from "./CutLogoMark";
export { MOBILE_MENU_ID } from "./CutLogoMark";
export { CutLogoMark } from "./CutLogoMark";

type LabelKey = keyof typeof navigationLabels;
type Tile = { key: LabelKey; href: string; icon: LucideIcon; tint: string };

/** Six tiles, each a place on the site. Booking and CUT CLUB get their own big cards above them. */
const TILES: readonly Tile[] = [
  { key: "services", href: "/#services", icon: Scissors, tint: "bg-[#3a1c24] text-[#f4b8c4]" },
  { key: "prices", href: "/prices", icon: Tag, tint: "bg-[#3b2a17] text-[#f1cd94]" },
  { key: "barbers", href: "/#barbers", icon: Users, tint: "bg-[#1f2b33] text-[#a9d3ec]" },
  { key: "branches", href: "/#branches", icon: MapPin, tint: "bg-[#1f3127] text-[#a7e0b9]" },
  { key: "groom", href: "/groom", icon: Crown, tint: "bg-[#33203a] text-[#dcb6f0]" },
  { key: "appointments", href: "/booking", icon: CalendarCheck, tint: "bg-[#2f2a1f] text-[#e9dcb2]" },
];

/** Only a real page counts as "here": a section of the home page is never marked. */
function isActivePath(pathname: string, href: string) {
  if (href.includes("#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function LanguagePill({ onDone }: { onDone: () => void }) {
  const { lang, setLang } = useLanguage();
  const pair = localizedPair(usePathname());
  const base = "inline-flex min-h-10 flex-1 items-center justify-center rounded-full px-3 text-[13px] font-black transition";
  const on = "bg-cut-ivory text-cut-black";
  const off = "text-cut-ivory/75 hover:text-cut-ivory";
  const option = (target: "ar" | "en", text: string) => {
    if (lang === target) return <span className={`${base} ${on}`} aria-current="true" lang={target}>{text}</span>;
    // Public pages have their own English address; the rest follow the saved language.
    if (pair) return <a href={target === "en" ? pair[1] : pair[0]} hrefLang={target === "ar" ? "ar-EG" : "en"} lang={target} onClick={onDone} className={`${base} ${off}`}>{text}</a>;
    return <button type="button" lang={target} onClick={() => setLang(target)} className={`${base} ${off}`}>{text}</button>;
  };
  return (
    <div role="group" aria-label={lang === "ar" ? "اللغة" : "Language"} className="flex flex-1 items-center gap-1 rounded-full border border-cut-ivory/15 bg-black/30 p-1">
      {option("ar", "العربية")}
      {option("en", "English")}
    </div>
  );
}

/** Site menu bottom sheet: locks page scroll while open, closes on Escape, returns focus to the trigger. */
export default function MobileMenuSheet({
  open,
  onClose,
  returnFocusRef,
}: {
  open: boolean;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement>;
}) {
  const pathname = usePathname() ?? "";
  const { lang, dir } = useLanguage();
  const reduced = useReducedMotion();
  const wasOpenRef = useRef(false);
  const label = (key: LabelKey) => navigationLabels[key][lang];
  const { single, signedIn, store } = useAccountEntry();
  const Forward = dir === "rtl" ? ArrowLeft : ArrowRight;
  const clubButton = single ? label(signedIn ? "clubWallet" : "signIn") : label("menuClubEnter");

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open && wasOpenRef.current) returnFocusRef?.current?.focus();
    wasOpenRef.current = open;
    return () => {
      document.body.style.overflow = "";
    };
  }, [open, returnFocusRef]);

  useEffect(() => {
    if (!open) return;
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [open, onClose]);

  const pop = (i: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 14, scale: 0.94 },
          animate: { opacity: 1, y: 0, scale: 1 },
          transition: { delay: 0.08 + i * 0.035, type: "spring" as const, stiffness: 420, damping: 28 },
        };

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            type="button"
            key="global-nav-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[56] bg-black/70 backdrop-blur-[2px] xl:hidden"
            aria-label={label("closeMenu")}
            onClick={onClose}
          />
          <motion.div
            key="global-nav-sheet"
            id={MOBILE_MENU_ID}
            role="dialog"
            aria-modal="true"
            aria-label={label("menuNav")}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="fixed inset-x-0 bottom-0 z-[57] flex max-h-[92svh] flex-col overflow-hidden rounded-t-[1.75rem] border-t border-cut-ivory/10 bg-[#141010] shadow-[0_-24px_70px_rgba(0,0,0,0.6)] xl:hidden"
            dir={dir}
            lang={lang}
          >
            <div className="flex justify-center pb-1 pt-2.5" aria-hidden>
              <span className="h-1.5 w-11 rounded-full bg-cut-ivory/20" />
            </div>

            <div className="flex items-center justify-between px-5 pb-2 pt-1">
              <span className="font-brand text-[15px] font-black tracking-[0.3em] text-cut-ivory" dir="ltr">
                CUT <span className="text-cut-bronze">SALON</span>
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label={label("closeMenu")}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-cut-ivory/10 text-cut-ivory transition hover:bg-cut-ivory/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cut-warm-beige"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>

            <nav
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2"
              aria-label={label("menuNav")}
            >
              {/* CUT CLUB: the one way in to a customer's account. */}
              <motion.div {...pop(0)}>
                <Link
                  href={CLUB_ACCOUNT_HREF}
                  onClick={onClose}
                  data-testid="menu-club-card"
                  className="relative flex items-center gap-3 overflow-hidden rounded-[1.4rem] border border-[#7a2638]/60 bg-[linear-gradient(135deg,#3a1420_0%,#24121a_55%,#1a1014_100%)] p-3.5 pe-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cut-warm-beige"
                >
                  <span aria-hidden className="pointer-events-none absolute -end-8 -top-10 h-32 w-32 rounded-full bg-[#f1cd94]/10 blur-2xl" />
                  <span className="shrink-0" aria-hidden>
                    <Shanabo mood="wink" size={64} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[11px] font-black tracking-[0.2em] text-[#f1cd94]" dir="ltr">
                      CUT CLUB <Sparkles className="h-3.5 w-3.5" strokeWidth={2.25} />
                    </span>
                    <span className="mt-1 block text-[15px] font-black leading-snug text-cut-ivory">
                      {label(single && signedIn ? "menuClubMember" : "menuClubGuest")}
                    </span>
                    <span className="mt-2.5 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#f6e3cc] px-4 text-[13px] font-black text-[#3a1420]">
                      {clubButton}
                      <Forward className="h-3.5 w-3.5" strokeWidth={2.5} />
                    </span>
                  </span>
                </Link>
              </motion.div>

              {/* Booking: the main thing people open the menu for. */}
              <motion.div {...pop(1)}>
                <Link
                  href="/book"
                  onClick={onClose}
                  className="mt-3 flex items-center gap-3 rounded-[1.4rem] bg-cut-ivory p-3.5 text-cut-black shadow-[0_10px_30px_rgba(0,0,0,0.35)] transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cut-warm-beige"
                >
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cut-black text-cut-ivory">
                    <CalendarDays className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-black">{label("booking")}</span>
                    <span className="block text-[12px] font-semibold text-cut-black/65">{label("menuBookHint")}</span>
                  </span>
                  <Forward className="h-5 w-5 shrink-0" strokeWidth={2.25} />
                </Link>
              </motion.div>

              <ul className="mt-3 grid grid-cols-3 gap-2.5">
                {TILES.map((tile, i) => {
                  const href = localizeHref(tile.href, lang);
                  const active = isActivePath(pathname, href);
                  const Icon = tile.icon;
                  return (
                    <motion.li key={tile.key} {...pop(i + 2)}>
                      <Link
                        href={href}
                        onClick={onClose}
                        aria-current={active ? "page" : undefined}
                        className={`flex aspect-[1/0.92] flex-col items-center justify-center gap-2 rounded-[1.15rem] border px-1 text-center transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cut-warm-beige ${
                          active ? "border-cut-warm-beige/70 bg-[#2a211d]" : "border-cut-ivory/10 bg-[#1e1918] hover:bg-[#262020]"
                        }`}
                      >
                        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${tile.tint}`}>
                          <Icon className="h-5 w-5" strokeWidth={2} />
                        </span>
                        <span className="text-[13px] font-bold leading-tight text-cut-ivory">{label(tile.key)}</span>
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>

              {store && (
                <motion.div {...pop(TILES.length + 2)}>
                  <Link
                    href="/store"
                    onClick={onClose}
                    data-testid="menu-store-link"
                    aria-current={isActivePath(pathname, "/store") ? "page" : undefined}
                    className="mt-2.5 flex min-h-14 items-center gap-3 rounded-[1.15rem] border border-cut-ivory/10 bg-[#1e1918] px-3 text-cut-ivory transition hover:bg-[#262020] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cut-warm-beige"
                  >
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#3b2a17] text-[#f1cd94]">
                      <ShoppingBag className="h-5 w-5" strokeWidth={2} />
                    </span>
                    <span className="text-[14px] font-black">{label("store")}</span>
                  </Link>
                </motion.div>
              )}

              <motion.div {...pop(TILES.length + 3)} className="mt-3 flex items-center justify-between gap-2">
                <Link
                  href="/cut-club"
                  onClick={onClose}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-[13px] font-bold text-[#f1cd94] underline-offset-4 hover:underline"
                >
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={2.25} />
                  {label("clubAbout")}
                </Link>
                {/* «حسابي» is shown only while the one-account switch is off; with it on, CUT CLUB above is the account. */}
                {!single && (
                  <Link
                    href="/client"
                    onClick={onClose}
                    data-testid="menu-account-link"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-[13px] font-bold text-cut-ivory/80"
                  >
                    <User className="h-3.5 w-3.5" strokeWidth={2} />
                    {label("account")}
                  </Link>
                )}
              </motion.div>

              <motion.div {...pop(TILES.length + 3)} className="mt-3 flex items-center gap-2 border-t border-cut-ivory/10 pt-4">
                <LanguagePill onDone={onClose} />
                <a
                  href={publicContact.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-full bg-[#1f3127] px-4 text-[13px] font-black text-[#a7e0b9]"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={2.25} />
                  {label("whatsapp")}
                </a>
              </motion.div>
            </nav>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}
