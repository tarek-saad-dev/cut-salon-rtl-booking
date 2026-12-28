import { publicContact } from "@/lib/branches";
import type { FaqItem } from "@/lib/structuredData";

/**
 * Owner-approved service copy (developer file items 12 and 16, 6–9 Dec 2026).
 * The visible FAQ and the FAQPage JSON-LD both read from here so they never drift apart.
 */

export const proteinPage = {
  title: "بروتين شعر رجالي في الإسكندرية: خالي من الفورمالين، من 700 ج.م | CUT Salon",
  description: "بروتين شعر للرجال خالي من الفورمالين في CUT Salon جليم وكامب شيزار: أرجان أونكس وكافيار أونكس (700 / 1,000 / 1,500)، وعضوي (850 / 1,200 / 1,700)، وبوتوكس شعر 900 ج.م.",
  heading: "بروتين شعر رجالي خالي من الفورمالين في الإسكندرية",
  intro: "بروتين شعر رجالي خالي من الفورمالين في الإسكندرية. في CUT Salon (جليم وكامب شيزار) عندنا 3 أنواع بروتين، كلها خالية من الفورمالين: أرجان أونكس، وكافيار أونكس، وبروتين عضوي. البروتين بيفرد الشعر المنفوش والكيرلي والمجهد وبينعّمه، والحلاق بيختار معاك النوع المناسب لشعرك قبل ما تبدأ. السعر بيبدأ من 700 ج.م للشعر القصير.",
  typesHeading: "أنواع البروتين عندنا (كلها خالية من الفورمالين)",
  types: [
    { name: "بروتين أرجان أونكس", prices: [700, 1000, 1500], note: "بيفرد وينعّم الشعر ويلمّعه." },
    { name: "بروتين كافيار أونكس", prices: [700, 1000, 1500], note: "بيفرد وينعّم، وبيغذّي الشعر المجهد والناشف." },
    { name: "بروتين عضوي", prices: [850, 1200, 1700], note: "نوع تالت سعره أعلى." },
  ],
  duration: "المدة: ساعة للشعر القصير والوسط، وساعة ونص للطويل.",
  faqHeading: "أسئلة شائعة عن بروتين الشعر للرجال",
  faq: [
    ["فين أعمل بروتين شعر رجالي في الإسكندرية؟", "في CUT Salon، فرعين: جليم (أمام نادي التجاريين) وكامب شيزار (شارع فرح من طريق الجيش). كل أنواع البروتين عندنا خالية من الفورمالين."],
    ["سعر البروتين للرجالة كام؟", "حسب طول الشعر: أرجان أونكس: قصير 700، وسط 1,000، طويل 1,500 ج.م. كافيار أونكس: قصير 700، وسط 1,000، طويل 1,500 ج.م. عضوي: قصير 850، وسط 1,200، طويل 1,700 ج.م. بوتوكس الشعر: 900 ج.م."],
    ["هل البروتين فيه فورمالين؟", "لا. الأرجان والكافيار من أونكس، والعضوي، والبوتوكس، كلهم خالين من الفورمالين."],
    ["الجلسة بتاخد قد إيه؟", "حوالي ساعة للشعر القصير والوسط، وساعة ونص للطويل."],
    ["أختار أنهي نوع؟", "الحلاق بيشوف شعرك قبل الجلسة ويرشّحلك. لو عايز تقلّل الهيشان وتحافظ على شكل الشعر الطبيعي قول كده، ولو عايز فرد أكتر قول برضو."],
  ] as const satisfies readonly FaqItem[],
} as const;

export const proteinPageEn = {
  intro: "Formaldehyde-free men’s hair protein in Alexandria. CUT Salon (Gleem and Camp Caesar) offers three protein treatments, all formaldehyde-free: Argan Onyx, Caviar Onyx and Organic. Protein smooths and softens frizzy, curly and damaged hair, and your barber helps you pick the right type before you start. Prices start at EGP 700 for short hair.",
  typesHeading: "Our protein treatments (all formaldehyde-free)",
  types: [
    { name: "Argan Onyx protein", prices: [700, 1000, 1500], note: "Smooths, softens and adds shine." },
    { name: "Caviar Onyx protein", prices: [700, 1000, 1500], note: "Smooths and softens, and nourishes dry, damaged hair." },
    { name: "Organic protein", prices: [850, 1200, 1700], note: "A third, premium option." },
  ],
  duration: "Duration: about 1 hour for short and medium hair, 1.5 hours for long hair.",
  faqHeading: "Men’s hair protein: frequently asked questions",
  faq: [
    ["Where can men get hair protein in Alexandria?", "At CUT Salon, two branches: Gleem (in front of El Tegareyeen Club) and Camp Caesar (Farah St., off El Geish Rd.). All our protein treatments are formaldehyde-free."],
    ["How much is men’s hair protein?", "By hair length: Argan Onyx: short EGP 700, medium 1,000, long 1,500. Caviar Onyx: short 700, medium 1,000, long 1,500. Organic: short 850, medium 1,200, long 1,700. Hair botox: EGP 900."],
    ["Does the protein contain formaldehyde?", "No. Argan Onyx, Caviar Onyx, Organic and hair botox are all formaldehyde-free."],
    ["How long does a session take?", "About 1 hour for short and medium hair, and 1.5 hours for long hair."],
    ["Which type should I choose?", "Your barber checks your hair before the session and recommends one. Say if you want less frizz with a natural look, or a straighter result."],
  ] as const satisfies readonly FaqItem[],
} as const;

export const groomPage = {
  title: "تجهيز العريس في الإسكندرية: باكدجات من 1,300 ج.م وزيارة منزلية | CUT Salon",
  description: "باكدجات تجهيز العريس في CUT Salon جليم وكامب شيزار: الأساسية 1,300، والسيجنتشر 1,500، والكاملة 3,000 ج.م. وكمان زيارة منزلية يوم الفرح من 300 ج.م. احجز أونلاين.",
  faqHeading: "أسئلة شائعة عن تجهيز العريس",
  faq: [
    ["فين أحجز تجهيز عريس في الإسكندرية؟", `في CUT Salon، فرعين: جليم: أمام نادي التجاريين، شارع ممدوح عبد الرازق. يوميًا من 11:30 الصبح لـ2 بالليل، والجمعة لحد 1. كامب شيزار: شارع فرح متفرع من طريق الجيش. يوميًا من 1 الضهر لـ12 بالليل. الحجز أونلاين من cutsaloon.com/book، أو واتساب ${publicContact.whatsappLocalDisplay}.`],
    ["باقة العريس بكام وبتشمل إيه؟", "الأساسية: 1,300 ج.م (95 دقيقة). قصة احترافية، ودقن، وحمام زيت، وواكس للوش والأنف والأذن، وتنظيف بشرة عادي، وتسريح ولمسات نهائية. السيجنتشر: 1,500 ج.م (110 دقايق). نفس الخدمات، بس تنظيف البشرة عميق. الكاملة: 3,000 ج.م (195 دقيقة). فيها تنظيف بشرة ملكي، وبروتين أرجان أونكس للشعر الوسط، وباديكير."],
    ["ممكن الحلاق ييجي البيت أو مكان الفرح؟", `أيوه، فيه زيارة تجهيز عريس: قريب من الفرع: 300 ج.م. داخل المدينة: 500 ج.م. نطاق ممتد: 1,000 ج.م. احجز بدري على واتساب ${publicContact.whatsappLocalDisplay} عشان نثبّت الميعاد.`],
    ["إمتى أعمل البروتين أو الصبغة قبل الفرح؟", "قبل الفرح بأسبوع على الأقل، وتنظيف البشرة قبلها بكام يوم. ويوم الفرح يبقى للقصة والدقن والتسريح بس."],
    ["ينفع أحجز لأصحابي معايا؟", "أيوه، ابعتلنا على واتساب عدد الأشخاص والخدمات، ونرتّب مواعيد متتالية مع أكتر من حلاق."],
  ] as const satisfies readonly FaqItem[],
} as const;

export const groomPageEn = {
  faqHeading: "Groom preparation: frequently asked questions",
  faq: [
    ["Where can I book groom preparation in Alexandria?", `At CUT Salon, two branches: Gleem, in front of El Tegareyeen Club, Mamdouh Abdel Razek St., daily 11:30 AM – 2:00 AM (Friday until 1:00 AM); and Camp Caesar, Farah St., off El Geish Rd., daily 1:00 PM – midnight. Book online at cutsaloon.com/book or on WhatsApp ${publicContact.whatsappLocalDisplay}.`],
    ["How much is a groom package and what is included?", "Essential: EGP 1,300 (95 min) — professional haircut, beard, oil bath, face/nose/ear wax, regular facial, styling and finishing. Signature: EGP 1,500 (110 min) — the same with a deep facial. Complete: EGP 3,000 (195 min) — adds a royal facial, Argan Onyx protein for medium hair and a pedicure."],
    ["Can the barber come to my home or the wedding venue?", `Yes, home/venue groom visits: near the branch EGP 300, within the city EGP 500, extended area EGP 1,000. Book early on WhatsApp ${publicContact.whatsappLocalDisplay} to secure the time.`],
    ["When should I do protein or hair colour before the wedding?", "At least one week before the wedding, and the facial a few days before. Keep the wedding day for the haircut, beard and styling."],
    ["Can my friends book with me?", "Yes. Send us the number of people and services on WhatsApp and we will arrange back-to-back appointments with several barbers."],
  ] as const satisfies readonly FaqItem[],
} as const;

/** Homepage FAQ (developer file item 5), with prices from the approved branch descriptions. */
export const homeFaq = [
  ["بكام قص الشعر في CUT Salon؟", "الفيد بـ180 ج.م، والحلاقة بـ200 ج.م، والشعر والدقن بـ250 ج.م، ودي أسعار الفرعين. كل الأسعار الحالية في صفحة cutsaloon.com/prices."],
  ["هل لازم أحجز قبلها؟", "الحجز أونلاين من cutsaloon.com/book، وبتختار الحلاق والميعاد، وأقصى انتظار من 1 لـ10 دقايق."],
  ["فين فروعكم؟", "جليم (شارع ممدوح عبد الرازق، أمام نادي التجاريين) وكامب شيزار (شارع فرح، متفرع من طريق الجيش)، في الإسكندرية."],
  ["عندكم بروتين للشعر الرجالي؟", "أيوه، 3 أنواع، وكلها خالية من الفورمالين: أرجان أونكس وكافيار أونكس (700 / 1,000 / 1,500 ج.م حسب طول الشعر)، وبروتين عضوي (850 / 1,200 / 1,700 ج.م)."],
  ["عندكم باقات عريس؟", "أيوه، باقات تجهيز كاملة للعريس: الأساسية 1,300 ج.م، والسيجنتشر 1,500 ج.م، والكاملة 3,000 ج.م. التفاصيل في cutsaloon.com/groom."],
  ["مواعيدكم إيه؟", "جليم: يوميًا من 11:30 الصبح لحد 2 بالليل، والجمعة لحد 1 بالليل. كامب شيزار: يوميًا من 1 الضهر لحد 12 بالليل."],
] as const satisfies readonly FaqItem[];

/** English home FAQ: the same six answers as the Arabic home page. */
export const homeFaqEn = [
  ["How much is a haircut at CUT Salon?", "A fade is EGP 180, a haircut EGP 200, and hair and beard together EGP 250, the same at both branches. All current prices are at cutsaloon.com/en/prices."],
  ["Do I need to book first?", "Book online at cutsaloon.com/book, choose your barber and time, and the longest wait is 1 to 10 minutes."],
  ["Where are your branches?", "Gleem (Mamdouh Abdel Razek St., in front of El Tegareyeen Club) and Camp Caesar (Farah St., off El Geish Rd.), in Alexandria."],
  ["Do you offer men’s hair protein?", "Yes, three types, all formaldehyde-free: Argan Onyx and Caviar Onyx (EGP 700 / 1,000 / 1,500 by hair length), and Organic protein (EGP 850 / 1,200 / 1,700)."],
  ["Do you have groom packages?", "Yes, full groom preparation packages: Essential EGP 1,300, Signature EGP 1,500 and Complete EGP 3,000. Details at cutsaloon.com/en/groom."],
  ["What are your opening hours?", "Gleem: daily 11:30 AM to 2:00 AM, Friday until 1:00 AM. Camp Caesar: daily 1:00 PM to midnight."],
] as const satisfies readonly FaqItem[];

type BranchFacts = {
  name: string; shortAddress: string; address: string; addressEn: string; hours: string; hoursEn: string;
  phone: { display: string } | null; path: string;
};
const WHATSAPP_LOCAL = publicContact.whatsappLocalDisplay;
/** Starting prices quoted in the owner-approved branch descriptions (item 16). */
const BRANCH_PRICE_LINE: Record<string, { ar: string; en: string }> = {
  "/branches/gleem": { ar: "الفيد بـ180 ج.م والحلاقة بـ200 ج.م", en: "a fade is EGP 180 and a haircut EGP 200" },
  "/branches/camp-caesar": { ar: "الفيد بـ180 ج.م والشعر والدقن بـ250 ج.م", en: "a fade is EGP 180 and hair + beard EGP 250" },
};

/** Branch-page FAQ (tester review 19 Dec): facts only, the same data shown on the page and in the schema. */
export function branchFaq(branch: BranchFacts): readonly FaqItem[] {
  const phone = branch.phone ? `تليفون الفرع ${branch.phone.display}، وواتساب ${WHATSAPP_LOCAL}.` : `تليفون ${publicContact.localDisplay}، وواتساب ${WHATSAPP_LOCAL}.`;
  return [
    [`فين فرع CUT Salon ${branch.name} بالظبط؟`, `${branch.address}. اضغط «الاتجاهات» في الصفحة وخرايط جوجل هتطلعلك الطريق من مكانك.`],
    [`مواعيد فرع ${branch.name} إيه؟`, `${branch.hours}.`],
    [`رقم فرع ${branch.name} كام؟`, phone],
    [`أحجز في فرع ${branch.name} إزاي؟`, `الحجز أونلاين من cutsaloon.com/book: اختار فرع ${branch.name} والخدمة والحلاق والميعاد. أو ابعت على واتساب ${WHATSAPP_LOCAL}.`],
    [`بكام الحلاقة في فرع ${branch.name}؟`, `${BRANCH_PRICE_LINE[branch.path]?.ar ?? "الأسعار"}، وكل الأسعار الحالية في cutsaloon.com/prices.`],
    ["لازم أحجز قبلها؟", "الحجز أونلاين بيثبّتلك الحلاق والميعاد، وأقصى انتظار من 1 لـ10 دقايق."],
  ];
}

export function branchFaqEn(branch: BranchFacts): readonly FaqItem[] {
  const english = branch.path === "/branches/gleem" ? "Gleem" : "Camp Caesar";
  const phone = branch.phone ? `Branch phone ${branch.phone.display}, WhatsApp ${WHATSAPP_LOCAL}.` : `Phone ${publicContact.localDisplay}, WhatsApp ${WHATSAPP_LOCAL}.`;
  return [
    [`Where exactly is CUT Salon ${english}?`, `${branch.addressEn}. Tap “Get directions” on this page for a route from where you are.`],
    [`What are the opening hours in ${english}?`, `${branch.hoursEn}.`],
    [`What is the ${english} branch phone number?`, phone],
    [`How do I book at the ${english} branch?`, `Book online at cutsaloon.com/book and choose ${english}, your service, barber and time — or message us on WhatsApp ${WHATSAPP_LOCAL}.`],
    [`How much is a haircut in ${english}?`, `${(BRANCH_PRICE_LINE[branch.path]?.en ?? "Prices vary").replace(/^./, c => c.toUpperCase())}. All current prices are at cutsaloon.com/en/prices.`],
    ["Do I need to book in advance?", "Booking online secures your barber and time; the maximum wait is 1–10 minutes."],
  ];
}
