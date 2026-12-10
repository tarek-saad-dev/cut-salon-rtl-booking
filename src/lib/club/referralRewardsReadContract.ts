import {z} from 'zod';
const count=z.number().int().safe().nonnegative();
const coin=z.number().finite().nonnegative().max(99999999.99).refine(n=>Math.round(n*100)/100===n);
const voucher=z.object({voucherId:count.positive(),discountBps:count.min(1).max(9999),
 source:z.enum(['LEGACY','PROGRAM']),redemptionEnabled:z.literal(false)}).strict();
const rewards=z.object({coins:coin.nullable(),promoCreditMinor:count,creditEarnedMinor:count,
 creditSpentMinor:count,vouchers:z.array(voucher).max(100),financiallyEnabled:z.literal(false)}).strict().superRefine((r,ctx)=>{
 if(r.creditSpentMinor>r.creditEarnedMinor||r.promoCreditMinor!==r.creditEarnedMinor-r.creditSpentMinor)
  ctx.addIssue({code:z.ZodIssueCode.custom,path:['promoCreditMinor'],message:'Inconsistent credit'});
 const seen=new Set<number>();
 for(const v of r.vouchers){
  if(seen.has(v.voucherId)||(v.source==='LEGACY'&&v.discountBps!==2000))
   ctx.addIssue({code:z.ZodIssueCode.custom,path:['vouchers'],message:'Invalid voucher'});
  seen.add(v.voucherId);
 }
});
export const referralRewardsResponse=z.discriminatedUnion('status',[
 z.object({ok:z.literal(true),status:z.literal('LINK_REQUIRED'),rewards:z.null()}).strict(),
 z.object({ok:z.literal(true),status:z.literal('ACTIVE'),rewards}).strict(),
]);
export type ReferralRewardsResponse=z.infer<typeof referralRewardsResponse>;
