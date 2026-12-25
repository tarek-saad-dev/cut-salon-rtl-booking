"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Catalog } from "../rewardLabels";
import type { ClubReferralTree } from "@/lib/club/clubReferralTree";

/** Sample data for the owner's preview page only. Never filled from a real customer. */
export type ClubDemo = Readonly<{
  catalog: Catalog;
  referralCode: string;
  successfulReferrals: number;
  tree: Extract<ClubReferralTree, { status: "ACTIVE" }>;
}>;

type ClubFun = Readonly<{ enabled: boolean; demo: ClubDemo | null }>;
const Ctx = createContext<ClubFun>({ enabled: false, demo: null });

export function ClubFunProvider({ enabled, demo = null, children }: { enabled: boolean; demo?: ClubDemo | null; children: ReactNode }) {
  return <Ctx.Provider value={{ enabled, demo }}>{children}</Ctx.Provider>;
}
/** Whether the playful CUT CLUB look is on, and the preview's sample data if this is the preview. */
export function useClubFun(): ClubFun { return useContext(Ctx); }

/** Raised, tactile buttons: a thick bottom edge that disappears when pressed. */
export const chunky = "relative inline-flex min-h-12 select-none items-center justify-center gap-2 rounded-2xl px-5 text-sm font-black transition-[transform,box-shadow] duration-100 active:translate-y-[4px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3d9bf] disabled:translate-y-0 disabled:opacity-60";
export const chunkyGold = chunky + " bg-[#f2c46d] text-[#2a1408] shadow-[0_4px_0_#b07d23] active:shadow-[0_0_0_#b07d23]";
export const chunkyCream = chunky + " bg-[#f1dcc6] text-[#2b121b] shadow-[0_4px_0_#b99b80] active:shadow-[0_0_0_#b99b80]";
export const chunkyGhost = chunky + " border-2 border-[#e6c5a5]/35 bg-white/[.04] text-[#f6e3cc] shadow-[0_4px_0_rgba(230,197,165,.25)] active:shadow-none";
export const chunkyGreen = chunky + " bg-[#58cc7a] text-[#0c2a16] shadow-[0_4px_0_#2f9a50] active:shadow-[0_0_0_#2f9a50]";
