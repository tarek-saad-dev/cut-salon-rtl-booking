"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * One account for customers: CUT CLUB.
 * single  = CUT_CLUB_SINGLE_ACCOUNT_ENABLED is "true" on the server. The site then shows one
 *           sign-in button that opens CUT CLUB, and the old «حسابي» page (/client) is gone.
 * signedIn = this browser holds a CUT CLUB sign-in cookie. Only picks the button's words;
 *           CUT CLUB itself still checks the session with the cashier system.
 * store    = CUT_STORE_ENABLED is "true" on the server, so the menus show «المتجر» (/store).
 */
export type AccountEntry = Readonly<{ single: boolean; signedIn: boolean; store?: boolean }>;

const AccountEntryContext = createContext<AccountEntry>({ single: false, signedIn: false, store: false });

export function AccountEntryProvider({ value, children }: { value: AccountEntry; children: ReactNode }) {
  return <AccountEntryContext.Provider value={value}>{children}</AccountEntryContext.Provider>;
}

export const useAccountEntry = () => useContext(AccountEntryContext);

/** Where the one sign-in button goes. CUT CLUB shows its sign-in page to a guest. */
export const CLUB_ACCOUNT_HREF = "/club";
export const CLUB_PROFILE_HREF = "/club/profile";
