"use client";

import { useEffect,useRef,useState,type FormEvent,type ClipboardEvent } from "react";
import { useRouter } from "next/navigation";
import CutClubStoryRing from "@/components/club/CutClubStory";
import { ArrowLeft, CheckCircle2, ChevronRight, LoaderCircle, LockKeyhole, MessageCircle, Phone, ShieldCheck, Sparkles } from "lucide-react";

type Mode="LOGIN"|"CUT_CLUB_SIGNUP";
type Step="phone"|"otp"|"message";
function normalizeOtpDigits(value: string) {
  return value.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) - (digit <= "٩" ? 0x660 : 0x6f0)));
}
function copiedOtp(value: string): string | null {
  const text = normalizeOtpDigits(value).trim();
  if (/^[\d\s-]+$/.test(text)) {
    const digits = text.replace(/\D/g, "");
    if (digits.length === 6) return digits;
  }
  const matches = (text.match(/[0-9]+/g) ?? []).filter(group => group.length === 6);
  return matches.length === 1 ? matches[0] : null;
}
const pasteError = "انسخ كود التحقق من واتساب، ثم اضغط لصق الكود أو الصقه في الحقل.";
const errors:Record<string,string>={
  INVALID_PHONE:"راجع رقم الموبايل المصري واكتبه بالشكل الصحيح.",
  INVALID_REQUEST:"من فضلك راجع البيانات وحاول مرة تانية.",
  INVALID_OTP:"الكود غير صحيح. جرّب تاني.",
  OTP_EXPIRED:"صلاحية الكود انتهت؛ اطلب كود جديد.",
  OTP_EXPIRED_OR_USED:"الكود انتهى أو استخدم قبل كده. اطلب كود جديد.",
  RATE_LIMITED:"وصلت للحد المسموح من المحاولات. حاول بعد شوية.",
  WHATSAPP_NOT_READY:"واتساب CUT Salon غير متاح حاليًا. جرّب بعد شوية.",
  OTP_DELIVERY_FAILED:"تعذر إرسال الكود حاليًا. حاول تاني.",
  MESSAGE_CONFIRMATION_UNAVAILABLE:"تأكيد الرسالة غير متاح حاليًا. استخدم كود OTP.",
  MESSAGE_CONFIRMATION_EXPIRED_OR_USED:"انتهت صلاحية طلب الرسالة. ابدأ طلبًا جديدًا.",
  CUT_CLUB_NOT_CONFIGURED:"تسجيل الدخول غير مفعّل حاليًا.",
  CUT_CLUB_UNAVAILABLE:"الخدمة غير متاحة مؤقتًا. جرّب تاني.",
};
async function jsonPost(path:string,body:unknown,signal?:AbortSignal) {
  const res=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),credentials:"same-origin",cache:"no-store",signal});
  const data=await res.json().catch(()=>({ok:false,code:"CUT_CLUB_UNAVAILABLE"})) as {ok:boolean;code?:string;status?:string;resendAfterSec?:number;whatsappLink?:string;expiresAtUtc?:string};
  if(!res.ok||!data.ok)throw new Error(data.code||"CUT_CLUB_UNAVAILABLE");
  return data;
}
function MaskedPhone({phone}:{phone:string}) {
  return <span dir="ltr" className="font-bold tabular-nums">{phone}</span>;
}
export default function CutClubAuth({story=false,messageEnabled=false,resumeMessage=false}:{story?:boolean;messageEnabled?:boolean;resumeMessage?:boolean}={}){
  const router=useRouter();
  const [mode,setMode]=useState<Mode>("LOGIN");
  const [phone,setPhone]=useState("");
  const [step,setStep]=useState<Step>(messageEnabled&&resumeMessage?"message":"phone");
  const [messageLink,setMessageLink]=useState<string|null>(null);
  const [messageExpiresAt,setMessageExpiresAt]=useState(()=>messageEnabled&&resumeMessage?Date.now()+120000:0);
  const [messageRemaining,setMessageRemaining]=useState(120);
  const [messageStopped,setMessageStopped]=useState(false);
  const [polling,setPolling]=useState(false);
  const pollingRef=useRef(false);
  const [code,setCode]=useState("");
  const [seconds,setSeconds]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const codeInput=useRef<HTMLInputElement>(null);
  const pasteRequest=useRef(0);
  useEffect(()=>{
    if(step!=="otp")return;
    const id=window.setInterval(()=>setSeconds(n=>Math.max(0,n-1)),1000);
    return ()=>window.clearInterval(id);
  },[step]);
  useEffect(()=>{if(step==="otp")codeInput.current?.focus();},[step]);

  const start=async(e?:FormEvent)=>{
    e?.preventDefault();
    if(busy||pollingRef.current)return;
    pasteRequest.current++;setBusy(true);setError("");
    try{
      const result=await jsonPost("/api/club/auth/start",{phone,purpose:mode});
      setStep("otp");setCode("");setSeconds(result.resendAfterSec??60);
    }catch(e){setError(errors[e instanceof Error?e.message:""]||errors.CUT_CLUB_UNAVAILABLE);}
    finally{setBusy(false);}
  };
  const startMessage=async()=>{
    if(!messageEnabled||busy||pollingRef.current||phone.trim().length<8)return;
    setBusy(true);setError("");
    try{
      const result=await jsonPost("/api/club/auth/message-confirmation/start",{phone,purpose:mode});
      const expires=Date.parse(result.expiresAtUtc??"");
      const href=new URL(result.whatsappLink??"");
      if(href.origin!=="https://wa.me"||!/^[\\/][1-9]\\d{7,14}$/.test(href.pathname)||
        !/^CUT CLUB: أؤكد تسجيل الدخول\\. طلب: [A-Za-z0-9_-]{32}$/.test(href.searchParams.get("text")??"")||
        !Number.isFinite(expires)||expires<=Date.now()||expires>Date.now()+120000)throw new Error("MESSAGE_CONFIRMATION_UNAVAILABLE");
      setMessageLink(href.href);setMessageExpiresAt(expires);setMessageRemaining(Math.ceil((expires-Date.now())/1000));
      setMessageStopped(false);setStep("message");
    }catch(e){setError(errors[e instanceof Error?e.message:""]||errors.MESSAGE_CONFIRMATION_UNAVAILABLE);}
    finally{setBusy(false);}
  };
  const cancelMessage=async()=>{
    if(busy||pollingRef.current)return;
    setBusy(true);
    try{
      await jsonPost("/api/club/auth/message-confirmation/cancel",{});
      setMessageStopped(true);setMessageLink(null);setMessageExpiresAt(0);setError("");setStep("phone");
    }catch{setError(errors.MESSAGE_CONFIRMATION_UNAVAILABLE);}
    finally{setBusy(false);}
  };
  useEffect(()=>{
    if(step!=="message"||messageStopped||!messageEnabled)return;
    let alive=true;
    let timer:number|undefined;
    let controller:AbortController|undefined;
    const expire=()=>{
      if(alive){setPolling(false);setMessageStopped(true);setMessageLink(null);setMessageRemaining(0);setError(errors.MESSAGE_CONFIRMATION_EXPIRED_OR_USED);}
    };
    const tick=async()=>{
      if(!alive||pollingRef.current||document.visibilityState==="hidden")return;
      if(Date.now()>=messageExpiresAt){expire();return;}
      pollingRef.current=true;setPolling(true);controller=new AbortController();
      try{
        const result=await jsonPost("/api/club/auth/message-confirmation/poll",{},controller.signal);
        if(!alive)return;
        if(result.status==="PENDING")return;
        if(!["ACTIVE","UNLINKED","REVIEW_REQUIRED","SUSPENDED"].includes(result.status??""))throw new Error("MESSAGE_CONFIRMATION_UNAVAILABLE");
        setPolling(false);setMessageStopped(true);setMessageLink(null);router.replace("/club");router.refresh();
      }catch(e){
        if(alive){setPolling(false);setMessageStopped(true);setMessageLink(null);setError(errors[e instanceof Error?e.message:""]||errors.MESSAGE_CONFIRMATION_UNAVAILABLE);}
      }finally{pollingRef.current=false;if(alive)setPolling(false);}
    };
    const schedule=()=>{
      if(!alive)return;
      const left=Math.max(0,Math.ceil((messageExpiresAt-Date.now())/1000));
      setMessageRemaining(left);
      if(left===0){expire();return;}
      void tick();
      timer=window.setTimeout(schedule,2000);
    };
    const onVisible=()=>{if(document.visibilityState==="visible")void tick();};
    document.addEventListener("visibilitychange",onVisible);schedule();
    return ()=>{alive=false;controller?.abort();if(timer!==undefined)window.clearTimeout(timer);document.removeEventListener("visibilitychange",onVisible);pollingRef.current=false;};
  },[step,messageStopped,messageEnabled,messageExpiresAt,router]);
  const verify=async(e:FormEvent)=>{
    e.preventDefault();
    if(code.length!==6||busy)return;
    pasteRequest.current++;setBusy(true);setError("");
    try {
      await jsonPost("/api/club/auth/verify",{code});
      router.replace("/club");
      router.refresh();
    }catch(e){
      setCode("");
      setError(errors[e instanceof Error?e.message:""]||errors.CUT_CLUB_UNAVAILABLE);
      codeInput.current?.focus();
    }finally{setBusy(false);}
  };
  const edit=()=>{pasteRequest.current++;setStep("phone");setCode("");setSeconds(0);setError("");};
  const applyCopiedCode=(value:string)=>{
    const found=copiedOtp(value);
    if(!found){setError(pasteError);return;}
    setError("");setCode(found);
  };
  const onCodePaste=(e:ClipboardEvent<HTMLInputElement>)=>{
    e.preventDefault();if(busy)return;pasteRequest.current++;
    applyCopiedCode(e.clipboardData.getData("text"));
  };
  const pasteCode=async()=>{
    if(busy)return;
    const request=++pasteRequest.current;
    try{
      const value=await navigator.clipboard.readText();
      if(request===pasteRequest.current)applyCopiedCode(value);
    }catch{
      if(request===pasteRequest.current){setError(pasteError);codeInput.current?.focus();}
    }
  };
  return <div dir="rtl" lang="ar" className="flex min-h-dvh items-stretch bg-[#0d0a0e] px-3 py-1 text-[#fff9ef] md:block md:px-4 md:py-16">
    <div className="mx-auto flex min-h-[calc(100dvh-0.5rem)] w-full max-w-5xl flex-col overflow-hidden rounded-3xl md:grid md:min-h-0 md:grid-rows-1 md:rounded-[2rem] border border-[#d8b89c]/20 bg-[#1a1118] shadow-[0_30px_100px_rgba(0,0,0,.35)] md:grid-cols-2">
      <section className="relative flex grow-[2] shrink-0 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#662438] via-[#3b1727] to-[#130d13] p-[clamp(0.625rem,1.7dvh,1.25rem)] md:min-h-[220px] md:p-10">
        <div aria-hidden="true" className="absolute -left-20 -top-40 h-[400px] w-[400px] rounded-full border-[70px] border-white/[.045]"/>
        <div className="relative flex flex-1 flex-col justify-between gap-1 md:block md:flex-none">
          <div className="flex items-center justify-between gap-2 md:block">
            <a href="/" className="inline-flex min-h-8 items-center text-[11px] font-semibold text-[#e9c9b3] underline underline-offset-4 md:min-h-0 md:text-xs">العودة إلى CUT Salon</a>
            <p lang="en" dir="ltr" className="text-left text-[10px] font-black tracking-[.18em] text-[#e6c4aa] md:mt-12 md:text-xs md:tracking-[.25em]">THE CUT CLUB</p>
          </div>
          <div className="my-auto md:my-0">
          <h1 className="mt-1 text-[clamp(22px,3.6dvh,34px)] font-black leading-snug md:mt-3 md:text-5xl md:leading-[1.4]">مكافآتك{" "}
            <span className="text-[#ead1b9] md:block">في محفظتك.</span></h1>
          <p className="mt-1 max-w-sm text-[clamp(11px,1.7dvh,14px)] leading-[1.5] text-[#dec2b1] md:mt-5 md:text-sm md:leading-8"><span className="md:hidden">CUT Coins، قسائمك وزياراتك ومكافآتك في حسابك.</span><span className="hidden md:inline">CUT Coins، القسائم، سجل الزيارات والمكافآت، كلهم في حسابك الشخصي.</span></p>
          </div>
          {story&&<CutClubStoryRing variant="auth"/>}
        </div>
        <p className="relative mt-8 hidden items-center gap-2 text-xs text-[#dcc2b2] md:flex"><ShieldCheck className="h-4 w-4"/> بياناتك ما بتظهرش إلا بعد التحقق من هويتك.</p>
      </section>
      <section className="flex min-w-0 grow-[3] shrink-0 flex-col justify-center p-[clamp(0.625rem,1.7dvh,1.25rem)] md:p-10">
        <div className="flex flex-1 flex-col justify-center md:contents">
        <div className="mb-7 hidden h-12 w-12 md:flex items-center justify-center rounded-2xl border border-[#ddbb9e]/20 bg-[#e9cbb5]/10"><MessageCircle className="h-6 w-6 text-[#e9cbb5]"/></div>
        {step==="phone"?<>
          <p className="hidden text-[10px] font-bold tracking-[.2em] text-[#c4a58e] md:block" lang="en" dir="ltr">WHATSAPP VERIFICATION</p>
          <h2 className="text-[clamp(20px,2.9dvh,24px)] font-black md:mt-3 md:text-2xl">أهلاً بيك في CUT CLUB</h2>
          <p className="mt-1 text-xs leading-5 text-[#bda99b] md:mt-3 md:text-sm md:leading-7">{messageEnabled?"اختار كود واتساب أو ابعت رسالة تأكيد من رقمك.":"استقبل رمز الدخول من رقم CUT Salon الرسمي على واتساب."}</p>
          <div className="mt-[clamp(0.5rem,2dvh,1.25rem)] grid grid-cols-2 md:mt-7 gap-2 rounded-xl bg-[#2b1b23] p-1" role="group" aria-label="نوع العملية">
            <button type="button" aria-pressed={mode==="LOGIN"} onClick={()=>setMode("LOGIN")} className={"min-h-11 rounded-lg text-sm font-bold "+(mode==="LOGIN"?"bg-[#ead3bc] text-[#31141f]":"text-[#cdb7a7]")}>تسجيل الدخول</button>
            <button type="button" aria-pressed={mode==="CUT_CLUB_SIGNUP"} onClick={()=>setMode("CUT_CLUB_SIGNUP")} className={"min-h-11 rounded-lg text-sm font-bold "+(mode==="CUT_CLUB_SIGNUP"?"bg-[#ead3bc] text-[#31141f]":"text-[#cdb7a7]")}>حساب جديد</button>
          </div>
          <form onSubmit={start} className="mt-[clamp(0.5rem,2dvh,1.25rem)] md:mt-6">
            <label htmlFor="cutclub-phone" className="block text-sm font-bold">رقم الموبايل</label>
            <div className="relative mt-1 md:mt-2">
              <Phone aria-hidden className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#c2a791]"/>
              <input id="cutclub-phone" type="tel" inputMode="tel" autoComplete="tel-national"
                placeholder="01XXXXXXXXX" required maxLength={32} dir="ltr" value={phone}
                onChange={e=>setPhone(e.target.value)}
                className="h-12 w-full rounded-xl border md:h-14 border-[#b99680]/30 bg-[#0f0b0f] py-3 pl-5 pr-12 text-left text-lg text-white outline-none focus:border-[#ead1b9]"/>
            </div>
            {messageEnabled?<div className="mt-2 grid grid-cols-2 gap-2 md:mt-6">
              <button type="submit" disabled={busy||phone.trim().length<8} className="min-h-12 rounded-xl border border-[#ead3bc]/40 px-2 py-2 text-xs font-black text-[#ead3bc] disabled:opacity-60">إرسال كود OTP</button>
              <button type="button" disabled={busy||phone.trim().length<8} onClick={()=>void startMessage()} className="min-h-12 rounded-xl bg-[#ead3bc] px-2 py-2 text-xs font-black text-[#341520] disabled:opacity-60">{busy?"لحظات…":"رسالة واتساب"}</button>
            </div>:
            <button type="submit" disabled={busy||phone.trim().length<8}
              className="mt-2 flex min-h-12 w-full md:mt-6 md:min-h-13 items-center justify-center gap-2 rounded-xl bg-[#ead3bc] px-5 py-3 font-black text-[#341520] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60">
              {busy?<LoaderCircle aria-hidden className="h-5 w-5 animate-spin"/>:<MessageCircle aria-hidden className="h-5 w-5"/>} استمرار عبر واتساب
            </button>
            }
          </form>
        </>:step==="otp"?<>
          <p lang="en" dir="ltr" className="hidden text-[10px] font-bold tracking-[.2em] text-[#c4a58e] md:block">6-DIGIT VERIFICATION</p>
          <h2 className="text-xl font-black md:mt-3 md:text-2xl">تحقق من واتساب</h2>
          <p className="mt-1 text-xs leading-5 text-[#bda99b] md:mt-3 md:text-sm md:leading-7">بعتنالك كود مكوّن من 6 أرقام على <MaskedPhone phone={phone}/>.</p>
          <button type="button" onClick={edit} className="mt-1 flex min-h-11 items-center md:mt-2 gap-1 self-start text-xs font-bold text-[#e9cdb3] underline underline-offset-4">
            <ChevronRight className="h-4 w-4"/> تعديل رقم الموبايل
          </button>
          <form className="mt-1 md:mt-8" onSubmit={verify}>
            <div className="flex min-h-11 items-center justify-between gap-2">
              <label htmlFor="cutclub-otp" className="block text-sm font-bold">كود التحقق</label>
              <button type="button" disabled={busy} onClick={()=>void pasteCode()} className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-bold text-[#e9cdb3] underline underline-offset-4">لصق الكود</button>
            </div>
            <input id="cutclub-otp" ref={codeInput} type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}"
              aria-label="كود التحقق المكوّن من 6 أرقام" dir="ltr" value={code}
              placeholder="______"
              onChange={e=>{pasteRequest.current++;setCode(normalizeOtpDigits(e.target.value).replace(/\D/g,"").slice(0,6));}}
              onPaste={onCodePaste}
              className="h-12 w-full rounded-xl border border-[#bb9e8b]/40 bg-[#0f0b0f] px-3 text-center text-xl font-black tracking-[.35em] tabular-nums text-white placeholder:text-[#bda99b]/40 outline-none focus:border-[#e6c3a4] md:h-14 md:text-2xl"
            />
            <button type="submit" disabled={busy||code.length!==6}
              className="mt-2 flex min-h-12 w-full md:mt-6 md:min-h-13 items-center justify-center gap-2 rounded-xl bg-[#ead3bc] px-5 py-3 font-black text-[#341520] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60">
              {busy?<LoaderCircle aria-hidden className="h-5 w-5 animate-spin"/>:<LockKeyhole aria-hidden className="h-5 w-5"/>} تأكيد ودخول
            </button>
          </form>
          <div className="mt-1 flex min-h-11 items-center justify-between md:mt-5 gap-3 text-xs">
            <span className="text-[#bda99b]">{seconds>0?<>إعادة الإرسال خلال <strong>{seconds}</strong> ثانية</>:"ماوصلكش الكود؟"}</span>
            <button type="button" disabled={busy||seconds>0} onClick={()=>void start()}
              className="inline-flex min-h-11 items-center font-bold text-[#e5c7ad] underline underline-offset-4 disabled:opacity-40">إرسال كود جديد</button>
          </div>
        </>:<>
          <p lang="en" dir="ltr" className="hidden text-[10px] font-bold tracking-[.2em] text-[#c4a58e] md:block">WHATSAPP CONFIRMATION</p>
          <h2 className="text-xl font-black md:mt-3 md:text-2xl">تأكيد برسالة واتساب</h2>
          <p className="mt-1 text-xs leading-5 text-[#bda99b] md:mt-3 md:text-sm md:leading-7">افتح واتساب وابعت رسالة التحقق الجاهزة من نفس رقمك. ارجع للصفحة بعد الإرسال.</p>
          {messageLink&&!messageStopped?<a href={messageLink} target="_blank" rel="noopener noreferrer" className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#ead3bc] px-4 py-3 font-black text-[#341520]"><MessageCircle aria-hidden className="h-5 w-5"/> فتح واتساب وإرسال الرسالة</a>:null}
          {!messageStopped&&<p role="status" className="mt-3 text-center text-xs text-[#e9cdb3]">في انتظار الرسالة • <span dir="ltr" className="tabular-nums">{Math.floor(messageRemaining/60)}:{String(messageRemaining%60).padStart(2,"0")}</span></p>}
          <button type="button" disabled={busy||polling} onClick={()=>void cancelMessage()} className="mt-3 min-h-11 rounded-xl border border-[#e9cdb3]/30 px-3 text-xs font-bold text-[#e9cdb3] disabled:opacity-50">استخدم OTP أو عدّل الرقم</button>
        </>}
        {error && <p role="alert" data-testid="cut-club-auth-error" className="mt-2 rounded-xl border border-rose-400/30 md:mt-5 bg-rose-950/30 p-3 text-sm leading-7 text-rose-200">{error}</p>}
        </div>
        <div className="mt-1.5 flex gap-2 border-t border-white/10 pt-1.5 text-[11px] leading-[18px] text-[#a99a90] md:mt-7 md:pt-5 md:text-xs md:leading-6"><ShieldCheck className="h-4 w-4 shrink-0"/><span className="md:hidden">بياناتك لا تظهر إلا بعد التحقق. لا تشارك الكود.</span><span className="hidden md:inline">لا تشارك رمز التحقق. المحفظة الفعلية تظهر فقط للحساب صاحب الحق فيها.</span></div>
      </section>
    </div>
  </div>;
}
