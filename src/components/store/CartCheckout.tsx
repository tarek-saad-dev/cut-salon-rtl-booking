"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarCheck, Minus, Plus, Store, Trash2 } from "lucide-react";
import { useOptionalLanguage } from "@/context/LanguageContext";
import type { StoreProduct } from "@/lib/store/storeContract";
import { formatEgp } from "@/lib/store/storeSearch";
import { readCart, writeCart, type CartLine } from "@/lib/store/storeCart";
import { CHECKOUT_ERRORS } from "@/lib/store/orderContract";
import { branchName, pick, type Lang } from "./storeUi";

export type PickupBooking = { code: string; branchId: number; label: string };

const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 40);

export default function CartCheckout({ products, branchIds, bookings, demo, storeHref }: {
  products: StoreProduct[]; branchIds: number[]; bookings: PickupBooking[]; demo?: boolean; storeHref: string;
}) {
  const lang: Lang = useOptionalLanguage()?.lang === "en" ? "en" : "ar";
  const ar = lang === "ar";
  const router = useRouter();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"branch" | "booking">(bookings.length ? "booking" : "branch");
  const [branchId, setBranchId] = useState(branchIds[0]);
  const [bookingCode, setBookingCode] = useState(bookings[0]?.code ?? "");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [key] = useState(newKey);

  useEffect(() => { setLines(readCart()); setReady(true); }, []);
  const save = (next: CartLine[]) => { setLines(next); writeCart(next); };

  const byVariant = useMemo(() => {
    const m = new Map<number, { p: StoreProduct; v: StoreProduct["variants"][number] }>();
    for (const p of products) for (const v of p.variants) m.set(v.variantId, { p, v });
    return m;
  }, [products]);
  const rows = lines.map((l) => ({ l, hit: byVariant.get(l.variantId) })).filter((r) => r.hit);
  const missing = lines.length - rows.length;
  const pickupBranch = mode === "booking" ? bookings.find((b) => b.code === bookingCode)?.branchId ?? branchId : branchId;
  const subtotal = rows.reduce((s, r) => s + r.hit!.v.price * r.l.qty, 0);
  const short = rows.filter((r) => (r.hit!.v.availableByBranch[String(pickupBranch)] ?? 0) < r.l.qty);
  const Back = ar ? ArrowRight : ArrowLeft;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!rows.length || short.length) return;
    if (demo) { save([]); router.push("/store/preview?view=order"); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/store/orders", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
        body: JSON.stringify({
          idempotencyKey: key, customerName: name.trim(), customerPhone: phone.trim(),
          fulfillmentType: mode === "booking" ? "PICKUP_WITH_BOOKING" : "PICKUP_BRANCH", branchId: pickupBranch,
          bookingCode: mode === "booking" ? bookingCode : null, paymentMethod: "PAY_AT_BRANCH", note: note.trim() || null,
          lines: rows.map((r) => ({ variantId: r.l.variantId, qty: r.l.qty })),
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; code?: string; token?: string } | null;
      if (!res.ok || !data?.ok || !data.token) {
        setError(CHECKOUT_ERRORS[data?.code ?? ""] ?? (ar ? "الطلب ماتسجلش. جرّب تاني بعد شوية." : "The order didn't go through. Try again shortly."));
        return;
      }
      save([]);
      router.push(`/store/order/${data.token}`);
    } catch {
      setError(ar ? "مفيش اتصال. اتأكد من النت وجرّب تاني." : "No connection. Check your internet and try again.");
    } finally { setBusy(false); }
  }

  if (!ready) return <main className="min-h-screen bg-cut-black" />;
  return (
    <main dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-cut-black px-5 pb-16 pt-6 font-ui text-cut-ivory md:px-10">
      <div className="mx-auto max-w-3xl">
        <Link href={storeHref} className="inline-flex items-center gap-2 text-sm font-bold hover:text-cut-gold"><Back className="h-4 w-4" />{ar ? "كمّل تسوق" : "Keep shopping"}</Link>
        <h1 className="mt-4 text-3xl font-black">{ar ? "السلة" : "Cart"}</h1>
        {missing > 0 ? <p className="mt-3 rounded-xl bg-cut-burgundy px-4 py-3 text-sm font-bold">{ar ? `شيلنا ${missing} منتج مبقاش متاح.` : `${missing} item is no longer available.`}</p> : null}
        {!rows.length ? (
          <div className="mt-6 rounded-2xl border border-cut-ivory/15 bg-cut-espresso p-8 text-center">
            <p className="text-lg font-bold">{ar ? "السلة فاضية" : "Your cart is empty"}</p>
            <Link href={storeHref} className="mt-4 inline-block rounded-full bg-cut-gold px-5 py-2.5 font-black text-cut-black">{ar ? "روح للمتجر" : "Go to the store"}</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-6">
            <ul className="divide-y divide-cut-ivory/10 rounded-2xl border border-cut-ivory/10 bg-cut-espresso">
              {rows.map(({ l, hit }) => {
                const { p, v } = hit!;
                const here = v.availableByBranch[String(pickupBranch)] ?? 0;
                const set = (qty: number) => save(lines.map((x) => (x.variantId === l.variantId ? { ...x, qty } : x)));
                return (
                  <li key={l.variantId} className="flex gap-3 p-3.5">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#16110f]">
                      {p.imageUrl ? <img src={p.imageUrl} alt="" className="h-full w-full object-contain p-1.5" /> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-bold leading-snug">{pick(lang, p.titleAr, p.titleEn)}</p>
                      {pick(lang, v.sizeLabelAr, v.sizeLabelEn) ? <p className="text-sm text-cut-ivory/80">{pick(lang, v.sizeLabelAr, v.sizeLabelEn)}</p> : null}
                      <p className="mt-1 font-black">{formatEgp(v.price * l.qty, lang)}</p>
                      {here < l.qty ? <p className="mt-1 text-sm font-bold text-[#ffb4a8]">{here ? (ar ? `متاح ${here} بس في ${branchName(String(pickupBranch), lang)}` : `Only ${here} at this branch`) : (ar ? `مش متوفر في ${branchName(String(pickupBranch), lang)}` : "Not at this branch")}</p> : null}
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex h-10 items-center rounded-lg border border-cut-ivory/25">
                          <button type="button" aria-label={ar ? "قلّل" : "Less"} onClick={() => set(Math.max(1, l.qty - 1))} className="flex h-10 w-10 items-center justify-center"><Minus className="h-4 w-4" /></button>
                          <span className="w-7 text-center font-black">{l.qty}</span>
                          <button type="button" aria-label={ar ? "زوّد" : "More"} onClick={() => set(Math.min(v.maxPerOrder, l.qty + 1))} disabled={l.qty >= v.maxPerOrder} className="flex h-10 w-10 items-center justify-center"><Plus className="h-4 w-4" /></button>
                        </div>
                        <button type="button" aria-label={ar ? "شيل" : "Remove"} onClick={() => save(lines.filter((x) => x.variantId !== l.variantId))} className="flex h-10 w-10 items-center justify-center rounded-lg text-cut-ivory/85 hover:bg-cut-ivory/10"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <fieldset className="space-y-3">
              <legend className="mb-2 text-lg font-black">{ar ? "هتستلم إزاي؟" : "How will you collect it?"}</legend>
              {bookings.length ? (
                <label className={`flex cursor-pointer gap-3 rounded-2xl border p-4 ${mode === "booking" ? "border-cut-gold bg-cut-gold/10" : "border-cut-ivory/20"}`}>
                  <input type="radio" name="mode" className="mt-1 accent-[#D4AF37]" checked={mode === "booking"} onChange={() => setMode("booking")} />
                  <span className="flex-1">
                    <span className="flex items-center gap-2 font-black"><CalendarCheck className="h-5 w-5" />{ar ? "مع حجزك الجاي" : "With your next booking"}</span>
                    <span className="mt-1 block text-sm text-cut-ivory/85">{ar ? "نجهزه قبل ما توصل، وتدفع مع الحلاقة." : "Ready when you arrive; pay with your visit."}</span>
                    {mode === "booking" ? (
                      <select value={bookingCode} onChange={(e) => setBookingCode(e.target.value)} className="mt-3 h-11 w-full rounded-xl border border-cut-ivory/25 bg-cut-black px-3 text-cut-ivory">
                        {bookings.map((b) => <option key={b.code} value={b.code}>{b.label} · {branchName(String(b.branchId), lang)}</option>)}
                      </select>
                    ) : null}
                  </span>
                </label>
              ) : null}
              <label className={`flex cursor-pointer gap-3 rounded-2xl border p-4 ${mode === "branch" ? "border-cut-gold bg-cut-gold/10" : "border-cut-ivory/20"}`}>
                <input type="radio" name="mode" className="mt-1 accent-[#D4AF37]" checked={mode === "branch"} onChange={() => setMode("branch")} />
                <span className="flex-1">
                  <span className="flex items-center gap-2 font-black"><Store className="h-5 w-5" />{ar ? "استلام من الفرع" : "Pick up at a branch"}</span>
                  <span className="mt-1 block text-sm text-cut-ivory/85">{ar ? "من غير مصاريف، وتدفع وانت بتستلم." : "No fee; pay when you collect."}</span>
                  {mode === "branch" ? (
                    <span className="mt-3 flex flex-wrap gap-2">
                      {branchIds.map((b) => (
                        <button key={b} type="button" aria-pressed={branchId === b} onClick={() => setBranchId(b)}
                          className={`rounded-full px-4 py-2 text-sm font-bold ${branchId === b ? "bg-cut-ivory text-cut-black" : "border border-cut-ivory/25"}`}>{branchName(String(b), lang)}</button>
                      ))}
                    </span>
                  ) : null}
                </span>
              </label>
              <p className="text-sm text-cut-ivory/80">{ar ? "التوصيل للبيت قريب." : "Home delivery is coming soon."}</p>
            </fieldset>

            <fieldset className="grid gap-3">
              <legend className="mb-2 text-lg font-black">{ar ? "بياناتك" : "Your details"}</legend>
              <label className="grid gap-1.5 text-sm font-bold">{ar ? "الاسم" : "Name"}
                <input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="h-12 rounded-xl border border-cut-ivory/25 bg-cut-espresso px-4 text-base font-normal text-cut-ivory focus:border-cut-gold focus:outline-none" />
              </label>
              <label className="grid gap-1.5 text-sm font-bold">{ar ? "رقم الموبايل" : "Mobile"}
                <input required inputMode="tel" dir="ltr" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="01xxxxxxxxx" className="h-12 rounded-xl border border-cut-ivory/25 bg-cut-espresso px-4 text-base font-normal text-cut-ivory placeholder:text-cut-ivory/60 focus:border-cut-gold focus:outline-none" />
              </label>
              <label className="grid gap-1.5 text-sm font-bold">{ar ? "ملاحظة (اختياري)" : "Note (optional)"}
                <textarea maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="rounded-xl border border-cut-ivory/25 bg-cut-espresso px-4 py-3 text-base font-normal text-cut-ivory focus:border-cut-gold focus:outline-none" />
              </label>
            </fieldset>

            <section className="rounded-2xl border border-cut-ivory/10 bg-cut-espresso p-4">
              <div className="flex justify-between py-1"><span>{ar ? "المنتجات" : "Items"}</span><span className="font-bold">{formatEgp(subtotal, lang)}</span></div>
              <div className="flex justify-between py-1"><span>{ar ? "الاستلام" : "Pickup"}</span><span className="font-bold">{ar ? "مجانًا" : "Free"}</span></div>
              <div className="mt-2 flex justify-between border-t border-cut-ivory/10 pt-3 text-lg"><span className="font-black">{ar ? "الإجمالي" : "Total"}</span><span className="font-black">{formatEgp(subtotal, lang)}</span></div>
              <p className="mt-2 text-sm text-cut-ivory/85">{ar ? "الدفع في الفرع وقت الاستلام، كاش أو كارت." : "Pay at the branch when you collect, cash or card."}</p>
              <p className="mt-1 text-sm text-cut-ivory/85" data-testid="store-coins-note">{ar ? "لو رقمك مسجّل في CUT CLUB، هتاخد كوينز على الطلب لما تدفع في الفرع." : "If your number is in CUT CLUB, the order earns coins when you pay at the branch."}</p>
            </section>

            {error ? <p role="alert" className="rounded-xl bg-cut-burgundy px-4 py-3 font-bold">{error}</p> : null}
            <button type="submit" disabled={busy || !!short.length} className="h-14 w-full rounded-2xl bg-cut-gold text-lg font-black text-cut-black disabled:bg-cut-ivory/20 disabled:text-cut-ivory/80">
              {busy ? (ar ? "بنسجل الطلب…" : "Placing order…") : short.length ? (ar ? "في منتج مش متاح في الفرع ده" : "An item isn't available here") : (ar ? `أكّد الطلب · ${formatEgp(subtotal, lang)}` : `Place order · ${formatEgp(subtotal, lang)}`)}
            </button>
            <p className="text-center text-xs text-cut-ivory/75">{ar ? "بنحجزلك القطع لحد ما تستلم، ومن غير ما تعمل حساب." : "We hold the items for you; no account needed."}</p>
          </form>
        )}
      </div>
    </main>
  );
}
