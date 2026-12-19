"use client";

import { useEffect, useState } from "react";
import { isOpenAt } from "@/lib/openingStatus";
import type { Branch } from "@/lib/branches";

/** Live open/closed label. Renders nothing on the server so cached HTML never shows a stale status. */
export default function OpenStatus({ branch, lang, className }: { branch: Branch; lang: "ar" | "en"; className?: string }) {
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    const update = () => setOpen(isOpenAt(branch.openingHours));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [branch]);
  if (open === null) return null;
  const label = open ? (lang === "ar" ? "مفتوح الآن" : "Open now") : (lang === "ar" ? "مقفول دلوقتي" : "Closed now");
  return <span className={className} data-open={open ? "true" : "false"}>{label}</span>;
}
