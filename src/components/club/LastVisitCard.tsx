"use client";
import { useEffect, useState } from "react";
import { Check, ShoppingBag, Sparkles } from "lucide-react";
import { lastVisitResponse, type LastVisit, type StoreProduct } from "@/lib/store/storeContract";
import { addToCart } from "@/lib/store/storeCart";

const egp = (n: number) => `${new Intl.NumberFormat("ar-EG-u-nu-latn").format(Math.round(n))} ج`;
const dateAr = (iso: string) => {
  const d = new Date(`${iso}T12:00:00Z`);
  return Number.isFinite(d.getTime()) ? d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", timeZone: "Africa/Cairo" }) : "";
};

/**
 * «آخر زيارة» in CUT CLUB (owner 2026-12-29): the branch, the barber, the store products the barber
 * used on you with one tap to add each to the cart, the barber's tip, and the products you asked to
 * try next time. Shows nothing until the barber records something, or for a guest.
 */
export default function LastVisitCard() {
  const [visit, setVisit] = useState<LastVisit | null>(null);
  const [added, setAdded] = useState<number[]>([]);
  useEffect(() => {
    let live = true;
    fetch("/api/club/store/last-visit", { credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { const p = lastVisitResponse.safeParse(d); if (live && p.success) setVisit(p.data.visit); })
      .catch(() => undefined);
    return () => { live = false; };
  }, []);
  if (!visit || (!visit.products.length && !visit.tipAr && !visit.trials.length)) return null;

  const add = (p: StoreProduct) => {
    const v = p.variants.find((x) => x.availableTotal > 0) ?? p.variants.find((x) => x.isDefault) ?? p.variants[0];
    addToCart({ variantId: v.variantId, qty: 1, slug: p.slug }, v.maxPerOrder);
    setAdded((a) => [...a, p.productId]);
  };
  const where = [visit.branchName ? `فرع ${visit.branchName}` : null, visit.barberName ? `مع ${visit.barberName}` : null].filter(Boolean).join(" · ");

  return (
    <section className="rounded-[24px] bg-[#1d1319] p-4 text-[#fff6ea]" data-testid="club-last-visit">
      {visit.invId > 0 && (
        <>
          <p className="text-[18px] font-black">آخر زيارة ليك{visit.visitDate ? ` · ${dateAr(visit.visitDate)}` : ""}</p>
          {where && <p className="mt-0.5 text-[14px] text-[#d8c0ad]">{where}</p>}
          {visit.services.length > 0 && <p className="mt-0.5 text-[14px] text-[#d8c0ad]">{visit.services.join("، ")}</p>}
        </>
      )}
      {visit.products.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-[15px] font-black">المنتجات اللي حلاقك استخدمها معاك</p>
          {visit.products.map((p) => {
            const done = added.includes(p.productId);
            return (
              <div key={p.productId} className="flex items-center gap-3 rounded-2xl bg-white/[.04] p-2.5">
                <a href={`/store/${p.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#16110f]">
                    {p.imageUrl ? <img src={p.imageUrl} alt="" className="h-full w-full object-contain p-1.5" /> : <ShoppingBag className="h-6 w-6 text-[#d8c0ad]" aria-hidden />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-bold">{p.titleAr}</span>
                    {p.fromPrice != null && <span className="block text-[14px] text-[#d8c0ad]">{egp(p.fromPrice)}</span>}
                  </span>
                </a>
                {p.inStock ? (
                  <button type="button" onClick={() => add(p)} disabled={done}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-[#f5c451] px-3 text-[14px] font-black text-[#1a1206] disabled:bg-[#2f6b45] disabled:text-[#eafff0]">
                    {done ? <><Check className="h-4 w-4" aria-hidden />اتضاف</> : "ضيف للسلة"}
                  </button>
                ) : <span className="shrink-0 text-[13px] font-bold text-[#d8c0ad]">خلص</span>}
              </div>
            );
          })}
          {added.length > 0 && <a href="/store/cart" className="inline-flex min-h-11 items-center text-[14px] font-black text-[#f5c451] underline underline-offset-4">روح للسلة</a>}
        </div>
      )}
      {visit.tipAr && (
        <div className="mt-3 rounded-2xl bg-white/[.04] p-3">
          <p className="text-[14px] font-black text-[#f3dcc6]">نصيحة حلاقك</p>
          <p className="mt-1 text-[15px] leading-7">{visit.tipAr}</p>
        </div>
      )}
      {visit.trials.length > 0 && (
        <div className="mt-3">
          <p className="flex items-center gap-1.5 text-[14px] font-black text-[#f3dcc6]"><Sparkles className="h-4 w-4" aria-hidden />هتجرّبه في زيارتك الجاية</p>
          <p className="mt-1 text-[14px] text-[#d8c0ad]">{visit.trials.map((t) => t.product.titleAr).join("، ")}</p>
        </div>
      )}
    </section>
  );
}
