"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { loadGa4, trackGaPageView } from "@/lib/ga4";

/**
 * Loads GA4 for every page (Arabic and English share the root layout) and sends exactly one
 * page_view per pathname, including client-side navigations.
 */
export function GoogleAnalytics() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    loadGa4();
  }, []);

  useEffect(() => {
    if (!pathname || lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackGaPageView(pathname);
  }, [pathname]);

  return null;
}
