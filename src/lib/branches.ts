/**
 * Public branch facts (NAP + hours + map). Source of truth: the verified Google Business
 * Profiles (owner developer file, 6–9 Dec 2026). Do not change wording without updating
 * the profiles first — mismatches hurt local ranking and can trigger re-verification.
 */
type OpeningHours = { days: readonly string[]; opens: string; closes: string };

export const branches = {
  gleem: {
    path: "/branches/gleem",
    name: "جليم – سابا باشا",
    shortEnglishName: "Gleem",
    englishName: "CUT Salon Gleem",
    schemaName: "CUT Salon - Gleem",
    title: "حلاق جليم – CUT Salon أمام نادي التجاريين | فيد، دقن، بروتين | الإسكندرية",
    description: "CUT Salon جليم: حلاق رجالي أمام نادي التجاريين، شارع ممدوح عبد الرازق. مفتوح يوميًا لحد 2 بالليل. تقييم 4.9 من أكتر من 700 ريفيو على جوجل. فيد 180، وحلاقة 200 ج.م. احجز واختار حلاقك.",
    address: "شارع ممدوح عبد الرازق، أمام نادي التجاريين، جليم – سابا باشا، الإسكندرية",
    shortAddress: "شارع ممدوح عبد الرازق، أمام نادي التجاريين",
    streetAddress: "شارع ممدوح عبد الرازق، أمام نادي التجاريين، جليم",
    addressEn: "Mamdouh Abdel Razek St., in front of El Tegareyeen Club, Gleem, Alexandria",
    hours: "يوميًا من 11:30 الصبح لحد 2 بالليل، والجمعة لحد 1 بالليل",
    shortHours: "11:30 ص – 2 ص (الجمعة لحد 1 ص)",
    hoursEn: "Daily 11:30 AM – 2:00 AM, Friday until 1:00 AM",
    openingHours: [
      { days: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"], opens: "11:30", closes: "02:00" },
      { days: ["Friday"], opens: "11:30", closes: "01:00" },
    ] as readonly OpeningHours[],
    phone: { telephone: "+2035861483", display: "03 5861483" } as { telephone: string; display: string } | null,
    geo: { latitude: 31.2399378, longitude: 29.9560969 },
    code: "GLEEM",
    entityId: "/#gleem",
    map: "https://www.google.com/maps/place/?q=place_id:ChIJ-2LQaADF9RQRTDpuPPGsHkw",
    mapEmbed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3411.3064884411483!2d29.956096900000002!3d31.239937799999996!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14f5c50068d062fb%3A0x4c1eacf13c6e3a4c!2sCUT%20Salon%20-%20Gleem!5e0!3m2!1sar!2seg!4v1796518237971!5m2!1sar!2seg",
    directions: "https://www.google.com/maps/dir//CUT+Salon+-+Gleem/@31.2399378,29.9560969,17z/data=!4m8!4m7!1m0!1m5!1m1!1s0x14f5c50068d062fb:0x4c1eacf13c6e3a4c!2m2!1d29.9560969!2d31.2399378",
    intro: "حلاق رجالي في جليم – سابا باشا، أمام نادي التجاريين. مفتوح يوميًا من 11:30 الصبح لـ2 بالليل (الجمعة لحد 1). بنعقّم كل حاجة قبل كل عميل، وأدواتنا استخدام مرة واحدة. والحجز أونلاين باختيار الحلاق.",
    visit: "الفرع في شارع ممدوح عبد الرازق، أمام نادي التجاريين، جليم – سابا باشا. اضغط «الاتجاهات» وخرايط جوجل هتطلعلك الطريق من مكانك.",
    introEn: "A men’s barber in Gleem – Saba Pasha, in front of El Tegareyeen Club. Open daily from 11:30 AM to 2:00 AM (Friday until 1:00 AM). We sterilize everything before every client, our tools are single-use, and you can book online and choose your barber.",
    visitEn: "The branch is on Mamdouh Abdel Razek St., in front of El Tegareyeen Club, Gleem – Saba Pasha. Tap “Get directions” and Google Maps will show you the way from where you are.",
    bookingEn: "To visit the Gleem – Saba Pasha branch, open booking and choose Gleem, then the service, barber and time that suit you. Check the branch name when you review your booking.",
    booking: "لزيارة فرع جليم – سابا باشا، افتح الحجز واختر فرع جليم، ثم الخدمة والحلاق والموعد المناسب من الخيارات المتاحة. تأكد من اسم الفرع عند مراجعة حجزك.",
  },
  campCaesar: {
    path: "/branches/camp-caesar",
    name: "كامب شيزار",
    shortEnglishName: "Camp Caesar",
    englishName: "CUT Salon Camp Caesar",
    schemaName: "CUT Salon - Camp Caesar",
    title: "حلاق كامب شيزار – CUT Salon شارع فرح من طريق الجيش | الإسكندرية",
    description: "CUT Salon كامب شيزار: حلاق رجالي في شارع فرح المتفرع من طريق الجيش. مفتوح يوميًا من 1 الضهر لـ12 بالليل. تقييم 5.0 على جوجل. فيد 180، وشعر ودقن 250 ج.م. احجز أونلاين.",
    address: "شارع فرح، متفرع من طريق الجيش، كامب شيزار، الإسكندرية",
    shortAddress: "شارع فرح، متفرع من طريق الجيش",
    streetAddress: "شارع فرح، متفرع من طريق الجيش، كامب شيزار",
    addressEn: "Farah St., off El Geish Rd., Camp Caesar, Alexandria",
    hours: "يوميًا من 1 الضهر لحد 12 بالليل",
    shortHours: "1 م – 12 ص",
    hoursEn: "Daily 1:00 PM – 12:00 midnight",
    openingHours: [
      { days: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "13:00", closes: "00:00" },
    ] as readonly OpeningHours[],
    // Camp Caesar is reached on the central WhatsApp/phone number.
    phone: null as { telephone: string; display: string } | null,
    geo: { latitude: 31.213203, longitude: 29.9188414 },
    code: "CAMP_CAESAR",
    entityId: "/#camp-caesar",
    map: "https://maps.app.goo.gl/217r3pLutcKFAW2x7",
    mapEmbed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3412.271632639911!2d29.918841399999998!3d31.213203!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14f5c5b9fcd8ee91%3A0xf4e2a0f36b76119e!2sCUT%20Salon%20-%20Camp%20Caesar!5e0!3m2!1sar!2seg!4v1796518256073!5m2!1sar!2seg",
    directions: "https://www.google.com/maps/dir//CUT+Salon+-+Camp+Caesar/@31.213203,29.9188414,17z/data=!4m8!4m7!1m0!1m5!1m1!1s0x14f5c5b9fcd8ee91:0xf4e2a0f36b76119e!2m2!1d29.9188414!2d31.213203",
    intro: "حلاق رجالي في كامب شيزار، شارع فرح المتفرع من طريق الجيش، قريب من الشاطبي والإبراهيمية. مفتوح يوميًا من 1 الضهر لـ12 بالليل. بنعقّم كل حاجة قبل كل عميل، وأدواتنا استخدام مرة واحدة.",
    visit: "الفرع في شارع فرح، متفرع من طريق الجيش، كامب شيزار. اضغط «الاتجاهات» وخرايط جوجل هتطلعلك الطريق من مكانك.",
    introEn: "A men’s barber in Camp Caesar, on Farah St. off El Geish Rd., close to Shatby and Ibrahimiya. Open daily from 1:00 PM to midnight. We sterilize everything before every client, and our tools are single-use.",
    visitEn: "The branch is on Farah St., off El Geish Rd., Camp Caesar. Tap “Get directions” and Google Maps will show you the way from where you are.",
    bookingEn: "Choose Camp Caesar on the booking page before you pick a service and time, especially if you’re comparing our two branches. Check the branch in your booking details so you visit the place you mean.",
    booking: "اختَر كامب شيزار داخل صفحة الحجز قبل متابعة الخدمة والموعد، خصوصًا إذا كنت تقارن بين فرعينا. راجع الفرع المختار في تفاصيل الحجز حتى تكون زيارتك في المكان الذي تقصده.",
  },
} as const;

export type Branch = (typeof branches)[keyof typeof branches];

/** Google Maps embed in English for /en pages (`!1sar!2seg` → `!1sen!2seg`). */
export function englishMapEmbed(branch: Branch): string {
  return branch.mapEmbed.split("!1sar!2seg").join("!1sen!2seg");
}

// Voice calls and WhatsApp use separate numbers. Do not redirect telephone links when WhatsApp changes.
export const publicContact = {
  telephone: "+201012126899", display: "+20 101 212 6899", localDisplay: "0101 212 6899",
  whatsappNumber: "201039244023", whatsappDisplay: "+20 10 39244023", whatsappLocalDisplay: "010 39244023",
  whatsapp: "https://wa.me/201039244023",
} as const;

export const socialProfiles = [
  "https://www.instagram.com/cut.salon.eg/",
  "https://www.facebook.com/profile.php?id=61554193513653",
] as const;

/** Salon photo used for social previews and schema `image` (generated from hero.png). */
export const SALON_IMAGE_PATH = "/og-image.jpg";
