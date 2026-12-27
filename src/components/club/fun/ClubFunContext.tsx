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

/**
 * Raised, tactile buttons: a thick bottom edge that disappears when pressed. Pressing moves the button
 * by a transform only, so nothing around it shifts. Fixed heights so a tap never changes a size.
 */
const press = "relative inline-flex select-none items-center justify-center gap-2 rounded-2xl font-black transition-[transform,box-shadow] duration-75 active:translate-y-[4px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#ffe3b0] disabled:pointer-events-none disabled:opacity-50 [touch-action:manipulation]";
const big = press + " h-14 px-6 text-[17px]";
const small = press + " h-12 px-5 text-[15px]";
export const btnShare = big + " bg-[#58cc7a] text-[#0b2a15] shadow-[0_5px_0_#2e9a4f] active:shadow-[0_1px_0_#2e9a4f]";
export const btnGold = big + " club-tap bg-[#f5c451] text-[#2a1606] shadow-[0_5px_0_#b8860b] active:shadow-[0_1px_0_#b8860b]";
export const btnGoldSm = small + " club-tap bg-[#f5c451] text-[#2a1606] shadow-[0_4px_0_#b8860b] active:shadow-[0_0_0_#b8860b]";
export const btnSoft = small + " border-2 border-[#ffffff22] bg-[#2a1c24] text-[#fff3e6] shadow-[0_4px_0_#120b10] active:shadow-[0_0_0_#120b10]";
export const btnGhostBig = big + " border-2 border-[#ffffff26] bg-[#2a1c24] text-[#fff3e6] shadow-[0_5px_0_#120b10] active:shadow-[0_1px_0_#120b10]";
