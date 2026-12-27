import type { Metadata, Viewport } from "next";
import { CANONICAL_ORIGIN, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/seo";
import type { CSSProperties } from "react";
import { headers } from "next/headers";
import { LOCALE_HEADER } from "@/lib/localeHeader";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/providers";
import SiteChrome from "@/components/SiteChrome";
import { readAccountEntry } from "@/lib/club/singleAccount";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import BrandFonts from "@/components/BrandFonts";
import {
  CAMPAIGN_ANNOUNCEMENT_BAR_HEIGHT_PX,
  getActiveCampaign,
} from "@/config/campaigns";

/** Local Arabic display face — used only for hero / section display headings. */
const laxr = localFont({
  src: [
    {
      path: "../assets/fonts/LAXR.otf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-laxr-loaded",
  display: "swap",
  preload: false,
  fallback: ["Alexandria", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(CANONICAL_ORIGIN),

  verification: {
    google: "MoqTG9_tgAzxgKmNzufvam21dirQEKEykw0HY3HiaRo",
  },

  manifest: "/manifest.json",

  title: { default: SITE_TITLE, template: "%s | CUT Salon" },
  description: SITE_DESCRIPTION,

  icons: {
    icon: [
      { url: "/favicon1.ico", sizes: "48x48" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-96x96.png", type: "image/png", sizes: "96x96" },
      { url: "/android-icon-192x192.png", type: "image/png", sizes: "192x192" },
    ],
    shortcut: "/favicon1.ico",
    apple: "/apple-icon-180x180.png",
  },

  keywords: [
    "barber salon",
    "Alexandria",
    "Cut Salon",
    "haircut",
    "grooming",
    "Cut Club",
  ],

  authors: [{ name: "Cut Salon" }],


};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const campaignActive = Boolean(getActiveCampaign());
  const campaignBarHeight = campaignActive
    ? `${CAMPAIGN_ANNOUNCEMENT_BAR_HEIGHT_PX}px`
    : "0px";
  // Set by src/proxy.ts for /en and /en/* only; every other route stays Arabic RTL.
  const english = (await headers()).get(LOCALE_HEADER) === "en";
  const accountEntry = await readAccountEntry();
  // Sounds (src/lib/sound/cutSounds.ts): on unless switched off. CUT CLUB and the booking bell are
  // switched apart; no other part of the site makes a sound.
  const cutSounds = [
    process.env.CUT_CLUB_SOUNDS_ENABLED !== "false" ? "club" : "",
    process.env.BOOKING_CONFIRM_SOUND_ENABLED !== "false" ? "booking" : "",
  ].filter(Boolean).join(" ");

  return (
    <html
      lang={english ? "en" : "ar"}
      dir={english ? "ltr" : "rtl"}
      suppressHydrationWarning
      data-cut-sounds={cutSounds}
      style={
        {
          ["--cut-campaign-bar-height"]: campaignBarHeight,
        } as CSSProperties
      }
    >
      <head>
        {/* Barber and service photos come from Cloudinary: open the connection early. */}
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="" />
      </head>
      <body className={`${laxr.variable} antialiased`}>
        <BrandFonts />
        <GoogleAnalytics />
        <Providers accountEntry={accountEntry}>
          <SiteChrome />
          {children}
        </Providers>
      </body>
    </html>
  );
}
