import { serviceAnswersCopy } from "@/lib/serviceAnswersCopy";
import { CANONICAL_ORIGIN, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/seo";
import { branches, publicContact } from "@/lib/branches";
import { englishCopy, localizedPair, localeForPath, type ArabicLandingPath, type EnglishLandingPath } from "@/lib/localizedRoutes";

const url = (path: string) => new URL(path, CANONICAL_ORIGIN).href;
const ref = (id: string) => ({ "@id": url(id) });
const allBranches = Object.values(branches);
const organizationId = "/#organization";
const websiteId = "/#website";
const organization = {
  "@type": "Organization", ...ref(organizationId), name: "CUT Salon",
  url: url("/"), logo: url("/logo.jpeg"), description: SITE_DESCRIPTION,
  telephone: publicContact.telephone, location: allBranches.map(b => ref(b.entityId)),
};
const website = {
  "@type": "WebSite", ...ref(websiteId), name: "CUT Salon", url: url("/"),
  publisher: ref(organizationId), inLanguage: ["ar-EG", "en"],
};

export type StructuredPublicPath = ArabicLandingPath | EnglishLandingPath | "/book";
export function buildStructuredData(path: StructuredPublicPath) {
  const english = localeForPath(path) === "en";
  const branch = allBranches.find(b => b.path === (localizedPair(path)?.[0] ?? path));
  const copy = english ? { name: englishCopy[path as EnglishLandingPath].title, description: englishCopy[path as EnglishLandingPath].description } : branch ? { name: branch.title, description: branch.description } : {
    "/": { name: SITE_TITLE, description: SITE_DESCRIPTION },
    "/prices": { name: "أسعار الحلاقة والعناية في الإسكندرية | CUT Salon", description: "تعرّف على أسعار قص الشعر والعناية باللحية وباقات تجهيز العريس في CUT Salon بالإسكندرية، واختر الخدمة المناسبة قبل حجز موعدك." },
    "/book": { name: "احجز حلاقك في الإسكندرية | CUT Salon", description: "احجز موعدك في CUT Salon بالإسكندرية: اختر الفرع والخدمات والحلاق والوقت المناسب لقص الشعر والعناية باللحية." },
    "/services": { name: "خدمات الحلاقة والعناية الرجالية بالإسكندرية | CUT Salon", description: "دليل خدمات الشعر واللحية والعناية الرجالية وتجهيز العريس في جليم وكامب شيزار، مع الأسعار الحالية وروابط الحجز." },
    "/services/hair-protein": { name: "بروتين الشعر للرجال في الإسكندرية | CUT Salon", description: "تعرّف على جلسات بروتين الشعر الرجالي في CUT Salon، وخيارات الخدمة وأسعارها الحالية في جليم وكامب شيزار، والتقييم قبل الجلسة." },
    "/groom": { name: "تجهيز العريس وباقات حلاقة العريس في الإسكندرية | CUT Salon", description: "تعرّف على باقات تجهيز العريس الحالية في CUT Salon بجليم وكامب شيزار، والخدمات الأساسية وخيارات تخصيص الباقة والحجز." },
  }[path as Exclude<ArabicLandingPath, "/branches/gleem" | "/branches/camp-caesar"> | "/book"];
  const servicePath = localizedPair(path)?.[0] ?? path;
  const service = servicePath === "/services/hair-protein" ? { id: "/#hair-protein-service", name: "Men’s hair protein", alternateName: "بروتين الشعر للرجال", url: "/services/hair-protein" } : servicePath === "/groom" ? { id: "/#groom-service", name: "Groom preparation", alternateName: "تجهيز العريس", url: "/groom" } : null;
  const serviceNode = service ? { "@type": "Service", ...ref(service.id), name: service.name, alternateName: service.alternateName, serviceType: service.name, url: url(service.url), provider: ref(organizationId), areaServed: { "@type": "City", name: "Alexandria" } } : null;
  const page = {
    "@type": "WebPage", ...ref(path + "#webpage"), url: url(path), ...copy,
    isPartOf: ref(websiteId), about: ref(service?.id ?? branch?.entityId ?? organizationId),
    ...(service ? { mainEntity: ref(service.id) } : {}), inLanguage: english ? "en" : "ar-EG",
  };
  const salons = allBranches.map(b => ({
    "@type": "HairSalon", ...ref(b.entityId), name: b.englishName,
    alternateName: "CUT Salon — " + b.name, url: url(b.path),
    parentOrganization: ref(organizationId), hasMap: b.map,
    telephone: b.telephone,
    ...(b.mapCoordinatesVerified ? { geo: { "@type": "GeoCoordinates", latitude: b.latitude, longitude: b.longitude } } : {}),
    openingHoursSpecification: b.hours.map(h => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
    address: { "@type": "PostalAddress", streetAddress: b.street, addressLocality: "Alexandria", addressRegion: "Alexandria", addressCountry: "EG" },
    areaServed: { "@type": "Place", name: b.address },
  }));
  const faq = servicePath === "/services/hair-protein" ? { "@type": "FAQPage", ...ref(path + "#faq"), mainEntity: serviceAnswersCopy[english ? "en" : "ar"].protein.questions.map(([question, answer]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) } : null;
  return { "@context": "https://schema.org", "@graph": [organization, website, ...salons, ...(serviceNode ? [serviceNode] : []), page, ...(faq ? [faq] : [])] };
}

export function serializeStructuredData(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
