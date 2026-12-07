import {z} from 'zod';

const coins=z.number().finite().min(0).max(Number.MAX_SAFE_INTEGER/100)
  .refine(n=>Number(n.toFixed(2))===n);
const positiveCoins=coins.refine(n=>n>0);
const itemId=z.union([z.literal(15),z.literal(16),z.literal(17),z.literal(18)]);
export const rewardPurchaseRequest=z.object({
  itemId,expectedCoins:positiveCoins,
  idempotencyKey:z.string().regex(/^[A-Za-z0-9_-]{20,64}$/),
}).strict();
export const rewardPurchaseResponse=z.object({
  ok:z.literal(true),replayed:z.boolean(),
  receipt:z.object({
    itemId,inventoryId:z.number().int().positive().safe(),
    coinsCharged:positiveCoins,balanceAfter:coins,
    voucherCode:z.string().regex(/^CUT-[A-F0-9]{40}$/),
  }).strict(),
}).strict();

/** Historical committed purchase summaries, intentionally without voucher secrets. */
export const rewardPurchaseHistoryEntry=z.object({
    itemId,inventoryId:z.number().int().positive().safe(),
    coinsCharged:positiveCoins,balanceAfter:coins,
    createdAtUtc:z.string().datetime(),
}).strict();
export const rewardPurchaseHistoryResponse=z.object({
  ok:z.literal(true),receipts:z.array(rewardPurchaseHistoryEntry).max(20),
}).strict().refine(value=>new Set(value.receipts.map(r=>r.inventoryId)).size===value.receipts.length);

/** A missing committed receipt is NOT proof that the purchase failed. */
export const rewardPurchaseRecoveryResponse=z.discriminatedUnion('status',[
  z.object({ok:z.literal(true),status:z.literal('COMMITTED'),receipt:rewardPurchaseHistoryEntry}).strict(),
  z.object({ok:z.literal(true),status:z.literal('UNCONFIRMED')}).strict(),
]);

const intentKey=z.string().regex(/^[A-Za-z0-9_-]{20,64}$/);
export const rewardIntentAction=z.discriminatedUnion('action',[
  z.object({action:z.literal('prepare'),itemId,expectedCoins:positiveCoins}).strict(),
  z.object({action:z.literal('cancel'),requestKey:intentKey}).strict(),
  z.object({action:z.literal('acknowledge'),requestKey:intentKey}).strict(),
]);
const intentFields={requestKey:intentKey,itemId,expectedCoins:positiveCoins,consentExpiresAtUtc:z.string().datetime()};
export const rewardIntentState=z.discriminatedUnion('status',[
  z.object({status:z.literal('NONE')}).strict(),
  z.object({status:z.literal('CANCELLED')}).strict(),
  z.object({status:z.literal('ACKNOWLEDGED')}).strict(),
  z.object({status:z.literal('PENDING'),...intentFields}).strict(),
  z.object({status:z.literal('COMMITTED'),...intentFields}).strict(),
  z.object({status:z.literal('EXPIRED_UNCONFIRMED'),...intentFields}).strict(),
]);
export const rewardIntentResponse=z.object({ok:z.literal(true),intent:rewardIntentState}).strict();

export const rewardVoucherResponse=z.object({ok:z.literal(true),voucher:z.object({inventoryId:z.number().int().min(1).max(2147483647),voucherCode:z.string().regex(/^CUT-[A-F0-9]{40}$/)}).strict()}).strict();
