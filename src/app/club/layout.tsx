import type { Metadata } from "next";
import type { ReactNode } from "react";
import CrewInviteKeeper from "@/components/club/CrewInviteKeeper";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";
export const metadata: Metadata = {
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function ClubLayout({ children }: { children: ReactNode }) {
  return <><CrewInviteKeeper />{children}</>;
}
