import { z } from "zod";

/** Checkout body the browser sends to the website server. Prices are never part of it. */
export const checkoutRequest = z.object({
  idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{16,80}$/),
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z.string().trim().min(8).max(20),
  fulfillmentType: z.enum(["PICKUP_BRANCH", "PICKUP_WITH_BOOKING"]),
  branchId: z.number().int().positive(),
  bookingCode: z.string().regex(/^BK-[A-HJ-NP-Z2-9]{4,12}$/i).nullable(),
  paymentMethod: z.literal("PAY_AT_BRANCH"),
  note: z.string().max(500).nullable(),
  lines: z.array(z.object({ variantId: z.number().int().positive(), qty: z.number().int().min(1).max(50) }).strict()).min(1).max(20),
}).strict();
export type CheckoutRequest = z.infer<typeof checkoutRequest>;

export const createdOrderResponse = z.object({
  ok: z.literal(true),
  order: z.object({
    orderId: z.number().int().positive(), orderNumber: z.string().max(30), token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    status: z.string().max(30), grandTotal: z.number().nonnegative(), branchId: z.number().int().positive().nullable(), replay: z.boolean(),
  }).strict(),
}).strict();

export const orderViewResponse = z.object({
  ok: z.literal(true),
  order: z.object({
    orderNumber: z.string().max(30), status: z.string().max(30), fulfillmentType: z.string().max(30),
    branchId: z.number().int().positive().nullable(), paymentMethod: z.string().max(30), paymentStatus: z.string().max(30),
    subtotal: z.number().nonnegative(), discountTotal: z.number().nonnegative(), shippingFee: z.number().nonnegative(),
    grandTotal: z.number().nonnegative(), createdAt: z.string().max(40),
    lines: z.array(z.object({ nameAr: z.string().max(250), qty: z.number().int().positive(), unitPrice: z.number().nonnegative(), lineTotal: z.number().nonnegative() }).strict()).max(20),
    history: z.array(z.object({ status: z.string().max(30), at: z.string().max(40) }).strict()).max(50),
  }).strict(),
}).strict();
export type OrderView = z.infer<typeof orderViewResponse>["order"];

/** Customer-facing order status words, in the order a pickup moves. */
export const ORDER_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  PENDING_PAYMENT: { ar: "مستني الدفع", en: "Awaiting payment" },
  PLACED: { ar: "طلبك وصلنا", en: "Order received" },
  CONFIRMED: { ar: "اتأكد", en: "Confirmed" },
  PREPARING: { ar: "بنجهزه", en: "Preparing" },
  READY_FOR_PICKUP: { ar: "جاهز تستلمه", en: "Ready for pickup" },
  PICKED_UP: { ar: "استلمته", en: "Picked up" },
  SHIPPED: { ar: "اتشحن", en: "Shipped" },
  OUT_FOR_DELIVERY: { ar: "خرج للتوصيل", en: "Out for delivery" },
  DELIVERED: { ar: "اتسلم", en: "Delivered" },
  DELIVERY_FAILED: { ar: "التوصيل متمش", en: "Delivery failed" },
  CANCELLED: { ar: "اتلغى", en: "Cancelled" },
  RETURNED: { ar: "اترجع", en: "Returned" },
};
export const PICKUP_STEPS = ["PLACED", "CONFIRMED", "PREPARING", "READY_FOR_PICKUP", "PICKED_UP"] as const;

/** Upstream refusals the customer can act on, in plain words. */
export const CHECKOUT_ERRORS: Record<string, string> = {
  OUT_OF_STOCK: "في منتج خلص أو الكمية مش متاحة في الفرع ده. غيّر الفرع أو قلّل الكمية.",
  PRODUCT_UNAVAILABLE: "في منتج في السلة مبقاش متاح. شيله وكمّل.",
  QTY_LIMIT: "الكمية أكتر من المسموح للمنتج ده في الطلب.",
  PHONE_INVALID: "رقم الموبايل مش صحيح. اكتبه كده: 01xxxxxxxxx",
  NAME_REQUIRED: "اكتب اسمك.",
  BOOKING_NOT_USABLE: "الحجز ده مينفعش نستلم معاه. اختار استلام من الفرع.",
  BOOKING_REQUIRED: "اختار الحجز اللي هتستلم معاه.",
  STORE_DISABLED: "المتجر مقفول دلوقتي.",
  RATE_LIMITED: "محاولات كتير ورا بعض. استنى دقيقة وجرّب تاني.",
};
