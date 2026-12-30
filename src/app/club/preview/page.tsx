import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CutClubExperience, { type ClubArea } from "@/components/club/CutClubExperience";
import { DEMO, DEMO_MEMBER } from "@/components/club/fun/demoData";

/**
 * Owner's preview of the playful CUT CLUB look, with made-up sample data.
 * 404 unless CUT_CLUB_FUN_UI_PREVIEW is "true". Never reads a session or a customer,
 * and no request leaves the page: the store, box and referrals run on the sample data.
 */
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";
export const metadata: Metadata = {
  title: "معاينة CUT CLUB",
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

const areas: readonly ClubArea[] = ["home", "wallet", "rewards", "memberships", "challenges", "referrals", "profile"];

export default async function ClubFunPreviewPage({ searchParams }: { searchParams: Promise<{ area?: string; look?: string; tree?: string }> }) {
  if (process.env.CUT_CLUB_FUN_UI_PREVIEW !== "true") notFound();
  const { area, look, tree } = await searchParams;
  // ?tree=new shows the home as a member with no friends yet (sample data only).
  const demo = tree === "new" ? { ...DEMO, tree: { ...DEMO.tree, size: 0, direct: 0, level2: 0, nodes: [],
    milestones: { ...DEMO.tree.milestones, next: { size: 5, needed: 5, coins: 25, gems: 0, titleAr: null } } } } : DEMO;
  const initialArea = areas.find(a => a === area) ?? (look === "old" ? "wallet" : "home");
  return <div>
    <p role="note" className="bg-[#f2c46d] px-4 py-2 text-center text-xs font-black text-[#2a1408]" dir="rtl">
      معاينة ببيانات تجريبية. مفيش أي رصيد أو عميل حقيقي هنا.
    </p>
    <CutClubExperience key={initialArea + (look ?? "") + (tree ?? "")} member={DEMO_MEMBER} demo={demo} funUi={look !== "old"} initialArea={initialArea} story />
  </div>;
}
