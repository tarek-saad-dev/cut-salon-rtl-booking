"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { GA4_MEASUREMENT_ID } from "@/config/ga4";
import { isGa4Configured, trackGaPageView } from "@/lib/ga4";

/**
 * Internal pages that must never reach Google Analytics (owner decision: staff-only surfaces).
 * gtag.js is not loaded and no page_view is sent on these routes, including their sub-paths.
 */
const GA4_EXCLUDED_PREFIXES = ["/offers/december"] as const;

export function isGa4ExcludedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return GA4_EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * GA4 via the standard gtag snippet.
 * `send_page_view` stays off in `config` so exactly one page_view is sent per route, including
 * client-side navigations; the snippet below is Google's own, so gtag.js always receives
 * `arguments` objects rather than arrays.
 */
export function GoogleAnalytics() {
  const pathname = usePathname();
  const excluded = isGa4ExcludedPath(pathname);
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (excluded) {
      lastPath.current = null;
      return;
    }
    if (!pathname || lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackGaPageView(pathname);
  }, [pathname, excluded]);

  if (!isGa4Configured() || excluded) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA4_MEASUREMENT_ID}', { send_page_view: false });`}
      </Script>
    </>
  );
}
