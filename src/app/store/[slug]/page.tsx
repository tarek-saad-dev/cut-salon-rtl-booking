import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductPage from "@/components/store/ProductPage";
import { loadStoreProduct, storeEnabled } from "@/lib/store/serverStore";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!storeEnabled() || !/^[a-z0-9-]{2,120}$/.test(slug)) return { title: "CUT STORE" };
  const p = await loadStoreProduct(slug).catch(() => null);
  if (!p) return { title: "CUT STORE" };
  return { title: `${p.titleAr} | CUT STORE`, description: p.subtitleAr ?? undefined, alternates: { canonical: `/store/${slug}` },
    openGraph: p.imageUrl ? { images: [p.imageUrl] } : undefined };
}

export default async function StoreProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!storeEnabled() || !/^[a-z0-9-]{2,120}$/.test(slug)) notFound();
  const product = await loadStoreProduct(slug);
  if (!product) notFound();
  const v = product.variants.find((x) => x.isDefault) ?? product.variants[0];
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: product.titleAr, brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    image: product.imageUrl ?? undefined, description: product.subtitleAr ?? undefined, sku: String(v.proId),
    offers: product.variants.map((x) => ({ "@type": "Offer", priceCurrency: "EGP", price: x.price, availability: x.availableTotal > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `https://cutsaloon.com/store/${slug}` })),
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    <ProductPage product={product} backHref="/store" cartHref="/store/cart" cartEnabled />
  </>;
}
