"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

export const MOBILE_MENU_ID = "global-mobile-navigation";

export function CutLogoMark({ compact = true }: { compact?: boolean }) {
  const { lang } = useLanguage();
  return (
    <Link
      href={lang === "en" ? "/en" : "/"}
      className="group inline-flex select-none items-center gap-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cut-warm-beige"
      aria-label="CUT Salon - Home"
    >
      <span
        className={`font-black tracking-widest text-cut-bronze transition-colors group-hover:text-cut-warm-beige ${
          compact ? "text-xs" : "text-sm"
        }`}
      >
        —
      </span>
      <span className="mx-0.5 text-center">
        <span
          className={`font-brand font-black leading-none tracking-[0.2em] text-cut-ivory ${
            compact ? "text-[15px]" : "text-lg"
          }`}
        >
          CUT
        </span>
        <span
          className={`-mt-0.5 block font-semibold tracking-[0.42em] text-cut-bronze transition-colors group-hover:text-cut-warm-beige ${
            compact ? "text-[5px]" : "text-[7px]"
          }`}
        >
          SALON
        </span>
      </span>
      <span
        className={`font-black tracking-widest text-cut-bronze transition-colors group-hover:text-cut-warm-beige ${
          compact ? "text-xs" : "text-sm"
        }`}
      >
        —
      </span>
    </Link>
  );
}
