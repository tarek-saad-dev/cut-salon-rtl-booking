"use client";
import { useEffect, useState } from "react";
import { getBookingApiBaseUrl } from "@/lib/booking-api";
import { loadBranchOffers, type BookingEvent } from "@/lib/booking/bookingOffers";

/** Discount events per branch code (upper case), read once per page with the offers. */
export function useBranchEvents(branchCodes: readonly (string | null | undefined)[]): ReadonlyMap<string, readonly BookingEvent[]> {
  const codes = [...new Set(branchCodes.filter((c): c is string => !!c).map((c) => c.toUpperCase()))].sort();
  const key = codes.join(",");
  const [map, setMap] = useState<ReadonlyMap<string, readonly BookingEvent[]>>(new Map());
  useEffect(() => {
    if (!key) return;
    let alive = true;
    const base = getBookingApiBaseUrl();
    Promise.all(key.split(",").map(async (c) => [c, (await loadBranchOffers(base, c)).events] as const)).then((pairs) => {
      if (alive) setMap(new Map(pairs));
    });
    return () => { alive = false; };
  }, [key]);
  return map;
}
