import { ClubText, ClubLocalizedMain, ClubLocalizedSection } from "./ClubLocalized";
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock3, ShieldCheck } from 'lucide-react';
import CutClubExperience, {type ClubArea} from "@/components/club/CutClubExperience";
import CutClubAuth from "@/components/club/CutClubAuth";
import CutClubLogout from "@/components/club/CutClubLogout";
import { readCutClubMember } from "@/lib/club/serverCasher";
import { cookies } from "next/headers";
import { configuredMessageConfirmationPhone,messageConfirmationCookieName } from "@/lib/club/messageConfirmation";

export default async function CutClubMemberGateway({area:requested,privateMode=true}:{
  area?:ClubArea;privateMode?:boolean
}){
  // The playful look with Shanabo stays off for customers until CUT_CLUB_FUN_UI_ENABLED is "true".
  const funUi=process.env.CUT_CLUB_FUN_UI_ENABLED==="true";
  // /club with no section opens the playful home (with the referral code); the old look opens the wallet.
  const area:ClubArea=requested??(funUi?"home":"wallet");
  // «إزاي CUT CLUB بيشتغل؟» story ring: on unless CUT_CLUB_STORY_ENABLED is "false".
  const story=process.env.CUT_CLUB_STORY_ENABLED!=="false";
  // «جالك إيه من آخر زيارة» gift: on unless CUT_CLUB_SINCE_LAST_VISIT_ENABLED is "false".
  const sinceLastVisit=process.env.CUT_CLUB_SINCE_LAST_VISIT_ENABLED!=="false";
  if(process.env.CUT_CLUB_WEBSITE_AUTH_ENABLED!=="true"){
    return <CutClubExperience member={null} privateMode={privateMode} initialArea={area} funUi={funUi} story={story}/>;
  }
  const member=await readCutClubMember();
  if(!member){
    const messageEnabled=!!configuredMessageConfirmationPhone();
    const pending=messageEnabled?(await cookies()).get(messageConfirmationCookieName())?.value:null;
    const resumeMessage=typeof pending==="string"&&/^[A-Za-z0-9_-]{43}$/.test(pending);
    return <CutClubAuth story={story} messageEnabled={messageEnabled} resumeMessage={resumeMessage}/>;
  }
  const reviewed=member.linkStatus==="REVIEW_REQUIRED";
  const suspended=member.linkStatus==="SUSPENDED";

  // Verified member keeps an opaque status-only session, but NEVER receives
  // historical balances, vouchers or PII while suspended/unapproved.
  if(reviewed||suspended){
    return <ClubLocalizedMain data-testid="cut-club-account-status"
      className="flex min-h-[85dvh] items-center justify-center bg-[#0d0a0e] px-4 py-12 text-[#f8eddf]">
      <div className="w-full max-w-2xl overflow-hidden rounded-[2rem] border border-[#d6b58d]/20 bg-[#1c121a] shadow-[0_28px_90px_rgba(0,0,0,.32)]">
        <div className="h-1 bg-gradient-to-l from-[#e8cba6] via-[#894456] to-[#42232e]"/>
        <div className="p-7 text-center sm:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#e9c69b]/20 bg-[#e9c69b]/10">
            {suspended?<AlertTriangle size={30} className="text-[#f0bea3]"/>:<Clock3 size={30} className="text-[#eac49a]"/>}
          </div>
          <p dir="ltr" lang="en" className="mt-6 text-xs font-black tracking-[.23em] text-[#d2a983]">CUT CLUB / ACCOUNT STATUS</p>
          <h1 className="mt-3 text-2xl font-black sm:text-4xl">
            {suspended?<ClubText ar="عضويتك موقوفة مؤقتًا" en="Your membership is temporarily suspended"/>:<ClubText ar="عضويتك تحت المراجعة" en="Your membership is under review"/>}
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-sm leading-8 text-[#ccb8ad] sm:text-base">
            {suspended
              ?<ClubText ar="تم إيقاف الوصول إلى CUT CLUB مؤقتًا من الإدارة. لو محتاج تعرف التفاصيل أو تراجع حالة حسابك، تواصل مع فريق CUT Salon." en="Access to CUT CLUB is temporarily suspended. Contact CUT Salon for details or to review your account."/>
              :<ClubText ar="رقم واتساب اتأكد بنجاح. بنراجع ربط عضويتك بسجل العميل الصحيح علشان نحافظ على نقاطك ومكافآتك." en="Your WhatsApp number is verified. We are checking the membership link to protect your coins and rewards."/>}
          </p>
          <div className="mt-7 flex items-start gap-3 rounded-2xl border border-[#dfbd9c]/15 bg-[#0f0b10] p-4 text-start text-sm leading-7 text-[#dcc4ae]">
            <ShieldCheck size={20} className="mt-1 shrink-0 text-[#dec4a6]"/>
            <p><ClubText ar="نقاطك وقسائمك محفوظة. مش هيظهر أي رصيد أو بيانات خاصة لحد ما حالة الحساب تتراجع وتتسمح له بالوصول." en="Your coins and vouchers are protected. No balances or private data are shown until your account is approved."/></p>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href="/" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#e9d0b5] px-6 text-sm font-black text-[#2b1420] transition hover:bg-white">
              <ClubText ar="العودة إلى CUT Salon" en="Back to CUT Salon"/> <ArrowLeft size={16}/>
            </a>
            <CutClubLogout/>
          </div>
        </div>
      </div>
    </ClubLocalizedMain>;
  }

  const linked=member.linkStatus==="ACTIVE";
  return <div>
    {!linked && <ClubLocalizedSection role="status" className="relative z-10 border-b border-emerald-400/20 bg-[#143027] px-5 py-4 text-[#daf6e8]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 size={22} className="mt-1 shrink-0 text-emerald-300"/>
          <div><p className="text-sm font-black"><ClubText ar="عضويتك اتفعّلت بنجاح" en="Your membership is active"/></p>
            <p className="mt-1 text-xs leading-6 text-emerald-100/80">
              <ClubText ar="حسابك مؤكد برقم واتساب. مفيش محفظة قديمة مرتبطة حتى الآن؛ الرصيد هيظهر بعد ربط بياناتك من إدارة CUT Salon أو تسجيل زيارة مؤهلة." en="Your WhatsApp number is verified. Your balance will appear once an existing account is linked or an eligible visit is recorded."/>
            </p></div>
        </div>
        <CutClubLogout/>
      </div>
    </ClubLocalizedSection>}
    <CutClubExperience member={linked?member:null} privateMode={privateMode} initialArea={area} funUi={funUi} story={story} sinceLastVisit={sinceLastVisit}/>
  </div>;
}
