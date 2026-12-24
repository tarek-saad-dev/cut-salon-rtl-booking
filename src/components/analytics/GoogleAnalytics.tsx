"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { GA4_MEASUREMENT_ID } from "@/config/ga4";
import { isGa4Configured, trackGaPageView } from "@/lib/ga4";

/**
 * GA4 via the standard gtag snippet.
 * `send_page_view` stays off in `config` so exactly one page_view is sent per route, including
 * client-side navigations; the snippet below is Google's own, so gtag.js always receives
 * `arguments` objects rather than arrays.
 */
export function GoogleAnalytics() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackGaPageView(pathname);
  }, [pathname]);

  if (!isGa4Configured()) return null;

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
