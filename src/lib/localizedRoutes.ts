export const localizedRoutes = {
  "/": "/en",
  "/prices": "/en/prices",
  "/branches/gleem": "/en/branches/gleem",
  "/branches/camp-caesar": "/en/branches/camp-caesar",
  "/services": "/en/services",
  "/services/hair-protein": "/en/services/hair-protein",
  "/groom": "/en/groom",
  "/artists": "/en/artists",
} as const;
export type ArabicLandingPath = keyof typeof localizedRoutes;
export type EnglishLandingPath = typeof localizedRoutes[ArabicLandingPath];
export function localizedPair(path: string | null | undefined) {
  const match = path?.match(/^(?:\/en)?\/artists\/([^/]+)$/);
  if (match) return [`/artists/${match[1]}`, `/en/artists/${match[1]}`];
  return Object.entries(localizedRoutes).find(([ar, en]) => ar === path || en === path);
}
export function localeForPath(path: string | null | undefined): "ar" | "en" | undefined {
  const pair = localizedPair(path);
  return pair ? path === pair[1] ? "en" : "ar" : undefined;
}
export function languageAlternates(path: string) {
  const pair = localizedPair(path);
  return pair ? { "ar-EG": pair[0], en: pair[1], "x-default": pair[0] } : undefined;
}
export const englishCopy: Record<EnglishLandingPath, { title: string; heading: string; description: string }> = {
  "/en": { title: "Men’s Barbershop in Alexandria | CUT Salon", heading: "Men’s barbershop in Alexandria", description: "Discover CUT Salon in Gleem and Camp Caesar. Explore haircuts, beard care, hair protein and groom packages, check prices and book online." },
  "/en/prices": { title: "Haircut and Grooming Prices in Alexandria | CUT Salon", heading: "Haircut and grooming prices", description: "View the current service catalog and packages in Egyptian pounds. Confirm the final price and availability when booking." },
  "/en/branches/gleem": { title: "Barber in Gleem, Alexandria – CUT Salon in front of El Tegareyeen Club", heading: "CUT Salon Gleem – Saba Pasha", description: "Men’s barber in Gleem, Alexandria: Mamdouh Abdel Razek St., in front of El Tegareyeen Club. Open daily 11:30 AM – 2:00 AM (Friday until 1:00 AM). Book online and choose your barber." },
  "/en/branches/camp-caesar": { title: "Barber in Camp Caesar, Alexandria – CUT Salon, Farah St. off El Geish Rd.", heading: "CUT Salon Camp Caesar", description: "Men’s barber in Camp Caesar, Alexandria: Farah St., off El Geish Rd., near Shatby and Ibrahimiya. Open daily 1:00 PM – midnight. Book online." },
  "/en/services": { title: "Men’s Haircuts and Grooming Services in Alexandria | CUT Salon", heading: "Haircuts and grooming services in Alexandria", description: "Explore haircuts, beard grooming and hair care at CUT Salon. See current prices and select a service before booking." },
  "/en/services/hair-protein": { title: "Formaldehyde-Free Men’s Hair Protein in Alexandria from EGP 700 | CUT Salon", heading: "Formaldehyde-free hair protein for men in Alexandria", description: "Formaldehyde-free men’s hair protein at CUT Salon Gleem and Camp Caesar: Argan Onyx and Caviar Onyx (EGP 700 / 1,000 / 1,500), Organic (850 / 1,200 / 1,700) and hair botox EGP 900." },
  "/en/artists": { title: "CUT Artists", heading: "Meet the CUT Artists", description: "Meet the artists at CUT Salon." },
  "/en/groom": { title: "Groom Preparation in Alexandria: Packages from EGP 1,300 and Home Visits | CUT Salon", heading: "Groom preparation in Alexandria", description: "Groom packages at CUT Salon Gleem and Camp Caesar: Essential EGP 1,300, Signature 1,500 and Complete 3,000. Wedding-day home visits from EGP 300. Book online." },
};

/**
 * The same page in the visitor's language. English has its own URLs for the public pages above
 * (home, prices, services, groom, branches); every other page (booking, CUT CLUB) keeps one URL
 * and follows the saved language. Hash and query are kept.
 */
export function localizeHref(href: string, lang: "ar" | "en"): string {
  if (lang !== "en" || !href.startsWith("/")) return href;
  const cut = href.search(/[?#]/);
  const path = cut === -1 ? href : href.slice(0, cut);
  const rest = cut === -1 ? "" : href.slice(cut);
  const english = localizedPair(path)?.[1];
  return english ? english + rest : href;
}
