/**
 * A distinct look for each CUT PASS monthly card (owner 2026-12-30), picked from the card's Arabic name
 * the same way the cashier does (casher src/lib/cut-pass/cardTheme.ts), so a card looks the same on both.
 * Every theme is a dark card with light text, so text stays clearly readable on it.
 */
import { Crown, Droplets, Scissors, Star, Ticket, Wind, type LucideIcon } from "lucide-react";

export type PassThemeKey = "mazboot" | "beard" | "hair" | "skin" | "complete" | "plain";
export type PassTheme = {
  key: PassThemeKey;
  /** Name shown big on the card; the plain look keeps the card's full name. */
  title: (nameAr: string) => string;
  taglineAr: string;
  taglineEn: string;
  icon: LucideIcon;
  /** Card background (dark), its edge, the accent for price and icon, and the badge colors. */
  background: string;
  edge: string;
  accent: string;
  badgeBg: string;
  badgeText: string;
};

const short = (nameAr: string) => nameAr.replace(/^PASS\s+/, "");

const THEMES: ReadonlyArray<[string, PassTheme]> = [
  ["المظبوط", { key: "mazboot", title: short, taglineAr: "شعر ودقن ونضافة بشرة، بالظبط اللي محتاجه", taglineEn: "Hair, beard and a skin clean, just right",
    icon: Star, background: "linear-gradient(145deg,#4a3505 0%,#2a1d0a 55%,#1d1319 100%)", edge: "#f5c451", accent: "#ffd770", badgeBg: "#f5c451", badgeText: "#2a1606" }],
  ["الكامل", { key: "complete", title: short, taglineAr: "كل حاجة في كارت واحد", taglineEn: "Everything on one card",
    icon: Crown, background: "linear-gradient(145deg,#33155f 0%,#211040 55%,#160c26 100%)", edge: "#c9a7ff", accent: "#e2d1ff", badgeBg: "#ffd770", badgeText: "#2a1606" }],
  ["السكين", { key: "skin", title: short, taglineAr: "عناية ببشرتك مع الحلاقة", taglineEn: "Skin care with your cuts",
    icon: Droplets, background: "linear-gradient(145deg,#0b4740 0%,#0c2c29 55%,#0f1d1d 100%)", edge: "#5fd9c6", accent: "#a6f0e4", badgeBg: "#5fd9c6", badgeText: "#062320" }],
  ["الدقن", { key: "beard", title: short, taglineAr: "للي دقنه هي الأساس", taglineEn: "For when the beard comes first",
    icon: Scissors, background: "linear-gradient(145deg,#4f2412 0%,#2f170c 55%,#1d1319 100%)", edge: "#f0a46b", accent: "#ffc79c", badgeBg: "#f0a46b", badgeText: "#2a1206" }],
  ["الشعر", { key: "hair", title: short, taglineAr: "شعر وسشوار ونضافة", taglineEn: "Cuts, a blow-dry and a clean",
    icon: Wind, background: "linear-gradient(145deg,#13306b 0%,#132046 55%,#121a2e 100%)", edge: "#8fb4ff", accent: "#c4d7ff", badgeBg: "#8fb4ff", badgeText: "#0a1730" }],
];

const PLAIN: PassTheme = { key: "plain", title: (n) => n, taglineAr: "", taglineEn: "", icon: Ticket,
  background: "#1d1319", edge: "transparent", accent: "#ffd770", badgeBg: "#f5c451", badgeText: "#2a1606" };

export function passTheme(nameAr: string | null | undefined): PassTheme {
  const name = String(nameAr ?? "");
  for (const [word, theme] of THEMES) if (name.includes(word)) return theme;
  return PLAIN;
}
