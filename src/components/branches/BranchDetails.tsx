import { type Branch, publicContact } from "@/lib/branches";

export default function BranchDetails({ branch, locale }: { branch: Branch; locale: "ar" | "en" }) {
  return <div className="space-y-2 leading-relaxed">
    <address className="not-italic" lang="ar" dir="rtl">{branch.address}</address>
    <address className="not-italic" lang="en" dir="ltr">{branch.addressEn}</address>
    <p>{locale === "ar" ? branch.hoursAr : branch.hoursEn}</p>
    <p>{locale === "ar" ? "هاتف الفرع: " : "Branch phone: "}<a href={`tel:${branch.telephone}`}><bdi>{branch.phoneDisplay}</bdi></a></p>
    <p><a href={publicContact.whatsapp}>{locale === "ar" ? "واتساب CUT المركزي" : "Central CUT WhatsApp"}</a></p>
  </div>;
}
