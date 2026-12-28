import type { Metadata } from "next";
import type { ReactNode } from "react";

// "حجوزاتي" signed account appointments page (explicit legacy code lookup remains secondary). It is linked from booking
// confirmations, so it is not redirected to /book; it stays out of search with its own title.
export const metadata: Metadata = {
  title: { absolute: "حجوزاتي | CUT Salon" },
  description: "تابع مواعيدك القادمة في CUT Salon من حسابك المؤكد، أو احجز ميعاد جديد.",
  alternates: { canonical: "/booking" },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
