"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { LoaderCircle, ShieldCheck } from "lucide-react";

const errors: Record<string, string> = {
  INVALID_OTP: "الكود غير صحيح. جرّب تاني.",
  OTP_EXPIRED: "صلاحية الكود انتهت؛ اطلب كود جديد.",
  OTP_EXPIRED_OR_USED: "الكود انتهى أو استخدم قبل كده. اطلب كود جديد.",
  RATE_LIMITED: "وصلت للحد المسموح من المحاولات. حاول بعد شوية.",
  WHATSAPP_NOT_READY: "واتساب CUT Salon غير متاح حاليًا. جرّب بعد شوية.",
  OTP_DELIVERY_FAILED: "تعذر إرسال الكود حاليًا. حاول تاني.",
  SESSION_REQUIRED: "سجّل دخولك تاني من صفحة CUT CLUB.",
};
async function post(path: string, body: unknown) {
  const r = await fetch(path, {
    method: "POST", credentials: "same-origin", cache: "no-store",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const data = (await r.json().catch(() => null)) as { ok?: boolean; code?: string } | null;
  if (!r.ok || !data?.ok) throw new Error(data?.code || "CUT_CLUB_UNAVAILABLE");
}

/** One WhatsApp code to the member's own phone before a spend, when the last one is over 30 days old. */
export default function FreshCodeDialog({ onDone }: { onDone: (ok: boolean) => void }) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const send = async () => {
    setBusy(true); setError("");
    try { await post("/api/club/auth/reauth", {}); setSent(true); setCode(""); }
    catch (e) { setError(errors[e instanceof Error ? e.message : ""] || "تعذر إرسال الكود حاليًا. حاول تاني."); }
    finally { setBusy(false); }
  };
  useEffect(() => { void send(); }, []);
  useEffect(() => { if (sent) input.current?.focus(); }, [sent]);
  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (code.length !== 6 || busy) return;
    setBusy(true); setError("");
    try { await post("/api/club/auth/verify", { code }); onDone(true); }
    catch (err) { setCode(""); setError(errors[err instanceof Error ? err.message : ""] || "تعذر التأكيد. جرّب تاني."); }
    finally { setBusy(false); }
  };
  return (
    <div dir="rtl" lang="ar" role="dialog" aria-modal="true" aria-labelledby="fresh-code-title"
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <form onSubmit={verify} className="w-full max-w-sm rounded-3xl bg-[#1a1118] p-6 text-[#fff9ef] shadow-2xl">
        <ShieldCheck className="h-7 w-7 text-[#e6c4aa]" aria-hidden />
        <h2 id="fresh-code-title" className="mt-3 text-lg font-black">أكّد إنك أنت قبل الصرف</h2>
        <p className="mt-2 text-sm leading-7 text-[#c4b1a2]">
          بعتنالك كود على واتساب على رقمك. ده بيتطلب مرة كل 30 يوم علشان محدش يصرف رصيدك لو مسك موبايلك.
        </p>
        <input ref={input} inputMode="numeric" autoComplete="one-time-code" maxLength={6} dir="ltr"
          value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          aria-label="كود واتساب" placeholder="______"
          className="mt-4 w-full rounded-2xl border border-[#d8b89c]/30 bg-black/30 px-4 py-3 text-center text-2xl font-black tracking-[.5em] text-white" />
        {error ? <p role="alert" className="mt-3 text-sm text-red-300">{error}</p> : null}
        <button type="submit" disabled={code.length !== 6 || busy}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e6c4aa] py-3 font-black text-[#1a1118] disabled:opacity-50">
          {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null} تأكيد وإكمال الصرف
        </button>
        <div className="mt-3 flex justify-between text-sm">
          <button type="button" onClick={() => void send()} disabled={busy} className="text-[#e6c4aa] underline underline-offset-4">ابعت كود تاني</button>
          <button type="button" onClick={() => onDone(false)} className="text-[#c4b1a2]">إلغاء</button>
        </div>
      </form>
    </div>
  );
}
