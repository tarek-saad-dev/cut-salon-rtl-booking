import { z } from 'zod';

/** CUT CLUB gems as casher sends them inside the wallet (only while gems are switched on). */
const gemTierCode=z.enum(['GUEST','SILVER','GOLD']);
export const clubGems=z.object({
  balance:z.number().int().nonnegative().safe(),
  tierCode:gemTierCode,
  tierName:z.string().min(1).max(60),
  nextTier:z.object({code:z.enum(['SILVER','GOLD']),name:z.string().min(1).max(60),gemsNeeded:z.number().int().positive().safe()}).strict().nullable(),
  history:z.array(z.object({
    id:z.string().max(60),title:z.string().max(200),occurredAt:z.string().max(40),gemsDelta:z.number().int(),
  }).strict()).max(20),
  // Rewards v2: gems the member can still spend on rewards. balance stays gems earned, which tiers count.
  available:z.number().int().nonnegative().safe().optional(),
}).strict().refine(g=>g.available===undefined||g.available<=g.balance,{message:'available above earned'});
export type CasherGems=z.infer<typeof clubGems>;
