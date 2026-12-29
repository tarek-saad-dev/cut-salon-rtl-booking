import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoreHome from "@/components/store/StoreHome";
import { loadBarberPicks, loadStoreProducts, storeEnabled } from "@/lib/store/serverStore";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "CUT STORE | منتجات الشعر والدقن من CUT Salon",
  description: "منتجات التصفيف والعناية بالشعر والدقن اللي بيستخدمها حلاقين CUT Salon، واستلمها من فرع جليم أو كامب شيزار.",
  alternates: { canonical: "/store" },
};

/** 404 until CUT_STORE_ENABLED is on. */
export default async function StorePage() {
  if (!storeEnabled()) notFound();
  const [products, picks] = await Promise.all([loadStoreProducts(), loadBarberPicks()]);
  if (!products) notFound();
  return <StoreHome products={products} picks={picks} branchIds={[1, 3]} hrefPattern="/store/{slug}" cartHref="/store/cart" cartEnabled />;
}
