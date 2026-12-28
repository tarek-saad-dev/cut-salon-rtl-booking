import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import CartCheckout, { type PickupBooking } from "@/components/store/CartCheckout";
import { loadStoreProducts, storeEnabled } from "@/lib/store/serverStore";
import { casherMemberRequest, clubCookieNames } from "@/lib/club/serverCasher";
import { bookingCalendarLabel, memberUpcomingResponse, sortMemberBookings } from "@/lib/club/memberUpcoming";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "السلة | CUT STORE", robots: { index: false, follow: false } };

const BRANCH_BY_CODE: Record<string, number> = { GLEEM: 1, CAMP_CAESAR: 3 };

/** A signed-in CUT CLUB member can collect with an upcoming booking. Anyone else picks a branch. */
async function upcomingPickupBookings(): Promise<PickupBooking[]> {
  const token = (await cookies()).get(clubCookieNames.session)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return [];
  try {
    const r = memberUpcomingResponse.safeParse(await casherMemberRequest("/booking/upcoming", { sessionToken: token }));
    if (!r.success) return [];
    return sortMemberBookings(r.data.bookings)
      .filter((b) => b.branch && BRANCH_BY_CODE[b.branch.branchCode] && b.dateSource !== "ambiguous")
      .slice(0, 5)
      .map((b) => ({ code: b.code.toUpperCase(), branchId: BRANCH_BY_CODE[b.branch!.branchCode], label: bookingCalendarLabel(b, "ar") }));
  } catch { return []; }
}

export default async function StoreCartPage() {
  if (!storeEnabled()) notFound();
  const [products, bookings] = await Promise.all([loadStoreProducts(), upcomingPickupBookings()]);
  if (!products) notFound();
  return <CartCheckout products={products} branchIds={[1, 3]} bookings={bookings} storeHref="/store" />;
}
