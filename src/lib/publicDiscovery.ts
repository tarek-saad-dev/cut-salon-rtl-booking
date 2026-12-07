import { CANONICAL_ORIGIN } from "@/lib/seo";
import { branches, publicContact } from "@/lib/branches";
import { localizedRoutes } from "@/lib/localizedRoutes";

/** Optional public directory: no customer data, offers, live prices, or inferred hours. */
export function buildPublicDiscoveryText() {
  const link = (path: string) => new URL(path, CANONICAL_ORIGIN).href;
  const lines = [
    "# CUT Salon",
    "",
    "> Men's barbershop in Alexandria, Egypt, with locations in Gleem – Saba Pasha and Camp Caesar.",
    "",
    "Use the official pages for current services, prices and booking options. Confirm availability and final prices during booking. See the branch pages for directions.",
    "",
    "## Branches",
    ...Object.values(branches).flatMap(branch => [
      `- ${branch.englishName}: ${branch.addressEn}; ${branch.address}`,
      `  Telephone: ${branch.telephone}; ${branch.hoursEn}. WhatsApp: ${publicContact.telephone}`,
    ]),
    "",
    "## Official pages",
    "- [Arabic homepage](" + link("/") + ")",
    "- [English homepage](" + link("/en") + ")",
    ...Object.values(branches).flatMap(branch => [
      "- [" + branch.englishName + " — Arabic](" + link(branch.path) + ")",
      "- [" + branch.englishName + " — English](" + link(localizedRoutes[branch.path]) + ")",
    ]),
    ...(["/services", "/services/hair-protein", "/groom", "/prices"] as const).flatMap(path => [
      "- [" + path.slice(1) + " — Arabic](" + link(path) + ")",
      "- [" + path.slice(1) + " — English](" + link(localizedRoutes[path]) + ")",
    ]),
    "- [Online booking](" + link("/book") + ")",
    "- [Sitemap](" + link("/sitemap.xml") + ")",
    "",
  ];
  return lines.join("\n");
}
