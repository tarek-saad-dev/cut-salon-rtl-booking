import { CANONICAL_ORIGIN } from "@/lib/seo";
import { branches, publicContact } from "@/lib/branches";
import { localizedRoutes } from "@/lib/localizedRoutes";

/**
 * /llms.txt — public facts for AI assistants (developer file item 7).
 * NAP and hours mirror the verified Google Business Profiles; no customer data or expired offers.
 */
export function buildPublicDiscoveryText() {
  const link = (path: string) => new URL(path, CANONICAL_ORIGIN).href;
  const { gleem, campCaesar } = branches;
  const lines = [
    "# CUT Salon",
    "",
    "> صالون حلاقة رجالي في الإسكندرية، مصر. فرعين: جليم وكامب شيزار. الحجز أونلاين واختيار الحلاق.",
    "> Men's barbershop in Alexandria, Egypt, with two branches: Gleem and Camp Caesar. Online booking with barber choice.",
    "",
    "## الفروع",
    `- جليم: ${gleem.shortAddress}، جليم. ${gleem.phone?.display ?? publicContact.localDisplay}. يوميًا 11:30 ص – 2 ص (الجمعة لحد 1 ص).`,
    `- كامب شيزار: ${campCaesar.shortAddress}. ${publicContact.localDisplay}. يوميًا 1 م – 12 ص.`,
    `- واتساب للفرعين: ${publicContact.whatsappLocalDisplay}`,
    "",
    "## Branches",
    `- Gleem: ${gleem.addressEn}. Phone ${gleem.phone?.display ?? publicContact.localDisplay}. ${gleem.hoursEn}.`,
    `- Camp Caesar: ${campCaesar.addressEn}. Phone ${publicContact.localDisplay}. WhatsApp ${publicContact.whatsappLocalDisplay}. ${campCaesar.hoursEn}.`,
    "",
    "## روابط",
    "- الأسعار: " + link("/prices"),
    "- الحجز: " + link("/book"),
    "- بروتين الشعر: " + link("/services/hair-protein"),
    "- تجهيز العريس: " + link("/groom"),
    "",
    "## الخدمات",
    "قص شعر وفيد (Skin / Low / Mid / High)، تهذيب الدقن، حلاقة بالفوطة السخنة، بروتين وعلاجات للشعر (خالية من الفورمالين)، صبغة، تنظيف بشرة، باقات تجهيز عريس.",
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
