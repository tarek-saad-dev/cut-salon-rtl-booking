"use client";
import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { useOptionalLanguage } from "@/context/LanguageContext";
import { ORDER_STATUS_LABELS, PICKUP_STEPS, type OrderView } from "@/lib/store/orderContract";
import { formatEgp } from "@/lib/store/storeSearch";
import { branchName, type Lang } from "./storeUi";

export default function OrderStatus({ order, token, storeHref, demo }: { order: OrderView; token: string; storeHref: string; demo?: boolean }) {
  const lang: Lang = useOptionalLanguage()?.lang === "en" ? "en" : "ar";
  const ar = lang === "ar";
  const [status, setStatus] = useState(order.status);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const label = (s: string) => ORDER_STATUS_LABELS[s]?.[lang] ?? s;
  const at = PICKUP_STEPS.indexOf(status as (typeof PICKUP_STEPS)[number]);
  const cancelled = status === "CANCELLED";

  async function cancel() {
    if (!window.confirm(ar ? "متأكد إنك عايز تلغي الطلب؟" : "Cancel this order?")) return;
    if (demo) { setStatus("CANCELLED"); return; }
    setBusy(true); setErr(null);
    try {
      const r = await fetch(`/api/store/orders/${token}`, { method: "DELETE", credentials: "same-origin" });
      if (r.ok) setStatus("CANCELLED");
      else setErr(ar ? "الطلب اتأكد خلاص. كلّم الفرع لو عايز تلغيه." : "The order is already confirmed. Call the branch to cancel.");
    } finally { setBusy(false); }
  }

  return (
    <main dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-cut-black px-5 pb-16 pt-8 font-ui text-cut-ivory md:px-10">
      <div className="mx-auto max-w-2xl">
        <p className="font-brand text-sm tracking-[0.3em] text-cut-warm-beige">CUT STORE</p>
        <h1 className="mt-2 text-3xl font-black">{cancelled ? label("CANCELLED") : ar ? "طلبك وصلنا" : "We got your order"}</h1>
        <p className="mt-2 text-cut-ivory/85">{ar ? "رقم الطلب" : "Order"} <bdi className="font-black text-cut-ivory">{order.orderNumber}</bdi>{order.branchId ? ` · ${branchName(String(order.branchId), lang)}` : ""}</p>
        {!cancelled ? (
          <ol className="mt-6 space-y-3">
            {PICKUP_STEPS.map((s, i) => (
              <li key={s} className="flex items-center gap-3">
                <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-black ${i <= at ? "bg-cut-gold text-cut-black" : "border border-cut-ivory/30 text-cut-ivory/80"}`}>{i <= at ? <Check className="h-4 w-4" /> : i + 1}</span>
                <span className={i <= at ? "font-black" : "text-cut-ivory/80"}>{label(s)}</span>
              </li>
            ))}
          </ol>
        ) : null}
        <section className="mt-6 rounded-2xl border border-cut-ivory/10 bg-cut-espresso p-4">
          <ul className="space-y-2">
            {order.lines.map((l, i) => <li key={i} className="flex justify-between gap-3"><span>{l.nameAr} × {l.qty}</span><span className="shrink-0 whitespace-nowrap font-bold">{formatEgp(l.lineTotal, lang)}</span></li>)}
          </ul>
          <div className="mt-3 flex justify-between border-t border-cut-ivory/10 pt-3 text-lg font-black"><span>{ar ? "الإجمالي" : "Total"}</span><span>{formatEgp(order.grandTotal, lang)}</span></div>
          <p className="mt-2 text-sm text-cut-ivory/85">{ar ? "الدفع في الفرع وقت الاستلام." : "Pay at the branch when you collect."}</p>
          <p className="mt-1 text-sm text-cut-ivory/85">{ar ? "لو رقمك مسجّل في CUT CLUB، هتاخد كوينز على الطلب لما تدفع." : "If your number is in CUT CLUB, the order earns coins when you pay."}</p>
        </section>
        <p className="mt-4 text-sm text-cut-ivory/85">{ar ? "احفظ اللينك ده عشان تتابع طلبك منه." : "Keep this link to follow your order."}</p>
        {err ? <p role="alert" className="mt-3 rounded-xl bg-cut-burgundy px-4 py-3 font-bold">{err}</p> : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={storeHref} className="rounded-full bg-cut-ivory px-5 py-2.5 font-black text-cut-black">{ar ? "ارجع للمتجر" : "Back to the store"}</Link>
          {status === "PLACED" ? <button type="button" disabled={busy} onClick={cancel} className="rounded-full border border-cut-ivory/30 px-5 py-2.5 font-bold">{ar ? "الغي الطلب" : "Cancel order"}</button> : null}
        </div>
      </div>
    </main>
  );
}
