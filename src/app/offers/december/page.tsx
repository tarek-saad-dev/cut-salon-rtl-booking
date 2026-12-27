import type { Metadata } from "next";
import OfferEndedPage from "@/components/offers/OfferEndedPage";

// The December exam ended (owner, 26 Dec 2026). Old links and shares land here.
export const metadata: Metadata = { title: "امتحان ديسمبر", robots: { index: false, follow: false } };

export default function DecemberEnded() {
  return <OfferEndedPage title="امتحان ديسمبر" />;
}
