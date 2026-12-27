import { redirect } from "next/navigation";
import { singleAccountEnabled } from "@/lib/club/singleAccount";

export const dynamic = "force-dynamic";

/**
 * CUT CLUB public launch compatibility:
 * Never render the legacy phone/clientId-driven wallet, store or inventory.
 * Redirect old bookmarks to the public, non-personal CUT CLUB landing, or, with
 * one account switched on, to CUT CLUB itself (sign-in for a guest).
 * The incoming ?clientId / other query parameters are deliberately discarded.
 */
export default function LegacyCutClubRedirect() {
  redirect(singleAccountEnabled() ? "/club" : "/cut-club");
}
