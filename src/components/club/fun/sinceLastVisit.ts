/**
 * «جالك إيه من آخر زيارة» (owner approval 2026-12-27): what a member earned at the salon since they
 * last opened CUT CLUB on this device. Pure helpers; the snapshot lives in this device's storage only.
 */
import type { VerifiedClubMember } from "../CutClubExperience";

export type VisitSnapshot = Readonly<{ v: 1; coins: number | null; gems: number | null; tierRank: number; seen: readonly string[] }>;
export type SinceLastVisit = Readonly<{ coins: number; gems: number; tier: string | null }>;

const KEY_PREFIX = "cutclub.lastVisit.";
const MAX_SEEN = 60;

/** Bronze/Guest 1, Silver 2, Gold 3, Black VIP 4; anything unknown 0 (never counts as a step up). */
export function tierRank(tier: string | null | undefined): number {
  const t = (tier ?? "").toLowerCase();
  if (/vip|black|بلاك/.test(t)) return 4;
  if (/gold|ذهب|دهب/.test(t)) return 3;
  if (/silver|فض/.test(t)) return 2;
  if (/bronze|guest|برونز|ضيف/.test(t)) return 1;
  return 0;
}

export function snapshotOf(member: VerifiedClubMember): VisitSnapshot {
  const seen = (member.movements ?? []).filter(m => m.coinsDelta > 0).map(m => m.id).slice(0, MAX_SEEN);
  return { v: 1, coins: member.coins, gems: member.gems ? member.gems.balance : null, tierRank: tierRank(member.tier), seen };
}

/** What is new since the snapshot; null when nothing is worth a moment (or there is no snapshot yet). */
export function diffSince(prev: VisitSnapshot | null, member: VerifiedClubMember): SinceLastVisit | null {
  if (!prev) return null;
  const seen = new Set(prev.seen);
  const earned = (member.movements ?? []).filter(m => m.coinsDelta > 0 && !seen.has(m.id)).reduce((s, m) => s + m.coinsDelta, 0);
  // Without new movements to read, fall back to how much the balance grew.
  const grew = member.coins !== null && prev.coins !== null ? Math.max(0, member.coins - prev.coins) : 0;
  const coins = earned > 0 ? earned : grew;
  const gems = member.gems && prev.gems !== null ? Math.max(0, member.gems.balance - prev.gems) : 0;
  const rank = tierRank(member.tier);
  const tier = prev.tierRank > 0 && rank > prev.tierRank ? member.tier : null;
  if (coins <= 0 && gems <= 0 && !tier) return null;
  return { coins, gems, tier };
}

export function readSnapshot(memberCode: string): VisitSnapshot | null {
  try {
    const raw = window.localStorage.getItem(KEY_PREFIX + memberCode);
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<VisitSnapshot>;
    if (s.v !== 1 || !Array.isArray(s.seen)) return null;
    return { v: 1, coins: typeof s.coins === "number" ? s.coins : null, gems: typeof s.gems === "number" ? s.gems : null, tierRank: typeof s.tierRank === "number" ? s.tierRank : 0, seen: s.seen.filter(x => typeof x === "string") };
  } catch { return null; }
}
export function writeSnapshot(memberCode: string, s: VisitSnapshot): void {
  try { window.localStorage.setItem(KEY_PREFIX + memberCode, JSON.stringify(s)); } catch { /* private mode: no memory, no harm */ }
}
