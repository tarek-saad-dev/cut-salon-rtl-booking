import {z} from 'zod';
const count=z.number().int().nonnegative().safe();
const summary=z.object({successfulReferrals:count,availableRewards:count,usedRewards:count}).strict();
export const referralResponse=z.object({ok:z.literal(true),referral:z.discriminatedUnion('status',[
  z.object({status:z.literal('LINK_REQUIRED'),code:z.null()}).strict(),
  z.object({status:z.literal('ACTIVE'),code:z.string().regex(/^CUT-[0-9A-F]{24}$/),canActivate:z.literal(false),summary}).strict(),
  z.object({status:z.literal('NOT_ACTIVATED'),code:z.null(),canActivate:z.boolean(),summary}).strict(),
])}).strict();
export type Referral=z.infer<typeof referralResponse>['referral'];
