import "server-only";
import { cookies } from "next/headers";
import { clubCookieNames } from "./serverCasher";
import type { AccountEntry } from "@/context/AccountEntryContext";

/**
 * Off unless CUT_CLUB_SINGLE_ACCOUNT_ENABLED is "true" (switch: cut-club-single-account-switch.yml).
 * The switch takes effect only when the site restarts, which the VPS deploy does only for a new commit on main.
 */
export const singleAccountEnabled = () => process.env.CUT_CLUB_SINGLE_ACCOUNT_ENABLED === "true";

/** Read once per request in the root layout. No call to the cashier system. */
export async function readAccountEntry(): Promise<AccountEntry> {
  const single = singleAccountEnabled();
  const store = process.env.CUT_STORE_ENABLED === "true";
  if (!single) return { single: false, signedIn: false, store };
  const token = (await cookies()).get(clubCookieNames.session)?.value ?? "";
  return { single, signedIn: /^[A-Za-z0-9_-]{43}$/.test(token), store };
}
