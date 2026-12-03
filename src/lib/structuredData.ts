import { CANONICAL_ORIGIN, SITE_TITLE, SITE_DESCRIPTION } from "@/lib/seo";
import { branches, publicContact } from "@/lib/branches";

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

export type StructuredPublicPath = "/" | "/prices" | "/book" | typeof branches[keyof typeof branches]["path"];
export function buildStructuredData(path: StructuredPublicPath) {
  const branch = allBranches.find(b => b.path === path);
  const copy = branch ? { name: branch.title, description: branch.description } : {
    "/": { name: SITE_TITLE, description: SITE_DESCRIPTION },
    "/prices": { name: "أسعار الحلاقة والعناية في الإسكندرية | CUT Salon", description: "تعرّف على أسعار قص الشعر والعناية باللحية وباقات تجهيز العريس في CUT Salon بالإسكندرية، واختر الخدمة المناسبة قبل حجز موعدك." },
    "/book": { name: "احجز حلاقك في الإسكندرية | CUT Salon", description: "احجز موعدك في CUT Salon بالإسكندرية: اختر الفرع والخدمات والحلاق والوقت المناسب لقص الشعر والعناية باللحية." },
  }[path as "/" | "/prices" | "/book"];
  const page = {
    "@type": "WebPage", ...ref(path + "#webpage"), url: url(path), ...copy,
    isPartOf: ref(websiteId), about: ref(branch?.entityId ?? organizationId), inLanguage: "ar-EG",
  };
  const salons = allBranches.map(b => ({
    "@type": "HairSalon", ...ref(b.entityId), name: b.englishName,
    alternateName: "CUT Salon — " + b.name, url: url(b.path),
    parentOrganization: ref(organizationId), hasMap: b.map,
    address: { "@type": "PostalAddress", addressLocality: "Alexandria", addressCountry: "EG" },
    areaServed: { "@type": "Place", name: b.address },
  }));
  return { "@context": "https://schema.org", "@graph": [organization, website, ...salons, page] };
}

export function serializeStructuredData(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
