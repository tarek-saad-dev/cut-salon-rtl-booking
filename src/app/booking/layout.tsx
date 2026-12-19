import type { Metadata } from "next";
import type { ReactNode } from "react";

// "حجوزاتي" lookup page (find a booking by code / upcoming by phone). It is linked from booking
// confirmations, so it is not redirected to /book; it stays out of search with its own title.
export const metadata: Metadata = {
  title: { absolute: "حجوزاتي — ابحث عن حجزك | CUT Salon" },
  description: "اعرض حجزك في CUT Salon بكود الحجز أو تابع مواعيدك القادمة، أو احجز ميعاد جديد في جليم أو كامب شيزار.",
  alternates: { canonical: "/booking" },
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
