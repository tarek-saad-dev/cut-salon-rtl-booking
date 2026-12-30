"use client";
/**
 * «إزاي CUT CLUB بيشتغل؟»: a story ring that opens the animated CUT CLUB stories over the page,
 * Instagram style. The stories themselves are one static page (public/cut-club-story.html) shown in a
 * same-origin frame; it asks to close with a message when the visitor taps ✕, presses Escape or taps
 * past the last story. The ring stays gold until the visitor has watched once on this device.
 * Shown only while CUT_CLUB_STORY_ENABLED is not "false" (decided on the server).
 */
import { useClubLanguage } from "./clubLanguage";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Play, X } from "lucide-react";

export const STORY_SRC = "/cut-club-story.html?embed=1";
const SEEN_KEY = "cutclub-story-seen-v1";

export function useStoryOverlay() {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    try { setSeen(window.localStorage.getItem(SEEN_KEY) === "1"); } catch { setSeen(false); }
  }, []);
  const show = useCallback(() => {
    setOpen(true);
    setSeen(true);
    try { window.localStorage.setItem(SEEN_KEY, "1"); } catch { /* private mode: the ring just stays gold */ }
  }, []);
  return { open, seen, show, close: useCallback(() => setOpen(false), []) };
}

export function StoryOverlay({ onClose, src, title }: { onClose: () => void; src?: string; title?: string }) {
  const {lang,dir,t,locale} = useClubLanguage();
  const label = title ?? t("إزاي CUT CLUB بيشتغل", "How CUT CLUB works");
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin === window.location.origin && (e.data as { type?: string } | null)?.type === "cutclub-story-close") onClose();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("message", onMsg);
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("message", onMsg);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={label} data-testid="cut-club-story-overlay"
      className="fixed inset-0 z-[200] bg-black">
      <iframe src={src ?? (lang === "en" ? "/cut-club-story-en.html?embed=1" : STORY_SRC)} title={label} className="h-full w-full border-0" allow="autoplay" />
      {/* A second way out for browsers where the frame can't reach the page. */}
      <button type="button" onClick={onClose} aria-label={t("قفل القصة", "Close story")}
        className="absolute bottom-[calc(14px+env(safe-area-inset-bottom))] left-1/2 hidden h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-[#1a1016]/90 px-5 text-sm font-black text-[#fff6ea] md:inline-flex">
        <X className="h-4 w-4" aria-hidden="true" /> {t("قفل","Close")}
      </button>
    </div>,
    document.body,
  );
}

/**
 * The same story as a small Instagram-style circle with one short word under it, for a corner of a card.
 * Gold and turning until watched, quiet after.
 */
export function CutClubStoryBubble() {
  const { t } = useClubLanguage();
  const { open, seen, show, close } = useStoryOverlay();
  const ring = seen ? "bg-[#5a4540]" : "bg-[conic-gradient(from_200deg,#f5c451,#e98e7a,#b36ad0,#4fbfc9,#f5c451)]";
  return <>
    <button type="button" onClick={show} data-testid="cut-club-story-ring" aria-label={t("إزاي CUT CLUB بيشتغل؟", "How does CUT CLUB work?")}
      className="group flex w-[76px] flex-col items-center gap-1 [touch-action:manipulation]">
      <span className="relative grid h-[52px] w-[52px] place-items-center rounded-full p-[3px]">
        <span aria-hidden="true" className={"absolute inset-0 rounded-full " + ring + (seen ? "" : " motion-safe:animate-[spin_6s_linear_infinite]")} />
        <span className="relative grid h-full w-full place-items-center rounded-full border-[3px] border-[#2b1720] bg-[#2a1a10] motion-safe:group-active:scale-95">
          <span dir="ltr" className="text-[11px] font-black tracking-[.04em] text-[#e7ae45] [font-family:Anton,Impact,sans-serif]">-CUT-</span>
        </span>
      </span>
      <span className="whitespace-nowrap text-[11px] font-bold leading-4 text-[#e7cfb9]">{t("إزاي بيشتغل؟", "How it works")}</span>
    </button>
    {open && <StoryOverlay onClose={close} />}
  </>;
}

/** The ring: Shanabo-gold when not watched yet, quiet after. */
export default function CutClubStoryRing({ variant = "club" }: { variant?: "club" | "auth" }) {
  const {lang,dir,t,locale} = useClubLanguage();
  const { open, seen, show, close } = useStoryOverlay();
  const ring = seen ? "bg-[#5a4540]" : "bg-[conic-gradient(from_200deg,#f5c451,#e98e7a,#b36ad0,#4fbfc9,#f5c451)]";
  const auth = variant === "auth";
  return <>
    <button type="button" onClick={show} data-testid="cut-club-story-ring"
      className={"group flex w-full items-center rounded-2xl text-start [touch-action:manipulation] " +
        (auth ? "mt-2 min-h-11 max-w-sm gap-2 bg-black/25 p-2 hover:bg-black/35 md:mt-6 md:gap-3 md:p-3" : "mb-5 gap-3 bg-[#1d1319] p-3 hover:bg-[#25181f]")}>
      <span className={"relative grid shrink-0 place-items-center rounded-full p-[3px] " + (auth ? "h-9 w-9 md:h-[60px] md:w-[60px]" : "h-[60px] w-[60px]")}>
        <span aria-hidden="true" className={"absolute inset-0 rounded-full " + ring + (seen ? "" : " motion-safe:animate-[spin_6s_linear_infinite]")} />
        <span className="relative grid h-full w-full place-items-center rounded-full border-[3px] border-[#140c11] bg-[#2a1a10] motion-safe:group-hover:scale-105">
          <span dir="ltr" className={"font-black tracking-[.04em] text-[#e7ae45] [font-family:Anton,Impact,sans-serif] " + (auth ? "text-[9px] md:text-[13px]" : "text-[13px]")}>-CUT-</span>
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className={"block font-black text-[#fff6ea] " + (auth ? "text-[13px] leading-5 md:text-[16px] md:leading-normal" : "text-[16px]")}>{t("إزاي CUT CLUB بيشتغل؟", "How does CUT CLUB work?")}</span>
        <span className={"mt-0.5 block text-[#d8c0ad] " + (auth ? "text-[11px] leading-4 md:text-[14px] md:leading-6" : "text-[14px] leading-6")}>{t("الكوينز والجواهر وكودك في دقيقتين", "Coins, gems and your code in two minutes")}</span>
      </span>
      <span className={"grid shrink-0 place-items-center rounded-full bg-[#f5c451] text-[#2a1606] " + (auth ? "h-8 w-8 md:h-10 md:w-10" : "h-10 w-10")}>
        <Play className="h-4 w-4 translate-x-[-1px]" fill="currentColor" aria-hidden="true" />
      </span>
    </button>
    {open && <StoryOverlay onClose={close} />}
  </>;
}
