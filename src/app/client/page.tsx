import { redirect } from "next/navigation";
import { singleAccountEnabled } from "@/lib/club/singleAccount";
import LegacyClientPage from "./LegacyClientPage";

export const dynamic = "force-dynamic";

/**
 * One account for customers: with CUT_CLUB_SINGLE_ACCOUNT_ENABLED on, the old «حسابي»
 * page is gone and every link to it (bookmarks, ?redirect=…) opens CUT CLUB, which signs
 * the customer in with a WhatsApp code. Query parameters are dropped on purpose.
 */
export default function ClientPage() {
  if (singleAccountEnabled()) redirect("/club");
  return <LegacyClientPage />;
}
