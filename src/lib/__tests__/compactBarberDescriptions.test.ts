import { describe, expect, it } from "vitest";
import { bookingBarberRoleLine, barberSpecialty } from "../barberSpecialties";

const roster = [
  [
    {
      "nameAr": "كريم",
      "nameEn": "Kareem"
    },
    "فيد وقصات عصرية دقيقة",
    "Precision fades & modern cuts"
  ],
  [
    {
      "nameAr": "عمر",
      "nameEn": "Omar"
    },
    "قصات احترافية واهتمام بالعميل",
    "Professional cuts & care"
  ],
  [
    {
      "nameAr": "محمد",
      "nameEn": "Mohamed"
    },
    "حلاق محترف في قصات الشعر",
    "Professional haircuts"
  ],
  [
    {
      "nameAr": "احمد",
      "nameEn": "Ahmed"
    },
    "حلاق محترف في قصات الشعر",
    "Professional haircuts"
  ],
  [
    {
      "nameAr": "زياد",
      "nameEn": "Ziad"
    },
    "تيبر فيد وقصات حسب ستايلك",
    "Taper fades & tailored cuts"
  ],
  [
    {
      "nameAr": "محمد.شعبان",
      "nameEn": "M.shaban"
    },
    "قصات بصبر واهتمام بالتفاصيل",
    "Patient, detail-focused cuts"
  ],
  [
    {
      "nameAr": "يوسف",
      "nameEn": "yousef"
    },
    "تيبر فيد وتنسيق اللحية",
    "Taper fades & beard shaping"
  ]
] as const;

describe("compact bilingual booking barber descriptions", () => {
  it.each(roster)("shows a concise localized description for %j", (barber, ar, en) => {
    expect(bookingBarberRoleLine({ ...barber, job: "حلاق محترف" }, "ar")).toBe(ar);
    expect(bookingBarberRoleLine({ ...barber, job: "حلاق محترف" }, "en")).toBe(en);
    expect(ar.length).toBeLessThanOrEqual(30);
    expect(en.length).toBeLessThanOrEqual(30);
  });
  it("recognizes the exact existing English spelling independently", () => {
    expect(bookingBarberRoleLine({ nameEn: "M.shaban" }, "en")).toBe("Patient, detail-focused cuts");
    expect(bookingBarberRoleLine({ nameEn: "Mohamed" }, "en")).toBe("Professional haircuts");
    expect(bookingBarberRoleLine({ nameEn: "Other Mohamed" }, "en")).toBe("Professional haircuts");
    expect(barberSpecialty({ nameAr: "محمد شعبان" }, "ar")).toContain("صبور");
    expect(barberSpecialty({ nameEn: "Ziad" }, "en")).toBeNull();
  });
  it("uses the localized compact default for unknown barbers even when the job is in the wrong language", () => {
    expect(bookingBarberRoleLine({ name: "Unknown", job: "حلاق محترف" }, "en")).toBe("Professional haircuts");
    expect(bookingBarberRoleLine({ name: "Unknown", job: "Professional barber" }, "ar")).toBe("حلاق محترف في قصات الشعر");
  });
});
