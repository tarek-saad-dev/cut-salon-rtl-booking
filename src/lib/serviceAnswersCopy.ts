type Language = "ar" | "en";
type Topic = "protein" | "groom";
type Copy = { heading: string; questions: readonly (readonly [string, string])[]; locations: string; locationNote: string; prices: string; contact: string };
export const serviceAnswersCopy: Record<Language, Record<Topic, Copy>> = {
  ar: {
    protein: {
      heading: "أسئلة عن بروتين الشعر للرجال",
      questions: [
        ["فين أعمل بروتين شعر رجالي في الإسكندرية؟", "CUT SALON لديه فرعان في جليم – سابا باشا وكامب شيزار. راجع خدمات البروتين والأسعار المعروضة أعلاه، وتأكد من توافر الخدمة في الفرع والموعد قبل الزيارة."],
        ["سعر جلسة البروتين للرجال كام؟", "الأسعار الحالية لكل خدمة متاحة تظهر بالجنيه المصري في القائمة أعلاه من كتالوج الصالون. اسأل الفريق عن السعر النهائي حسب طول الشعر وحالته وما تشمله الجلسة. لو القائمة غير متاحة، تواصل معنا بدل الاعتماد على عرض منتهي."],
        ["هل البروتين مناسب للشعر القصير أو المجعد؟", "تختلف الملاءمة والنتيجة حسب طبيعة الشعر وحالته وطريقة الاستخدام والمنتج. ناقش رغبتك في تقليل الهيشان أو تغيير شكل الشعر مع الحلاق قبل اختيار الخدمة."],
        ["هل المنتج خالٍ من الفورمالدهيد؟", "التحقق من هذا الادعاء ومكونات المنتج ما زال معلقًا لحين مراجعة ملصق الشركة المصنعة أو صحيفة بيانات السلامة. اسأل الفريق عن المنتج المستخدم قبل الحجز."],
        ["هل الغسيل والسيشوار داخل سعر الجلسة؟", "راجع تفاصيل الخدمة مع الفريق قبل الحجز لتأكيد ما يشمله السعر، ومدة الجلسة وأي خدمات إضافية."],
        ["إيه اللي أسأل عنه قبل وبعد الجلسة؟", "اطلب معرفة المنتج ومكوناته وتعليمات استخدامه، واذكر أي حساسية أو تهيج سابق. اسأل عن تعليمات الغسل والحرارة والعناية بعد الجلسة. لا نفترض نتيجة أو مدة ثابتة لكل أنواع الشعر."],
      ],
      locations: "فروع CUT SALON في الإسكندرية",
      locationNote: "اختار الفرع المناسب للوصول إليه، وتأكد من توفر جلسة البروتين قبل الحجز.",
      prices: "كل الخدمات والأسعار",
      contact: "استفسر عن جلسة البروتين على واتساب",
    },
    groom: {
      heading: "أسئلة عن باقات حلاقة وتجهيز العريس",
      questions: [
        ["فين أحجز تجهيز عريس في الإسكندرية؟", "CUT SALON لديه فرعان في جليم – سابا باشا وكامب شيزار. راجع باقات العريس الحالية أعلاه وتأكد من الفرع المتاح والوقت المناسب قبل تثبيت الحجز."],
        ["باقة العريس بكام وبتشمل إيه؟", "كل باقة متاحة تعرض سعرها بالجنيه المصري والخدمات الأساسية. راجع مكونات الباقة بدل افتراض وجود خدمة بعينها، واستخدم تخصيص الباقة لمعرفة الإضافات المتاحة والسعر النهائي."],
        ["إزاي أخطط لتجهيز يوم الفرح؟", "حدد موعد المناسبة والخدمات التي تحتاجها، واتفق مع الفريق على مدة التجهيز وتوقيت الحضور. احجز قبل المناسبة بوقت مناسب حسب المواعيد المتاحة."],
        ["هل ممكن تجهيز العريس في مكان الفرح؟", "تواصل مع الفريق للاستفسار عن التوافر والتكلفة حسب المكان والموعد والخدمات المطلوبة. تجهيز خارج الفرع يحتاج اتفاقًا مسبقًا ولا يشمله السعر المعروض تلقائيًا."],
        ["هل ينفع أحجز لأصحابي معايا؟", "اسأل الفريق عن مواعيد كل فرد والخدمات المطلوبة وإمكانية تنسيق الزيارات قبل المناسبة. لا تفترض أن باقة فرد واحد تشمل المجموعة."],
      ],
      locations: "اختار فرع CUT SALON المناسب",
      locationNote: "راجع موقع كل فرع وخطط للموعد مع الفريق.",
      prices: "تخصيص الباقة والأسعار",
      contact: "استفسر عن تجهيز العريس على واتساب",
    },
  },
  en: {
    protein: {
      heading: "Men’s hair protein: questions before booking",
      questions: [
        ["Where can men book hair protein in Alexandria, Egypt?", "CUT SALON has locations in Gleem – Saba Pasha and Camp Caesar. Review the current protein services and prices above, and confirm availability at your chosen branch before visiting."],
        ["How much does men’s hair protein cost?", "Available service prices above are in Egyptian pounds, from the salon catalog. Confirm the final quote for your hair length, condition and included services with the team. If prices cannot be loaded, ask us rather than relying on an expired promotion."],
        ["Is hair protein suitable for short or curly hair?", "Suitability and results depend on the hair condition, product and method. Discuss whether your goal is less frizz or a change in texture with your barber before selecting a service."],
        ["Is the product formaldehyde-free?", "Verification of this claim and the ingredients is pending review of the manufacturer’s label or safety data sheet. Ask the team which product will be used before booking."],
        ["Are washing and blow-drying included?", "Ask the team to confirm what the listed service covers, its duration and the price of any extras before booking."],
        ["What should I ask before and after treatment?", "Ask about the product, ingredients and instructions, and disclose prior sensitivity or irritation. Confirm washing, heat and aftercare guidance. Results and duration vary."],
      ],
      locations: "CUT SALON locations in Alexandria",
      locationNote: "Choose a location and confirm protein service availability before booking.",
      prices: "All services and prices",
      contact: "Ask about hair protein on WhatsApp",
    },
    groom: {
      heading: "Groom haircut and wedding preparation questions",
      questions: [
        ["Where can I book groom preparation in Alexandria, Egypt?", "CUT SALON has locations in Gleem – Saba Pasha and Camp Caesar. Review the current groom packages above and confirm branch and appointment availability before booking."],
        ["What is included in a groom package and how much does it cost?", "Each available package shows its price in Egyptian pounds and the core services. Review the listed inclusions and customize available extras to confirm your final price."],
        ["How should I plan my appointment before the wedding?", "Share your wedding date and the services you need with the team. Confirm the preparation time and choose an available appointment with enough time before the event."],
        ["Can the groom be prepared at the wedding venue?", "Ask the team about off-site availability and pricing for your venue, date and services. Off-site arrangements require prior agreement and are not automatically included in the displayed package."],
        ["Can friends book appointments together?", "Ask about each person's services and available appointments. A package for one person does not automatically cover a group."],
      ],
      locations: "Choose your CUT SALON location",
      locationNote: "Review the branch locations and confirm your schedule with the team.",
      prices: "Customize your package and view prices",
      contact: "Ask about groom preparation on WhatsApp",
    },
  },
};

