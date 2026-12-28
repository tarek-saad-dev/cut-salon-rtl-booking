"use client";
import { useClubLanguage } from "./clubLanguage";
import {useEffect,useState} from "react";
import {Check,Copy,LockKeyhole,MessageCircle,Share2} from "lucide-react";
import {inviteLink} from "@/lib/booking/inviteCode";

type Referral=
  |{status:"LINK_REQUIRED";code:null}
  |{status:"NOT_ACTIVATED"|"ACTIVE";code:string|null;canActivate:boolean;summary:{successfulReferrals:number}};
type Status="loading"|"ready"|"sign-in"|"not-released"|"error";

function referralShareText(code:string){
  return `استخدم كودي ${code} في CUT Salon وخد خصم على أول زيارة ليك.\nاحجز من هنا: ${inviteLink(code)}`;
}

/** The signed-in member's own referral code: copy, WhatsApp and the phone's share sheet. Read only. */
export default function ReferralCodePanel(){
  const {lang,dir,t,locale} = useClubLanguage();
  const [referral,setReferral]=useState<Referral|null>(null);
  const [status,setStatus]=useState<Status>("loading");
  const [copied,setCopied]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/club/referrals",{credentials:"same-origin",cache:"no-store",signal:controller.signal})
      .then(async r=>{
        if(r.status===401||r.status===403){setReferral(null);setStatus("sign-in");return;}
        const body=await r.json().catch(()=>null) as {ok?:boolean;code?:string;referral?:Referral}|null;
        if(r.status===503&&body?.code==="REFERRALS_NOT_RELEASED"){setReferral(null);setStatus("not-released");return;}
        if(!r.ok||body?.ok!==true||!body.referral){setReferral(null);setStatus("error");return;}
        setReferral(body.referral);setStatus("ready");
      })
      .catch(()=>{if(!controller.signal.aborted){setReferral(null);setStatus("error");}});
    return ()=>controller.abort();
  },[]);
  const box="mt-5 rounded-2xl border border-dashed border-[#d9c0ad]/20 bg-black/10 px-5 py-8 text-center";
  if(status==="loading")return <div role="status" className={box+" text-sm text-[#dec1aa]"}>{t("جاري تحميل كودك…", "Loading your code…")}</div>;
  if(status==="sign-in")return <div role="status" className={box}>
    <LockKeyhole className="mx-auto text-[#debd9e]" size={28}/>
    <p className="mt-4 font-bold">{t("سجّل دخولك بحساب CUT CLUB علشان تشوف كود الدعوة بتاعك.", "Sign in to see your referral code.")}</p>
    <a href="/club" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#ead1b7] px-5 text-sm font-bold text-[#27131b]">{t("تسجيل الدخول", "Sign in")}</a>
  </div>;
  if(status==="not-released")return <div className={box}><p className="font-bold">{t("كود الدعوة مش متاح حاليًا", "Referral code unavailable now")}</p>
    <p className="mt-2 text-sm text-[#c8b5a6]">{t("هيظهر هنا أول ما الإحالات تتفعّل.", "It will appear when referrals are enabled.")}</p></div>;
  if(status==="error"||!referral)return <div role="alert" className="mt-5 rounded-2xl border border-rose-400/30 bg-rose-950/20 p-6 text-sm text-[#f2c8c3]">{t("تعذر تحميل كودك حاليًا. جرّب تاني بعد شوية.", "Could not load your code. Try again later.")}</div>;
  if(referral.status==="LINK_REQUIRED")return <div className={box}><p className="font-bold">{t("حسابك لسه مش مربوط بسجلك في الصالون", "Your salon account is not linked yet")}</p>
    <p className="mt-2 text-sm text-[#c8b5a6]">{t("اطلب من الكاشير في زيارتك الجاية يربط حسابك، وكودك هيظهر هنا.", "Ask the cashier to link your account on your next visit.")}</p></div>;
  if(referral.status==="NOT_ACTIVATED"||!referral.code)return <div className={box}><p className="font-bold">{t("كودك هيتفعّل مع أول زيارة مدفوعة", "Your code activates after your first paid visit")}</p>
    <p className="mt-2 text-sm text-[#c8b5a6]">{t("بعد أول فاتورة مدفوعة في الصالون، كود الدعوة بتاعك هيظهر هنا تشاركه مع أصحابك.", "Your referral code appears after your first paid salon bill.")}</p></div>;
  const code=referral.code;
  const text=lang === "en" ? `Use my CUT Salon code ${code} for a first-visit discount.\nBook here: ${inviteLink(code)}` : referralShareText(code);
  const canShare=typeof navigator!=="undefined"&&typeof navigator.share==="function";
  return <div className="mt-5 space-y-4" data-testid="club-referral-code">
    <p className="text-sm text-[#c8b5a6]">{t("شارك الكود ده مع أصحابك. صاحبك ياخد خصم على أول زيارة، وانت تاخد مكافأة لما يدفع أول فاتورة.", "Share your code with friends. They get a first-visit discount, and you earn a reward when they pay their first bill.")}</p>
    <p dir="ltr" className="select-all rounded-2xl border border-[#e6c5a5]/25 bg-black/20 px-4 py-4 text-center font-mono text-base font-black tracking-wide text-[#fae4d2] sm:text-lg">{code}</p>
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopied(true);}catch{setCopied(false);}}}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ead1b7] px-5 text-sm font-bold text-[#27131b]">
        {copied?<Check className="h-4 w-4"/>:<Copy className="h-4 w-4"/>}{copied?t("اتنسخ", "Copied"):t("انسخ الكود", "Copy code")}
      </button>
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#e6c5a5]/30 px-5 text-sm font-bold text-[#fae4d2]">
        <MessageCircle className="h-4 w-4"/>{t("ابعته واتساب", "Send via WhatsApp")}
      </a>
      {canShare&&<button type="button" onClick={()=>{navigator.share({text}).catch(()=>undefined);}}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#e6c5a5]/30 px-5 text-sm font-bold text-[#fae4d2]">
        <Share2 className="h-4 w-4"/>{t("مشاركة", "Share")}
      </button>}
    </div>
    <p className="text-sm text-[#d8bfaa]">{t("أصحابك اللي جم بالكود:","Friends who used your code:")} <span className="font-black text-[#fff7ed]">{referral.summary.successfulReferrals.toLocaleString(locale)}</span></p>
  </div>;
}
