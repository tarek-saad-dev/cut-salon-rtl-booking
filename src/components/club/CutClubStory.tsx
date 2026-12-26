"use client";
/**
 * «إزاي CUT CLUB بيشتغل؟»: a story ring that opens the animated CUT CLUB stories over the page,
 * Instagram style. The stories themselves are one static page (public/cut-club-story.html) shown in a
 * same-origin frame; it asks to close with a message when the visitor taps ✕, presses Escape or taps
 * past the last story. The ring stays gold until the visitor has watched once on this device.
 * Shown only while CUT_CLUB_STORY_ENABLED is not "false" (decided on the server).
 */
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

export function StoryOverlay({ onClose }: { onClose: () => void }) {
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
    <div role="dialog" aria-modal="true" aria-label="إزاي CUT CLUB بيشتغل" data-testid="cut-club-story-overlay"
      className="fixed inset-0 z-[200] bg-black">
      <iframe src={STORY_SRC} title="إزاي CUT CLUB بيشتغل" className="h-full w-full border-0" allow="autoplay" />
      {/* A second way out for browsers where the frame can't reach the page. */}
      <button type="button" onClick={onClose} aria-label="قفل القصة"
        className="absolute bottom-[calc(14px+env(safe-area-inset-bottom))] left-1/2 hidden h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-[#1a1016]/90 px-5 text-sm font-black text-[#fff6ea] md:inline-flex">
        <X className="h-4 w-4" aria-hidden="true" /> قفل
      </button>
    </div>,
    document.body,
  );
}

/** The ring: Shanabo-gold when not watched yet, quiet after. */
export default function CutClubStoryRing({ variant = "club" }: { variant?: "club" | "auth" }) {
  const { open, seen, show, close } = useStoryOverlay();
  const ring = seen ? "bg-[#5a4540]" : "bg-[conic-gradient(from_200deg,#f5c451,#e98e7a,#b36ad0,#4fbfc9,#f5c451)]";
  return <>
    <button type="button" onClick={show} data-testid="cut-club-story-ring"
      className={"group flex w-full items-center gap-3 rounded-2xl p-3 text-right [touch-action:manipulation] " +
        (variant === "auth" ? "mt-6 max-w-sm bg-black/25 hover:bg-black/35" : "mb-5 bg-[#1d1319] hover:bg-[#25181f]")}>
      <span className="relative grid h-[60px] w-[60px] shrink-0 place-items-center rounded-full p-[3px]">
        <span aria-hidden="true" className={"absolute inset-0 rounded-full " + ring + (seen ? "" : " motion-safe:animate-[spin_6s_linear_infinite]")} />
        <span className="relative grid h-full w-full place-items-center rounded-full border-[3px] border-[#140c11] bg-[#2a1a10] motion-safe:group-hover:scale-105">
          <span dir="ltr" className="text-[13px] font-black tracking-[.04em] text-[#e7ae45] [font-family:Anton,Impact,sans-serif]">-CUT-</span>
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-black text-[#fff6ea]">إزاي CUT CLUB بيشتغل؟</span>
        <span className="mt-0.5 block text-[14px] leading-6 text-[#d8c0ad]">الكوينز والجواهر وكودك في دقيقتين</span>
      </span>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f5c451] text-[#2a1606]">
        <Play className="h-4 w-4 translate-x-[-1px]" fill="currentColor" aria-hidden="true" />
      </span>
    </button>
    {open && <StoryOverlay onClose={close} />}
  </>;
}
