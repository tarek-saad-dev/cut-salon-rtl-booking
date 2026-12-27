"use client";

import { UserRound, Wallet } from "lucide-react";
import { CLUB_ACCOUNT_HREF, useAccountEntry } from "@/context/AccountEntryContext";
import { useLanguage } from "@/context/LanguageContext";
import { navigationLabels } from "@/lib/i18n/navigation";

/** The site's one sign-in button. Signing in or signing up lands the customer in CUT CLUB. */
export default function ClubAccountButton({ className = "" }: { className?: string }) {
  const { signedIn } = useAccountEntry();
  const { lang } = useLanguage();
  const text = navigationLabels[signedIn ? "clubWallet" : "signIn"][lang];
  const Icon = signedIn ? Wallet : UserRound;
  return (
    <a
      href={CLUB_ACCOUNT_HREF}
      data-testid="club-account-button"
      className={`inline-flex h-11 items-center gap-2 rounded-xl border border-cut-warm-beige/45 bg-cut-black/70 px-4 text-sm font-bold text-cut-ivory transition hover:border-cut-warm-beige hover:bg-cut-burgundy/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cut-warm-beige ${className}`}
    >
      <Icon className="h-4 w-4 text-cut-warm-beige" aria-hidden="true" />
      <span className="whitespace-nowrap">{text}</span>
    </a>
  );
}
