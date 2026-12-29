"use client";
import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import type { Lang } from "./storeUi";

/**
 * «جرّبه في زيارتك الجاية»: a CUT CLUB member asks to try this product at the next visit. The barber
 * sees the request at the cashier. A guest is sent to sign in to CUT CLUB first.
 */
export default function TryNextVisit({ slug, lang }: { slug: string; lang: Lang }) {
  const ar = lang === "ar";
  const [state, setState] = useState<"idle" | "busy" | "done" | "signin" | "profile" | "error">("idle");
  const ask = async () => {
    setState("busy");
    try {
      const res = await fetch("/api/club/store/trials", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug }) });
      if (res.ok) { setState("done"); return; }
      const d = (await res.json().catch(() => null)) as { code?: string } | null;
      setState(res.status === 401 ? "signin" : d?.code === "PROFILE_REQUIRED" ? "profile" : "error");
    } catch { setState("error"); }
  };
  return (
    <section className="mt-6 rounded-2xl border border-cut-ivory/15 bg-cut-espresso p-4" data-testid="try-next-visit">
      <h2 className="flex items-center gap-2 text-base font-black text-cut-ivory"><Sparkles className="h-5 w-5 text-cut-gold" aria-hidden />{ar ? "جرّبه في زيارتك الجاية" : "Try it on your next visit"}</h2>
      <p className="mt-1 text-sm leading-6 text-cut-ivory/85">{ar ? "حلاقك هيجرّبه عليك في الصالون قبل ما تشتريه، حسب المتاح للتجربة." : "Your barber tries it on you in the salon before you buy, when a tester is available."}</p>
      {state === "done" ? (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-bold text-[#c9f0d3]" aria-live="polite"><Check className="h-4 w-4" aria-hidden />{ar ? "تمام، حلاقك هيشوف طلبك في زيارتك الجاية" : "Done, your barber will see it on your next visit"}</p>
      ) : state === "signin" ? (
        <a href="/club" className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-cut-ivory px-4 text-sm font-black text-cut-black">{ar ? "ادخل CUT CLUB الأول" : "Sign in to CUT CLUB first"}</a>
      ) : (
        <>
          <button type="button" onClick={() => void ask()} disabled={state === "busy"}
            className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-cut-gold px-4 text-sm font-black text-cut-ivory disabled:opacity-60">
            {ar ? "عايز أجرّبه" : "I want to try it"}
          </button>
          {state === "profile" ? <p className="mt-2 text-sm text-cut-ivory/85">{ar ? "حسابك لسه مش مربوط بملفك في الصالون. اسأل في الكاشير في زيارتك الجاية." : "Your account isn't linked to your salon profile yet. Ask at the front desk."}</p> : null}
          {state === "error" ? <p className="mt-2 text-sm text-cut-ivory/85">{ar ? "مقدرناش نسجّل طلبك دلوقتي، جرّب تاني بعد شوية." : "We couldn't save it right now, try again shortly."}</p> : null}
        </>
      )}
    </section>
  );
}
