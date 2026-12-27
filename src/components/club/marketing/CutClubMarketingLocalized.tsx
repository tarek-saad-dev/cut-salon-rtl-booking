"use client";

import { useLanguage } from "@/context/LanguageContext";
import CutClubMarketing from "./CutClubMarketing";

export default function CutClubMarketingLocalized() {
  const { lang } = useLanguage();
  return <CutClubMarketing locale={lang} />;
}
