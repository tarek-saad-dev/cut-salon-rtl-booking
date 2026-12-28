import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OrderStatus from "@/components/store/OrderStatus";
import { orderViewResponse } from "@/lib/store/orderContract";
import { casherStoreRequest, storeEnabled, StoreUpstreamError } from "@/lib/store/serverStore";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "طلبك | CUT STORE", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function StoreOrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!storeEnabled() || !/^[A-Za-z0-9_-]{43}$/.test(token)) notFound();
  try {
    const parsed = orderViewResponse.safeParse(await casherStoreRequest(`/orders/${token}`));
    if (!parsed.success) notFound();
    return <OrderStatus order={parsed.data.order} token={token} storeHref="/store" />;
  } catch (e) {
    if (e instanceof StoreUpstreamError && e.status === 404) notFound();
    throw e;
  }
}
