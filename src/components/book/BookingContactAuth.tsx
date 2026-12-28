"use client";
/**
 * Booking contact step with phone sign-in (Tarek 2026-12-25):
 * - A browser already signed in to CUT CLUB gets its verified phone and name filled in
 *   and moves straight on to the review.
 * - A guest types the full phone and name, then one WhatsApp code. Nothing about the
 *   number (name, whether it is known) is shown before the code is verified; after it,
 *   a known number gets a plain «أهلًا بيك تاني». The sign-in then lasts on this device.
 * - If the code can't be sent (service off or busy), the booking carries on without it,
 *   so no booking is lost.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, LogOut, MessageCircle } from "lucide-react";
import { useClubOtpRequired } from "@/lib/club/otpMode";

type Me = { ok: true; phone: string; name: string | null; linkStatus: string; maySpend: boolean };
type Mode = "checking" | "signed-in" | "guest" | "code";

const errorsAr: Record<string, string> = {
  INVALID_REQUEST: "راجع رقم الموبايل واكتبه كامل (11 رقم).",
  INVALID_OTP: "الكود غير صحيح. جرّب تاني.",
  OTP_EXPIRED: "صلاحية الكود انتهت؛ اطلب كود جديد.",
  OTP_EXPIRED_OR_USED: "الكود انتهى أو استخدم قبل كده. اطلب كود جديد.",
};
/** Codes that mean the WhatsApp code can't be used right now: book without it. */
const SKIP_CODE = new Set([
  "CUT_CLUB_NOT_ENABLED", "CUT_CLUB_NOT_CONFIGURED", "CUT_CLUB_UNAVAILABLE", "CUT_CLUB_SCHEMA_NOT_READY",
  "WHATSAPP_NOT_READY", "OTP_DELIVERY_FAILED", "OTP_PROVIDER_INVALID_RESPONSE", "RATE_LIMITED", "ORIGIN_REQUIRED",
]);
let autoContinuedThisPage = false;

async function post(path: string, body: unknown) {
  let r: Response;
  try {
    r = await fetch(path, {
      method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
  } catch {
    throw new Error("CUT_CLUB_UNAVAILABLE");
  }
  const data = (await r.json().catch(() => null)) as { ok?: boolean; code?: string; status?: string; signedIn?: boolean } | null;
  if (!r.ok || !data?.ok) throw new Error(data?.code || "CUT_CLUB_UNAVAILABLE");
  return data;
}
async function readMe(): Promise<Me | null> {
  try {
    const r = await fetch("/api/club/me", { credentials: "same-origin", cache: "no-store" });
    const data = (await r.json().catch(() => null)) as Me | { ok: false } | null;
    return data && data.ok ? data : null;
  } catch { return null; }
}

export default function BookingContactAuth(props: {
  ar: boolean;
  name: string;
  phone: string;
  phoneReady: boolean;
  setName: (v: string) => void;
  setPhone: (v: string) => void;
  planning: boolean;
  onContinue: () => void;
  /** Quick booking requires the existing signed-in/verified contact flow. */
  requireVerification?: boolean;
  children?: React.ReactNode;
}) {
  const { ar, name, phone, phoneReady, setName, setPhone, planning } = props;
  const [mode, setMode] = useState<Mode>("checking");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [welcome, setWelcome] = useState(false);
  const [continueWhenReady, setContinueWhenReady] = useState(false);
  const onContinue = useRef(props.onContinue);
  onContinue.current = props.onContinue;
  const codeInput = useRef<HTMLInputElement>(null);
  const otpRequired = useClubOtpRequired();

  const nameOk = name.trim().length >= 2;
  useEffect(() => {
    if (!continueWhenReady || !phoneReady || !nameOk) return;
    setContinueWhenReady(false);
    onContinue.current();
  }, [continueWhenReady, phoneReady, nameOk]);

  const applyMe = useCallback((me: Me, prefer: "account" | "typed") => {
    setPhone(me.phone);
    if (me.name && (prefer === "account" || !name.trim())) setName(me.name);
  }, [name, setName, setPhone]);

  useEffect(() => {
    let live = true;
    void readMe().then((me) => {
      if (!live) return;
      if (!me) { setMode("guest"); return; }
      applyMe(me, name.trim() ? "typed" : "account");
      setMode("signed-in");
      if (!autoContinuedThisPage && (me.name || name.trim().length >= 2)) {
        autoContinuedThisPage = true;
        setContinueWhenReady(true);
      }
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (mode === "code") codeInput.current?.focus(); }, [mode]);

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault();
    if (busy || !phoneReady || !nameOk) return;
    setBusy(true); setError("");
    try {
      const started = await post("/api/club/auth/start", { phone, purpose: "LOGIN" });
      if (started.signedIn) {
        // WhatsApp code paused: the number is signed in already, go on to the review.
        const me = await readMe();
        if (props.requireVerification && !me) throw new Error("CUT_CLUB_UNAVAILABLE");
        if (me) applyMe(me, "typed");
        setWelcome(started.status === "ACTIVE");
        setMode("signed-in");
        setContinueWhenReady(true);
        return;
      }
      setCode(""); setMode("code");
    } catch (err) {
      const c = err instanceof Error ? err.message : "";
      if (!props.requireVerification && SKIP_CODE.has(c)) { onContinue.current(); return; }
      setError(errorsAr[c] || (ar ? "تعذر إرسال الكود. جرّب تاني." : "Could not send the code. Try again."));
    } finally { setBusy(false); }
  };
  const verify = async (e: FormEvent) => {
    e.preventDefault();
    if (code.length !== 6 || busy) return;
    setBusy(true); setError("");
    try {
      const result = await post("/api/club/auth/verify", { code });
      const me = await readMe();
      if (props.requireVerification && !me) throw new Error("CUT_CLUB_UNAVAILABLE");
      if (me) applyMe(me, "typed");
      setWelcome(result.status === "ACTIVE");
      setMode("signed-in");
      setContinueWhenReady(true);
    } catch (err) {
      setCode("");
      const c = err instanceof Error ? err.message : "";
      setError(errorsAr[c] || (ar ? "تعذر التأكيد. جرّب تاني." : "Could not verify. Try again."));
      codeInput.current?.focus();
    } finally { setBusy(false); }
  };
  const signOut = async () => {
    setBusy(true);
    try { await post("/api/club/auth/logout", {}); } catch {
      if(props.requireVerification){setBusy(false);setError(ar?"تعذر تسجيل الخروج. حاول مرة أخرى.":"Could not sign out. Try again.");return;}
      /* ordinary booking preserves existing behavior */
    }
    setBusy(false); setPhone(""); setWelcome(false); setMode("guest");
  };

  const button =
    "flex w-full items-center justify-center gap-2 rounded-2xl bg-cut-burgundy py-3.5 text-[15px] font-black text-cut-ivory shadow-[0_10px_28px_rgba(74,0,15,0.38)] transition hover:bg-cut-burgundy-dark disabled:cursor-not-allowed disabled:bg-cut-burgundy/40 disabled:shadow-none active:scale-[0.98]";
  const footer = (child: React.ReactNode) => (
    <div className="sticky bottom-0 z-10 -mx-3 mt-6 border-t border-cut-burgundy/15 bg-cut-soft-ivory/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-sm md:-mx-8 md:px-8">
      {child}
    </div>
  );

  if (mode === "checking") {
    return <div className="flex items-center gap-2 py-8 text-sm text-cut-black/55"><Loader2 className="h-4 w-4 animate-spin" />{ar ? "لحظة..." : "One moment..."}</div>;
  }

  if (mode === "code") {
    return (
      <form onSubmit={verify}>
        <div className="rounded-2xl border border-cut-burgundy/15 bg-cut-ivory p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-cut-black">
            <MessageCircle className="h-4 w-4 text-emerald-600" aria-hidden />
            {ar ? "بعتنالك كود على واتساب على" : "We sent a WhatsApp code to"} <span dir="ltr" className="tabular-nums">{phone}</span>
          </p>
          <input
            ref={codeInput} inputMode="numeric" autoComplete="one-time-code" maxLength={6} dir="ltr"
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            aria-label={ar ? "كود واتساب" : "WhatsApp code"} placeholder="______"
            className="cut-input mt-3 text-center text-2xl font-black tracking-[.5em]"
          />
          <p className="mt-2 text-xs text-cut-black/50">
            {ar ? "مرة واحدة بس، وبعدها هتفضل داخل على الموبايل ده." : "Just once; you'll stay signed in on this phone."}
          </p>
          {error ? <p className="mt-2 text-sm text-red-600" role="alert">{error}</p> : null}
          <div className="mt-3 flex justify-between text-sm">
            <button type="button" className="text-cut-burgundy underline underline-offset-4" onClick={() => { setMode("guest"); setError(""); }}>
              {ar ? "تعديل الرقم" : "Change number"}
            </button>
            <button type="button" className="text-cut-burgundy underline underline-offset-4" disabled={busy} onClick={() => void sendCode()}>
              {ar ? "ابعت كود تاني" : "Resend code"}
            </button>
          </div>
        </div>
        {footer(
          <button type="submit" disabled={code.length !== 6 || busy} className={button}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {ar ? "تأكيد ومتابعة للمراجعة" : "Confirm and continue"}
          </button>,
        )}
      </form>
    );
  }

  const signedIn = mode === "signed-in";
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (signedIn) onContinue.current(); else void sendCode(); }}>
      <div className="space-y-3 md:mt-5">
        {signedIn ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <p className="flex items-center gap-2 text-sm font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              {welcome ? (ar ? "أهلًا بيك تاني" : "Welcome back") : ar ? "داخل برقم" : "Signed in as"}
              {!welcome ? <span dir="ltr" className="tabular-nums">{phone}</span> : null}
            </p>
            <button type="button" onClick={() => void signOut()} disabled={busy}
              className="flex items-center gap-1 text-xs font-semibold text-emerald-900/70 underline underline-offset-4">
              <LogOut className="h-3.5 w-3.5" aria-hidden />{ar ? "مش أنت؟ خروج" : "Not you? Sign out"}
            </button>
          </div>
        ) : (
          <div>
            <label className="mb-1 block text-xs font-medium text-cut-black/70" htmlFor="o2-phone">
              {ar ? "رقم الموبايل" : "Mobile number"}
            </label>
            <input id="o2-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
              placeholder="01xxxxxxxxx" className="cut-input" dir="ltr" autoComplete="tel" inputMode="tel" />
          </div>
        )}
        <div>
          <label className="mb-1 block text-xs font-medium text-cut-black/70" htmlFor="o2-name">{ar ? "الاسم" : "Name"}</label>
          <input id="o2-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className="cut-input" autoComplete="name" />
        </div>
        {props.children}
      </div>
      {error ? <p className="mt-3 text-sm text-red-600" role="alert">{error}</p> : null}
      {footer(
        <button type="submit" disabled={planning || busy || !phoneReady || !nameOk} className={button}>
          {planning || busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {signedIn || !otpRequired ? (ar ? "متابعة للمراجعة" : "Continue to review") : ar ? "ابعت كود واتساب" : "Send WhatsApp code"}
        </button>,
      )}
    </form>
  );
}
