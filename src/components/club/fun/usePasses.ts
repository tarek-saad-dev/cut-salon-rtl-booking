"use client";
import { useCallback, useEffect, useState } from "react";
import { passesResponse, type PassesView } from "@/lib/club/passesContract";

const empty: PassesView = { ok: true, enabled: false, canRequest: false, offers: [], mine: [] };

export function usePasses() {
  const [view, setView] = useState<PassesView | null>(null);
  const load = useCallback(() => {
    fetch("/api/club/passes", { credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { const p = passesResponse.safeParse(d); setView(p.success ? p.data : empty); })
      .catch(() => setView(empty));
  }, []);
  useEffect(() => { load(); }, [load]);
  return { view, reload: load };
}

/** One row for the CUT CLUB home: the card in use, or what CUT PASS is. Hidden when off or empty. */
export function usePassesSummary(view: PassesView | null, t: (ar: string, en: string) => string): string | null {
  if (!view?.enabled || (!view.offers.length && !view.mine.length)) return null;
  const live = view.mine.find((p) => p.status === "ACTIVE");
  if (live) return t(`فاضلك ${live.visitsLeft} زيارة في ${live.nameAr}`, `${live.visitsLeft} visits left on ${live.nameAr}`);
  if (view.offers.some((o) => o.requestId)) return t("كارتك مستني تدفعه في الفرع", "Your card is waiting for you to pay at the branch");
  return t("ادفع زياراتك مرة واحدة وخد هدايا", "Pay for your visits once and get gifts");
}
