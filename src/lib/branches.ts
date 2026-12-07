export const branches = {
  gleem: {
    path: "/branches/gleem",
    name: "جليم – سابا باشا",
    englishName: "CUT Salon Gleem",
    title: "CUT Salon جليم – سابا باشا | حلاق جليم بالإسكندرية",
    description: "تعرّف على فرع CUT Salon جليم – سابا باشا بالإسكندرية: الموقع على الخريطة، قص الشعر والعناية باللحية، الأسعار وخطوات اختيار الفرع للحجز.",
    address: "شارع ممدوح عبد الرازق، أمام نادي التجاريين، جليم – سابا باشا، الإسكندرية",
    addressEn: "Mamdouh Abdel Razek St., in front of El Tegareyeen Club, Gleem – Saba Pasha, Alexandria, Egypt",
    street: "Mamdouh Abdel Razek St., in front of El Tegareyeen Club, Gleem – Saba Pasha",
    telephone: "+2035861483", phoneDisplay: "+20 3 586 1483",
    latitude: 31.2399378, longitude: 29.9560969,
    hours: [{ days: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"], opens: "11:30", closes: "02:00" }, { days: ["Friday"], opens: "11:30", closes: "01:00" }],
    hoursAr: "السبت–الخميس: ١١:٣٠ صباحًا–٢:٠٠ صباح اليوم التالي؛ الجمعة: ١١:٣٠ صباحًا–١:٠٠ صباح اليوم التالي",
    hoursEn: "Sat–Thu: 11:30 am–2:00 am the next day; Fri: 11:30 am–1:00 am the next day",
    code: "GLEEM",
    entityId: "/#gleem",
    map: "https://share.google/F4o7oOQVs3EJSgxaw",
    intro: "لو بتدور على حلاق في جليم، تعرّف على فرع CUT Salon جليم – سابا باشا في الإسكندرية. خطّط لزيارتك لقص الشعر أو العناية باللحية، وراجع الأسعار قبل اختيار موعدك.",
    visit: "فرعنا في جليم – سابا باشا، الإسكندرية، مصر. افتح رابط خريطة الفرع لتحديد وجهتك، ولأي استفسار عن الوصول تواصل مع رقم CUT المركزي قبل الزيارة.",
    booking: "لزيارة فرع جليم – سابا باشا، افتح الحجز واختر فرع جليم، ثم الخدمة والحلاق والموعد المناسب من الخيارات المتاحة. تأكد من اسم الفرع عند مراجعة حجزك.",
  },
  campCaesar: {
    path: "/branches/camp-caesar",
    name: "كامب شيزار",
    englishName: "CUT Salon Camp Caesar",
    title: "CUT Salon كامب شيزار | حلاق كامب شيزار بالإسكندرية",
    description: "خطّط لزيارتك إلى CUT Salon كامب شيزار بالإسكندرية: خريطة الفرع، خدمات الشعر واللحية، رابط الأسعار والحجز والتواصل المركزي للاستفسار عن الوصول.",
    address: "شارع فرح، متفرع من طريق الجيش، كامب شيزار، الإسكندرية",
    addressEn: "Farah St., off El Geish Rd., Camp Caesar, Alexandria, Egypt",
    street: "Farah St., off El Geish Rd., Camp Caesar",
    telephone: "+201012126899", phoneDisplay: "+20 101 212 6899",
    latitude: 31.213203, longitude: 29.9188414,
    hours: [{ days: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "13:00", closes: "00:00" }],
    hoursAr: "يوميًا: ١:٠٠ ظهرًا–١٢:٠٠ منتصف الليل",
    hoursEn: "Daily: 1:00 pm–12:00 midnight",
    code: "CAMP_CAESAR",
    entityId: "/#camp-caesar",
    map: "https://maps.app.goo.gl/217r3pLutcKFAW2x7",
    intro: "فرع CUT Salon كامب شيزار هو أحد فرعينا في الإسكندرية. إذا كنت تبحث عن حلاق في كامب شيزار لقص الشعر أو ترتيب اللحية، ابدأ بمراجعة الخدمات والأسعار ثم اختر هذا الفرع داخل الحجز.",
    visit: "فرعنا في كامب شيزار، الإسكندرية. استخدم خريطة كامب شيزار المرتبطة هنا للوصول إلى الفرع المقصود؛ ولأي استفسار عن الوصول، راسل رقم CUT المركزي.",
    booking: "اختَر كامب شيزار داخل صفحة الحجز قبل متابعة الخدمة والموعد، خصوصًا إذا كنت تقارن بين فرعينا. راجع الفرع المختار في تفاصيل الحجز حتى تكون زيارتك في المكان الذي تقصده.",
  },
} as const;

export type Branch = (typeof branches)[keyof typeof branches];


export const publicContact = { telephone: "+201012126899", display: "+20 101 212 6899", whatsapp: "https://wa.me/201012126899" } as const;
