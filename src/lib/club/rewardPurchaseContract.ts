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
export const rewardPurchaseHistoryResponse=z.object({
  ok:z.literal(true),
  receipts:z.array(z.object({
    itemId,inventoryId:z.number().int().positive().safe(),
    coinsCharged:positiveCoins,balanceAfter:coins,
    createdAtUtc:z.string().datetime(),
  }).strict()).max(20),
}).strict().refine(value=>new Set(value.receipts.map(r=>r.inventoryId)).size===value.receipts.length);
