import { CANONICAL_ORIGIN, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/seo";
import { publicBranches, publicContact, type PublicBranch, type PublicBranchPath } from "@/lib/publicBranches";
import type { PublicCatalogGroup } from "@/lib/publicBranchCatalog";

const url = (path: string) => new URL(path, CANONICAL_ORIGIN).href;
const organizationId = url("/#organization");
const websiteId = url("/#website");
const ref = (id: string) => ({ "@id": id });

const organization = {
  "@type": "Organization",
  "@id": organizationId,
  name: "CUT Salon",
  url: url("/"),
  logo: url("/logo.jpeg"),
  description: SITE_DESCRIPTION,
  telephone: publicContact.telephone,
  location: publicBranches.map(branch => ref(url(branch.entityId))),
};

const website = {
  "@type": "WebSite",
  "@id": websiteId,
  name: "CUT Salon",
  url: url("/"),
  publisher: ref(organizationId),
  inLanguage: ["ar-EG", "en"],
};

function offerCatalog(branch: PublicBranch, groups: PublicCatalogGroup[]) {
  return {
    "@type": "OfferCatalog",
    name: "الخدمات والأسعار — " + branch.label,
    itemListElement: groups.map(group => ({
      "@type": "OfferCatalog",
      name: group.name,
      itemListElement: group.services.map(service => ({
        "@type": "Offer",
        "@id": url(branch.path + "#offer-" + service.id),
        price: service.price,
        priceCurrency: "EGP",
        seller: ref(url(branch.entityId)),
        url: url(branch.path + "#service-" + service.id),
        itemOffered: {
          "@type": "Service",
          "@id": url(branch.path + "#service-" + service.id),
          name: service.name,
          ...(service.alternateName ? { alternateName: service.alternateName } : {}),
          provider: ref(url(branch.entityId)),
          url: url(branch.path + "#service-" + service.id),
        },
      })),
    })),
  };
}

function branchEntity(branch: PublicBranch, catalog?: PublicCatalogGroup[] | null) {
  return {
    "@type": "HairSalon",
    "@id": url(branch.entityId),
    name: branch.name,
    alternateName: branch.arabicName,
    url: url(branch.path),
    parentOrganization: ref(organizationId),
    address: {
      "@type": "PostalAddress",
      ...(branch.streetAddress ? { streetAddress: branch.streetAddress } : {}),
      addressLocality: "الإسكندرية",
      addressRegion: "الإسكندرية",
      addressCountry: "EG",
    },
    areaServed: { "@type": "Place", name: branch.area },
    hasMap: branch.mapUrl,
    ...(catalog?.length ? { hasOfferCatalog: offerCatalog(branch, catalog) } : {}),
  };
}

const pageCopy = {
  "/": { name: SITE_TITLE, description: SITE_DESCRIPTION },
  "/prices": {
    name: "أسعار الحلاقة والعناية في الإسكندرية | CUT Salon",
    description: "تعرّف على أسعار قص الشعر والعناية باللحية وباقات تجهيز العريس في CUT Salon بالإسكندرية، واختر الخدمة المناسبة قبل حجز موعدك.",
  },
  "/book": {
    name: "احجز حلاقك في الإسكندرية | CUT Salon",
    description: "احجز موعدك في CUT Salon بالإسكندرية: اختر الفرع والخدمات والحلاق والوقت المناسب لقص الشعر والعناية باللحية.",
  },
} as const;

export type StructuredPublicPath = keyof typeof pageCopy | PublicBranchPath;

/** Only public, canonical pages; no account, booking-session or customer data. */
export function buildStructuredData(path: StructuredPublicPath, catalog?: PublicCatalogGroup[] | null) {
  const branch = publicBranches.find(item => item.path === path);
  const copy = branch ? { name: branch.title, description: branch.description } : pageCopy[path as keyof typeof pageCopy];
  const entityId = branch ? url(branch.entityId) : organizationId;
  const page = {
    "@type": "WebPage",
    "@id": url(path + "#webpage"),
    url: url(path),
    ...copy,
    isPartOf: ref(websiteId),
    about: ref(entityId),
    inLanguage: "ar-EG",
    ...(branch || path === "/" ? { mainEntity: ref(entityId) } : {}),
  };
  return {
    "@context": "https://schema.org",
    "@graph": branch
      ? [organization, website, branchEntity(branch, catalog), page]
      : path === "/" ? [organization, website, ...publicBranches.map(b => branchEntity(b)), page] : [page],
  };
}

/** Prevent closing the HTML script element if future content comes from a CMS. */
export function serializeStructuredData(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
