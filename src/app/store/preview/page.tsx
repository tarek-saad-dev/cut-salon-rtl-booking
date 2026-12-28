import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoreHome from "@/components/store/StoreHome";
import ProductPage from "@/components/store/ProductPage";
import CartCheckout from "@/components/store/CartCheckout";
import OrderStatus from "@/components/store/OrderStatus";
import { DEMO_BOOKINGS, DEMO_ORDER, DEMO_STORE } from "@/components/store/demoProducts";

/**
 * Owner's preview of CUT STORE with sample products. 404 unless CUT_STORE_PREVIEW is "true".
 * Reads nothing from the cashier and sends nothing anywhere: checkout only pretends.
 */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "معاينة CUT STORE", robots: { index: false, follow: false } };

export default async function StorePreviewPage({ searchParams }: { searchParams: Promise<{ p?: string; view?: string }> }) {
  if (process.env.CUT_STORE_PREVIEW !== "true") notFound();
  const { p, view } = await searchParams;
  const product = p ? DEMO_STORE.find((x) => x.slug === p) : null;
  const cart = "/store/preview?view=cart";
  const body = view === "cart" ? <CartCheckout products={DEMO_STORE} branchIds={[1, 3]} bookings={DEMO_BOOKINGS} storeHref="/store/preview" demo />
    : view === "order" ? <OrderStatus order={DEMO_ORDER} token="preview" storeHref="/store/preview" demo />
    : product ? <ProductPage product={product} backHref="/store/preview" cartHref={cart} cartEnabled />
    : <StoreHome products={DEMO_STORE} branchIds={[1, 3]} hrefPattern="/store/preview?p={slug}" cartHref={cart} />;
  return <div>
    <p role="note" className="bg-cut-gold px-4 py-2 text-center text-xs font-black text-cut-black" dir="rtl">معاينة بمنتجات تجريبية. الأسعار والمخزون مش حقيقيين، والطلب مش بيتسجل.</p>
    {body}
  </div>;
}
