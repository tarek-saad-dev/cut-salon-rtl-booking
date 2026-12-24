import { z } from 'zod';

/** Casher's answer for the signed-in member's referral tree. Strict: anything unexpected is refused. */
const count=z.number().int().nonnegative().safe();
const name=z.string().min(1).max(24);
const title=z.string().min(1).max(40);
const node=z.object({
  id:z.string().regex(/^n\d{1,4}$/),parent:z.string().regex(/^(me|n\d{1,4})$/),depth:z.union([z.literal(1),z.literal(2)]),
  name,joinedMonth:z.string().regex(/^\d{4}-\d{2}$/).nullable(),returned:z.boolean(),
}).strict();
const step=z.object({size:count,coins:count,gems:count,titleAr:title.nullable(),reached:z.boolean()}).strict();
const next=z.object({size:count,needed:count,coins:count,gems:count,titleAr:title.nullable()}).strict();
const history=z.object({id:z.string().regex(/^h\d{1,3}$/),title:z.string().min(1).max(60),coins:count,gems:count,
  titleAr:title.nullable(),at:z.string().max(40).nullable()}).strict();
export const clubReferralTreeResponse=z.object({
  ok:z.literal(true),
  tree:z.union([
    z.object({status:z.literal('LINK_REQUIRED')}).strict(),
    z.object({
      status:z.literal('ACTIVE'),me:z.object({name}).strict(),size:count,direct:count,level2:count,
      nodes:z.array(node).max(300),
      milestones:z.object({depth:z.union([z.literal(1),z.literal(2)]),steps:z.array(step).max(8),next:next.nullable(),title:title.nullable()}).strict(),
      earned:z.object({coins:count,gems:count}).strict(),
      rules:z.object({secondVisitFriendCoins:count,secondVisitReferrerCoins:count,level2Coins:count}).strict(),
      history:z.array(history).max(20),
    }).strict(),
  ]),
}).strict();
export type ClubReferralTree=z.infer<typeof clubReferralTreeResponse>['tree'];
