import type { Metadata } from "next";
import { languageAlternates, localeForPath } from "@/lib/localizedRoutes";
import { SALON_IMAGE_PATH } from "@/lib/branches";

export const CANONICAL_ORIGIN = "https://cutsaloon.com";
export const SITE_TITLE = "CUT Salon | صالون حلاقة رجالي في الإسكندرية";
export const SITE_DESCRIPTION =
  "اكتشف خدمات قص الشعر والعناية باللحية في CUT Salon بالإسكندرية. تعرّف على الأسعار واختر الفرع والحلاق واحجز موعدك أونلاين.";

/** Explicit per-page social metadata avoids inherited homepage URLs and copy. */
export function publicPageMetadata(path: string, title: string, description: string): Metadata {
  const languages = languageAlternates(path);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path, ...(languages ? { languages } : {}) },
    openGraph: {
      title, description, url: path, siteName: "CUT Salon",
      locale: localeForPath(path) === "en" ? "en" : "ar_EG", type: "website",
      images: [{ url: SALON_IMAGE_PATH, width: 1200, height: 630, alt: "CUT Salon — صالون حلاقة رجالي في الإسكندرية" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [SALON_IMAGE_PATH] },
  };
}
