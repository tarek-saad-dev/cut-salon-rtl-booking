import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoreHome from "@/components/store/StoreHome";
import ProductPage from "@/components/store/ProductPage";
import { DEMO_STORE } from "@/components/store/demoProducts";

/**
 * Owner's preview of CUT STORE with sample products. 404 unless CUT_STORE_PREVIEW is "true".
 * Reads nothing from the cashier and sends nothing anywhere.
 */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "معاينة CUT STORE", robots: { index: false, follow: false } };

export default async function StorePreviewPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  if (process.env.CUT_STORE_PREVIEW !== "true") notFound();
  const { p } = await searchParams;
  const product = p ? DEMO_STORE.find((x) => x.slug === p) : null;
  return <div>
    <p role="note" className="bg-cut-gold px-4 py-2 text-center text-xs font-black text-cut-black" dir="rtl">معاينة بمنتجات تجريبية. الأسعار والمخزون مش حقيقيين.</p>
    {product ? <ProductPage product={product} backHref="/store/preview" cartEnabled /> :
      <StoreHome products={DEMO_STORE} branchIds={[1, 3]} hrefPattern="/store/preview?p={slug}" />}
  </div>;
}
