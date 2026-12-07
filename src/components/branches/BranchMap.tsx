"use client";

import { useState } from "react";
import type { Branch } from "@/lib/branches";

export default function BranchMap({ branch, locale }: { branch: Branch; locale: "ar" | "en" }) {
  const [shown, setShown] = useState(false);
  // Existing authoritative directions anchors stay available. Never render
  // an independent coordinate-based embed until its destination is verified.
  if (!branch.mapCoordinatesVerified) return null;
  const title = locale === "ar" ? `خريطة فرع ${branch.name}` : `Map of ${branch.englishName}`;
  return <div className="mt-5">
    {!shown ? <button type="button" onClick={() => setShown(true)} className="rounded-lg border border-cut-bronze/40 px-5 py-3 text-cut-warm-beige focus-visible:outline focus-visible:outline-2">{locale === "ar" ? "عرض الخريطة" : "Show map"}</button> :
      <iframe title={title} src={`https://maps.google.com/maps?q=${branch.latitude},${branch.longitude}&z=16&output=embed`} referrerPolicy="no-referrer" loading="lazy" className="h-72 w-full rounded-lg border-0 md:h-96" />}
  </div>;
}
