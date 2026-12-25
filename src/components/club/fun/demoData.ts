import type { VerifiedClubMember } from "../CutClubExperience";
import type { ClubDemo } from "./ClubFunContext";

/**
 * Made-up sample data for the owner's preview page (/club/preview) only.
 * No real customer, balance or code. Prices mirror the published catalog so the preview looks real.
 */
export const DEMO_MEMBER: VerifiedClubMember = {
  displayName: "كريم تجربة",
  memberCode: "CC-DEMO-01",
  tier: "Silver",
  coins: 185,
  promoCreditMinor: null,
  ownedVouchers: [
    { id: "v1", title: "خصم 20% على الحلاقة", status: "active", expiryLabel: "صالحة 30 يوم" },
    { id: "v2", title: "فوطة ساخنة مجانًا", status: "used", expiryLabel: null },
  ],
  movements: [
    { id: "m1", title: "زيارة في جليم", occurredAtLabel: "22 ديسمبر", coinsDelta: 25 },
    { id: "m2", title: "صاحبك جه بكودك", occurredAtLabel: "20 ديسمبر", coinsDelta: 25 },
    { id: "m3", title: "اشتريت خصم 20% على الحلاقة", occurredAtLabel: "18 ديسمبر", coinsDelta: -40 },
  ],
  upcomingBooking: { service: "قص شعر وذقن", date: "السبت 27 ديسمبر · 7 م", branch: "جليم" },
  completedVisits: 7,
  gems: {
    balance: 4, available: 3, tierCode: "SILVER", tierName: "Silver",
    nextTier: { code: "GOLD", name: "Gold", gemsNeeded: 6 },
    history: [{ id: "g1", title: "صاحب جه بكودك ودفع أول فاتورة", occurredAt: "2026-12-20T10:00:00.000Z", gemsDelta: 1 }],
  },
};

const reward = (id: number, nameAr: string, nameEn: string, priceCoins: number, priceGems: number,
  kind: "FREE_SERVICE" | "DISCOUNT_PERCENT", discountPercent: number | null) => ({
  id, nameAr, nameEn, description: "", priceCoins, priceGems, serviceId: 9, stockState: "available" as const,
  expiresAfterDays: 30, canAfford: priceCoins <= 185, canAffordGems: priceGems <= 3, serviceMappingReady: true,
  purchaseAvailable: priceCoins <= 185 && priceGems <= 3, kind, discountPercent,
});

export const DEMO: ClubDemo = {
  catalog: {
    ok: true, balance: 185, gemBalance: 3, purchaseEnabled: true,
    items: [
      reward(25, "خصم 20% على الحلاقة", "20% OFF HAIRCUT", 40, 0, "DISCOUNT_PERCENT", 20),
      reward(26, "خصم 20% على شعر وذقن", "20% OFF HAIR & BEARD", 55, 0, "DISCOUNT_PERCENT", 20),
      reward(28, "خصم 50% على الحلاقة", "50% OFF HAIRCUT", 95, 0, "DISCOUNT_PERCENT", 50),
      reward(30, "شعر وذقن مجانًا", "FREE HAIR & BEARD", 150, 1, "FREE_SERVICE", null),
      reward(33, "بروتين مجانًا", "FREE PROTEIN", 400, 5, "FREE_SERVICE", null),
    ],
    boxes: [{
      id: 24, nameAr: "صندوق المفاجأة", nameEn: "MYSTERY BOX", description: "افتحه بالكوينز، وكل مرة بتكسب حاجة.",
      priceCoins: 60, stockState: "available", expiresAfterDays: 30, canAfford: true, purchaseAvailable: true,
      prizes: [
        { nameAr: "خصم 20% على الحلاقة", kind: "DISCOUNT_PERCENT", discountPercent: 20, chancePercent: 60 },
        { nameAr: "خصم 20% على شعر وذقن", kind: "DISCOUNT_PERCENT", discountPercent: 20, chancePercent: 20 },
        { nameAr: "خصم 50% على الحلاقة", kind: "DISCOUNT_PERCENT", discountPercent: 50, chancePercent: 15 },
        { nameAr: "خصم 50% على شعر وذقن", kind: "DISCOUNT_PERCENT", discountPercent: 50, chancePercent: 4 },
        { nameAr: "بروتين شعر قصير مجانًا", kind: "FREE_SERVICE", discountPercent: null, chancePercent: 1 },
      ],
    }],
  },
  referralCode: "KARIM-DEMO",
  successfulReferrals: 3,
  tree: {
    status: "ACTIVE", me: { name: "كريم" }, size: 4, direct: 3, level2: 1,
    nodes: [
      { id: "n1", parent: "me", depth: 1, name: "عمر", joinedMonth: "2026-11", returned: true },
      { id: "n2", parent: "me", depth: 1, name: "يوسف", joinedMonth: "2026-12", returned: false },
      { id: "n3", parent: "me", depth: 1, name: "مازن", joinedMonth: "2026-12", returned: true },
      { id: "n4", parent: "n1", depth: 2, name: "علي", joinedMonth: "2026-12", returned: false },
    ],
    milestones: {
      depth: 2,
      steps: [
        { size: 5, coins: 25, gems: 0, titleAr: null, reached: false },
        { size: 10, coins: 0, gems: 1, titleAr: "صانع شبكة", reached: false },
        { size: 25, coins: 0, gems: 3, titleAr: "سفير CUT", reached: false },
        { size: 50, coins: 100, gems: 5, titleAr: "أسطورة CUT", reached: false },
      ],
      next: { size: 5, needed: 1, coins: 25, gems: 0, titleAr: null }, title: null,
    },
    earned: { coins: 85, gems: 3 },
    rules: { secondVisitFriendCoins: 15, secondVisitReferrerCoins: 15, level2Coins: 5 },
    history: [],
  },
};

/** The preview's stand-in for the cashier's draw, weighted by the published chances. Preview only. */
export function demoDraw(prizes: readonly { chancePercent: number }[], roll = Math.random()): number {
  const total = prizes.reduce((n, p) => n + p.chancePercent, 0);
  let x = roll * total;
  for (let i = 0; i < prizes.length; i++) { x -= prizes[i].chancePercent; if (x < 0) return i; }
  return prizes.length - 1;
}
