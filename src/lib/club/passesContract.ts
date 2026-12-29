import { z } from "zod";

/** CUT PASS in CUT CLUB, as the cashier answers it (casher GET /api/public/cut-club/passes). */
const item = z.object({ name: z.string().max(120), qty: z.number().int().positive(), isBonus: z.boolean(), listPrice: z.number().nonnegative() }).strict();
export const passOffer = z.object({
  passProductId: z.number().int().positive(),
  nameAr: z.string().min(1).max(80),
  nameEn: z.string().max(80).nullable(),
  price: z.number().positive(),
  value: z.number().nonnegative(),
  saving: z.number().nonnegative(),
  validityDays: z.number().int().positive(),
  branchName: z.string().max(120).nullable(),
  items: z.array(item).max(10),
  requestId: z.number().int().positive().nullable(),
}).strict();
export const ownedPass = z.object({
  nameAr: z.string().min(1).max(80),
  status: z.enum(["ACTIVE", "USED_UP", "EXPIRED"]),
  expiresAt: z.string().datetime(),
  boughtAt: z.string().datetime(),
  visitsLeft: z.number().int().nonnegative(),
  visitsTotal: z.number().int().nonnegative(),
  lines: z.array(z.object({ name: z.string().max(120), isBonus: z.boolean(), left: z.number().int().nonnegative(), total: z.number().int().nonnegative() }).strict()).max(20),
}).strict();
export const passesResponse = z.object({
  ok: z.literal(true),
  enabled: z.boolean(),
  canRequest: z.boolean(),
  offers: z.array(passOffer).max(30),
  mine: z.array(ownedPass).max(30),
}).strict();
export const passRequestResponse = z.object({ ok: z.literal(true), requestId: z.number().int().positive(), created: z.boolean() }).strict();
export const passCancelResponse = z.object({ ok: z.literal(true), cancelled: z.boolean() }).strict();

export type PassOffer = z.infer<typeof passOffer>;
export type OwnedPass = z.infer<typeof ownedPass>;
export type PassesView = z.infer<typeof passesResponse>;

/** Website switch for CUT PASS inside CUT CLUB. Off unless "true"; a change needs a new release. */
export function cutPassClubEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.CUT_PASS_CLUB_ENABLED === "true";
}
