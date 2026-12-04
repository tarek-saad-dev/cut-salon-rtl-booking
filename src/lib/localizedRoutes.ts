export const localizedRoutes = {
  "/": "/en",
  "/prices": "/en/prices",
  "/branches/gleem": "/en/branches/gleem",
  "/branches/camp-caesar": "/en/branches/camp-caesar",
  "/services": "/en/services",
  "/services/hair-protein": "/en/services/hair-protein",
  "/groom": "/en/groom",
} as const;
export type ArabicLandingPath = keyof typeof localizedRoutes;
export type EnglishLandingPath = typeof localizedRoutes[ArabicLandingPath];
export function localizedPair(path: string | null | undefined) {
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
  "/en/branches/gleem": { title: "Barbershop in Gleem, Saba Pasha | CUT Salon", heading: "CUT Salon Gleem – Saba Pasha", description: "Plan your visit to our Gleem branch in Alexandria. Find the branch on the map, explore services and choose an appointment." },
  "/en/branches/camp-caesar": { title: "Barbershop in Camp Caesar, Alexandria | CUT Salon", heading: "CUT Salon Camp Caesar", description: "Plan a visit to our Camp Caesar branch in Alexandria. Find directions, view services and check appointment availability." },
  "/en/services": { title: "Men’s Haircuts and Grooming Services in Alexandria | CUT Salon", heading: "Haircuts and grooming services in Alexandria", description: "Explore haircuts, beard grooming and hair care at CUT Salon. See current prices and select a service before booking." },
  "/en/services/hair-protein": { title: "Hair Protein for Men in Alexandria | CUT Salon", heading: "Hair protein for men in Alexandria", description: "Review available hair protein services and prices. Discuss your hair condition, the product and expected results before treatment." },
  "/en/groom": { title: "Groom Preparation and Wedding Packages in Alexandria | CUT Salon", heading: "Groom preparation in Alexandria", description: "Explore groom packages and their core services, customize available extras and plan your appointment before the wedding." },
};
