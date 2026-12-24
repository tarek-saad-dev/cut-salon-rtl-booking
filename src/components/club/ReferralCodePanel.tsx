"use client";
import {useEffect,useState} from "react";
import {Check,Copy,LockKeyhole,MessageCircle,Share2} from "lucide-react";
import {motion,useReducedMotion} from "framer-motion";
import {useClubFun,chunkyCream,chunkyGhost,chunkyGreen} from "./fun/ClubFunContext";
import {MascotSays} from "./fun/FunBits";

type Referral=
  |{status:"LINK_REQUIRED";code:null}
  |{status:"NOT_ACTIVATED"|"ACTIVE";code:string|null;canActivate:boolean;summary:{successfulReferrals:number}};
type Status="loading"|"ready"|"sign-in"|"not-released"|"error";

function referralShareText(code:string){
  return `استخدم كودي ${code} في CUT Salon وخد خصم على أول زيارة ليك.`;
}

/** The signed-in member's own referral code: copy, WhatsApp and the phone's share sheet. Read only. */
export default function ReferralCodePanel(){
  const [referral,setReferral]=useState<Referral|null>(null);
  const [status,setStatus]=useState<Status>("loading");
  const [copied,setCopied]=useState(false);
  const {enabled:fun,demo}=useClubFun();
  const reduced=useReducedMotion();
  useEffect(()=>{
    if(demo){setReferral({status:"ACTIVE",code:demo.referralCode,canActivate:false,summary:{successfulReferrals:demo.successfulReferrals}});setStatus("ready");return;}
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
  },[demo]);
  const box="mt-5 rounded-2xl border border-dashed border-[#d9c0ad]/20 bg-black/10 px-5 py-8 text-center";
  if(status==="loading")return <div role="status" className={box+" text-sm text-[#dec1aa]"}>جاري تحميل كودك…</div>;
  if(status==="sign-in")return <div role="status" className={box}>
    <LockKeyhole className="mx-auto text-[#debd9e]" size={28}/>
    <p className="mt-4 font-bold">سجّل دخولك بحساب CUT CLUB علشان تشوف كود الدعوة بتاعك.</p>
    <a href="/club" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#ead1b7] px-5 text-sm font-bold text-[#27131b]">تسجيل الدخول</a>
  </div>;
  if(status==="not-released")return <div className={box}><p className="font-bold">كود الدعوة مش متاح حاليًا</p>
    <p className="mt-2 text-sm text-[#c8b5a6]">هيظهر هنا أول ما الإحالات تتفعّل.</p></div>;
  if(status==="error"||!referral)return <div role="alert" className="mt-5 rounded-2xl border border-rose-400/30 bg-rose-950/20 p-6 text-sm text-[#f2c8c3]">تعذر تحميل كودك حاليًا. جرّب تاني بعد شوية.</div>;
  if(referral.status==="LINK_REQUIRED")return <div className={box}><p className="font-bold">حسابك لسه مش مربوط بسجلك في الصالون</p>
    <p className="mt-2 text-sm text-[#c8b5a6]">اطلب من الكاشير في زيارتك الجاية يربط حسابك، وكودك هيظهر هنا.</p></div>;
  if(referral.status==="NOT_ACTIVATED"||!referral.code)return <div className={box}><p className="font-bold">كودك هيتفعّل مع أول زيارة مدفوعة</p>
    <p className="mt-2 text-sm text-[#c8b5a6]">بعد أول فاتورة مدفوعة في الصالون، كود الدعوة بتاعك هيظهر هنا تشاركه مع أصحابك.</p></div>;
  const code=referral.code;
  const text=referralShareText(code);
  const canShare=typeof navigator!=="undefined"&&typeof navigator.share==="function";
  if(fun)return <div className="mt-5 space-y-4" data-testid="club-referral-code">
    <MascotSays mood={copied?"happy":"wink"} size={84}>{copied?"اتنسخ! ابعته لصاحبك دلوقتي.":"صاحبك ياخد خصم على أول زيارة، وانت تاخد كوينز وجوهرة لما يدفع."}</MascotSays>
    <motion.button type="button" aria-label={"انسخ كود الدعوة "+code}
      onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopied(true);}catch{setCopied(false);}}}
      whileTap={reduced?undefined:{scale:.95}} animate={copied&&!reduced?{rotate:[0,-2,2,0]}:undefined}
      className="relative block w-full overflow-hidden rounded-3xl border-2 border-dashed border-[#f2c46d]/70 bg-gradient-to-l from-[#3e1726] to-[#22131a] px-4 py-5 text-center shadow-[0_6px_0_rgba(0,0,0,.35)]">
      <span aria-hidden="true" className="absolute -right-4 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-[#0d0a0e]"/>
      <span aria-hidden="true" className="absolute -left-4 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-[#0d0a0e]"/>
      <span className="block text-xs font-bold text-[#e7cfb9]">كود الدعوة بتاعك · دوس وانسخ</span>
      <span dir="ltr" className="mt-1 block font-mono text-2xl font-black tracking-[.12em] text-[#ffe3b0]">{code}</span>
    </motion.button>
    <div className="flex flex-wrap gap-3">
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className={chunkyGreen}>
        <MessageCircle className="h-4 w-4"/>ابعته واتساب
      </a>
      <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopied(true);}catch{setCopied(false);}}} className={chunkyCream}>
        {copied?<Check className="h-4 w-4"/>:<Copy className="h-4 w-4"/>}{copied?"اتنسخ":"انسخ الكود"}
      </button>
      {canShare&&<button type="button" onClick={()=>{navigator.share({text}).catch(()=>undefined);}} className={chunkyGhost}>
        <Share2 className="h-4 w-4"/>مشاركة
      </button>}
    </div>
    <p className="text-sm text-[#d8bfaa]">أصحابك اللي جم بالكود: <span className="text-lg font-black text-[#fff7ed]">{referral.summary.successfulReferrals.toLocaleString("ar-EG")}</span></p>
  </div>;
  return <div className="mt-5 space-y-4" data-testid="club-referral-code">
    <p className="text-sm text-[#c8b5a6]">شارك الكود ده مع أصحابك. صاحبك ياخد خصم على أول زيارة، وانت تاخد مكافأة لما يدفع أول فاتورة.</p>
    <p dir="ltr" className="select-all rounded-2xl border border-[#e6c5a5]/25 bg-black/20 px-4 py-4 text-center font-mono text-base font-black tracking-wide text-[#fae4d2] sm:text-lg">{code}</p>
    <div className="flex flex-wrap gap-3">
      <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopied(true);}catch{setCopied(false);}}}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ead1b7] px-5 text-sm font-bold text-[#27131b]">
        {copied?<Check className="h-4 w-4"/>:<Copy className="h-4 w-4"/>}{copied?"اتنسخ":"انسخ الكود"}
      </button>
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#e6c5a5]/30 px-5 text-sm font-bold text-[#fae4d2]">
        <MessageCircle className="h-4 w-4"/>ابعته واتساب
      </a>
      {canShare&&<button type="button" onClick={()=>{navigator.share({text}).catch(()=>undefined);}}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#e6c5a5]/30 px-5 text-sm font-bold text-[#fae4d2]">
        <Share2 className="h-4 w-4"/>مشاركة
      </button>}
    </div>
    <p className="text-sm text-[#d8bfaa]">أصحابك اللي جم بالكود: <span className="font-black text-[#fff7ed]">{referral.summary.successfulReferrals.toLocaleString("ar-EG")}</span></p>
  </div>;
}
