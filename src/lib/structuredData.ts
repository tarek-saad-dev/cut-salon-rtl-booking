import { CANONICAL_ORIGIN, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/seo";
import { branches, publicContact, socialProfiles, SALON_IMAGE_PATH } from "@/lib/branches";
import { proteinPage, groomPage } from "@/lib/serviceContent";
import { englishCopy, localizedPair, localeForPath, type ArabicLandingPath, type EnglishLandingPath } from "@/lib/localizedRoutes";

const url = (path: string) => new URL(path, CANONICAL_ORIGIN).href;
const ref = (id: string) => ({ "@id": url(id) });
const allBranches = Object.values(branches);
const organizationId = "/#organization";
const websiteId = "/#website";
const organization = {
  "@type": "Organization", ...ref(organizationId), name: "CUT Salon",
  url: url("/"), logo: url("/logo.jpeg"), description: SITE_DESCRIPTION,
  telephone: publicContact.telephone, image: url(SALON_IMAGE_PATH), sameAs: [...socialProfiles],
  location: allBranches.map(b => ref(b.entityId)),
};
const website = {
  "@type": "WebSite", ...ref(websiteId), name: "CUT Salon", url: url("/"),
  publisher: ref(organizationId), inLanguage: ["ar-EG", "en"],
};

export type StructuredPublicPath = ArabicLandingPath | EnglishLandingPath | "/book";
export function buildStructuredData(path: StructuredPublicPath, faq?: readonly FaqItem[]) {
  const english = localeForPath(path) === "en";
  const branch = allBranches.find(b => b.path === (localizedPair(path)?.[0] ?? path));
  const copy = english ? { name: englishCopy[path as EnglishLandingPath].title, description: englishCopy[path as EnglishLandingPath].description } : branch ? { name: branch.title, description: branch.description } : {
    "/": { name: SITE_TITLE, description: SITE_DESCRIPTION },
    "/prices": { name: "أسعار الحلاقة والعناية في الإسكندرية | CUT Salon", description: "تعرّف على أسعار قص الشعر والعناية باللحية وباقات تجهيز العريس في CUT Salon بالإسكندرية، واختر الخدمة المناسبة قبل حجز موعدك." },
    "/book": { name: "احجز حلاقك في الإسكندرية | CUT Salon", description: "احجز موعدك في CUT Salon بالإسكندرية: اختر الفرع والخدمات والحلاق والوقت المناسب لقص الشعر والعناية باللحية." },
    "/services": { name: "خدمات الحلاقة والعناية الرجالية بالإسكندرية | CUT Salon", description: "دليل خدمات الشعر واللحية والعناية الرجالية وتجهيز العريس في جليم وكامب شيزار، مع الأسعار الحالية وروابط الحجز." },
    "/services/hair-protein": { name: proteinPage.title, description: proteinPage.description },
    "/groom": { name: groomPage.title, description: groomPage.description },
  }[path as Exclude<ArabicLandingPath, "/branches/gleem" | "/branches/camp-caesar"> | "/book"];
  const servicePath = localizedPair(path)?.[0] ?? path;
  const service = servicePath === "/services/hair-protein" ? { id: "/#hair-protein-service", name: "Men’s hair protein", alternateName: "بروتين الشعر للرجال", url: "/services/hair-protein" } : servicePath === "/groom" ? { id: "/#groom-service", name: "Groom preparation", alternateName: "تجهيز العريس", url: "/groom" } : null;
  const serviceNode = service ? { "@type": "Service", ...ref(service.id), name: service.name, alternateName: service.alternateName, serviceType: service.name, url: url(service.url), provider: ref(organizationId), areaServed: { "@type": "City", name: "Alexandria" } } : null;
  const page = {
    "@type": "WebPage", ...ref(path + "#webpage"), url: url(path), ...copy,
    isPartOf: ref(websiteId), about: ref(service?.id ?? branch?.entityId ?? organizationId),
    ...(service ? { mainEntity: ref(service.id) } : {}), inLanguage: english ? "en" : "ar-EG",
  };
  // A branch page describes only its own salon; the homepage and other pages keep both.
  const salons = (branch ? [branch] : allBranches).map(buildSalonNode);
  const faqNode = faq?.length ? buildFaqPage(path, faq) : null;
  return { "@context": "https://schema.org", "@graph": [organization, website, ...salons, ...(serviceNode ? [serviceNode] : []), page, ...(faqNode ? [faqNode] : [])] };
}

/** Full local-business node; NAP + hours mirror the verified Google Business Profile. No aggregateRating (self-serving reviews). */
export function buildSalonNode(b: (typeof allBranches)[number]) {
  return {
    "@type": "HairSalon", ...ref(b.entityId), name: b.schemaName,
    alternateName: "CUT Salon " + b.name, url: url(b.path),
    telephone: b.phone?.telephone ?? publicContact.telephone,
    image: url(SALON_IMAGE_PATH), priceRange: "100–3000 EGP",
    parentOrganization: ref(organizationId), hasMap: b.map,
    address: {
      "@type": "PostalAddress", streetAddress: b.streetAddress,
      addressLocality: "الإسكندرية", addressRegion: "الإسكندرية", addressCountry: "EG",
    },
    geo: { "@type": "GeoCoordinates", latitude: b.geo.latitude, longitude: b.geo.longitude },
    openingHoursSpecification: b.openingHours.map(h => ({ "@type": "OpeningHoursSpecification", dayOfWeek: [...h.days], opens: h.opens, closes: h.closes })),
    sameAs: [...socialProfiles],
  };
}

export type FaqItem = readonly [question: string, answer: string];
export function buildFaqPage(path: string, items: readonly FaqItem[]) {
  return {
    "@type": "FAQPage", ...ref(path + "#faq"),
    mainEntity: items.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } })),
  };
}

export function serializeStructuredData(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
