import { CANONICAL_ORIGIN, SITE_DESCRIPTION } from "@/lib/seo";
import { landingCopy } from "@/lib/i18n/landing";

const url = (path: string) => new URL(path, CANONICAL_ORIGIN).href;
const organizationId = url("/#organization");
const websiteId = url("/#website");
const ref = (id: string) => ({ "@id": id });
const branchIds = [url("/#gleem"), url("/#camp-caesar")];
const copy = landingCopy.footer;

const organization = {
  "@type": "Organization",
  "@id": organizationId,
  name: "CUT Salon",
  url: url("/"),
  logo: url("/logo.jpeg"),
  description: SITE_DESCRIPTION,
  telephone: "+201012126899",
  location: branchIds.map(ref),
};

const website = {
  "@type": "WebSite",
  "@id": websiteId,
  name: "CUT Salon",
  url: url("/"),
  publisher: ref(organizationId),
  inLanguage: ["ar-EG", "en"],
};

function branchEntities() {
  return [
    {
      "@type": "HairSalon",
      "@id": branchIds[0],
      name: "CUT Salon — Gleem",
      alternateName: copy.branchName.ar,
      url: url("/#branches"),
      parentOrganization: ref(organizationId),
      address: {
        "@type": "PostalAddress",
        streetAddress: "يسرى قمحة، فلمنج، قسم أول الرمل",
        addressLocality: "الإسكندرية",
        addressCountry: "EG",
      },
      hasMap: "https://share.google/F4o7oOQVs3EJSgxaw",
    },
    {
      "@type": "HairSalon",
      "@id": branchIds[1],
      name: "CUT Salon — Camp Caesar",
      alternateName: copy.campBranchName.ar,
      url: url("/#branches"),
      parentOrganization: ref(organizationId),
      address: {
        "@type": "PostalAddress",
        addressLocality: "الإسكندرية",
        addressRegion: "الإسكندرية",
        addressCountry: "EG",
      },
      // No unverified street number, hours or coordinates.
      areaServed: { "@type": "Place", name: "كامب شيزار، الإسكندرية" },
      hasMap: "https://maps.app.goo.gl/217r3pLutcKFAW2x7",
    },
  ];
}

const pageCopy = {
  "/": { name: "CUT Salon | صالون حلاقة رجالي في الإسكندرية", description: SITE_DESCRIPTION },
  "/prices": {
    name: "أسعار الحلاقة والعناية في الإسكندرية | CUT Salon",
    description: "تعرّف على أسعار قص الشعر والعناية باللحية وباقات تجهيز العريس في CUT Salon بالإسكندرية، واختر الخدمة المناسبة قبل حجز موعدك.",
  },
  "/book": {
    name: "احجز حلاقك في الإسكندرية | CUT Salon",
    description: "احجز موعدك في CUT Salon بالإسكندرية: اختر الفرع والخدمات والحلاق والوقت المناسب لقص الشعر والعناية باللحية.",
  },
} as const;

export type StructuredPublicPath = keyof typeof pageCopy;

/** Only public, canonical pages; no account, booking-session or customer data. */
export function buildStructuredData(path: StructuredPublicPath) {
  const page = {
    "@type": "WebPage",
    "@id": url(path + "#webpage"),
    url: url(path),
    ...pageCopy[path],
    isPartOf: ref(websiteId),
    about: ref(organizationId),
    inLanguage: "ar-EG",
    ...(path === "/" ? { mainEntity: ref(organizationId) } : {}),
  };
  return {
    "@context": "https://schema.org",
    "@graph": path === "/" ? [organization, website, ...branchEntities(), page] : [page],
  };
}

/** Prevent closing the HTML script element if future content comes from a CMS. */
export function serializeStructuredData(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
