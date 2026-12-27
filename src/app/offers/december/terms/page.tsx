import type { Metadata } from "next";
import OfferEndedPage from "@/components/offers/OfferEndedPage";

export const metadata: Metadata = { title: "امتحان ديسمبر", robots: { index: false, follow: false } };

export default function DecemberTermsEnded() {
  return <OfferEndedPage title="امتحان ديسمبر" />;
}
