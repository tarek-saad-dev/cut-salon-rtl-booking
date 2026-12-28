"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CalendarDays, Clock, MapPin, Scissors, User, RefreshCw } from "lucide-react";
import MemberBookingActions from "@/components/booking-management/MemberBookingActions";
import BookingLookupPanel from "@/components/booking-management/BookingLookupPanel";
import CutClubAuth from "@/components/club/CutClubAuth";
import { useLanguage } from "@/context/LanguageContext";
import { normalizeBookingCode, isValidBookingCodeShape } from "@/lib/booking-management/display";
import { bookingCalendarLabel, memberUpcomingResponse, sortMemberBookings, type MemberBooking, type MemberUpcoming } from "@/lib/club/memberUpcoming";

type State = { kind:"loading"|"guest"|"link"|"error" } | { kind:"ready";data:MemberUpcoming };
const panel="rounded-2xl border border-cut-burgundy/10 bg-cut-ivory p-4 shadow-sm sm:p-5";
const button="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cut-burgundy px-5 text-sm font-bold text-cut-ivory transition hover:bg-cut-burgundy-dark";
const secondary="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-cut-burgundy/25 px-4 text-sm font-bold text-cut-burgundy";
type Notice = "cancelled"|"rescheduled"|"unavailable";
function BookingCard({booking:b,lang,lockedBy,onLock,onRefresh}:{booking:MemberBooking;lang:"ar"|"en";lockedBy:string|null;onLock:(code:string|null)=>void;onRefresh:(notice:Notice)=>void}){
  const ar=lang==="ar";
  const branch=b.branch?.branchCode==="GLEEM"?(ar?"جليم":"Gleem"):b.branch?.branchCode==="CAMP_CAESAR"?(ar?"كامب شيزار":"Camp Caesar"):b.branch?.branchName;
  const barber=ar?(b.barber?.nameAr||b.barber?.nameEn):(b.barber?.nameEn||b.barber?.nameAr);
  const services=b.services.map(s=>ar?s.nameAr:(s.nameEn||s.nameAr));
  return <article className={panel} data-testid="member-booking-card">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="rounded-full bg-cut-burgundy/[0.07] px-3 py-1 text-xs font-bold text-cut-burgundy">{ar?b.statusLabelAr:b.statusLabel}</span>
      <span className="text-xs font-semibold text-cut-black/60" dir="ltr">{b.code}</span>
    </div>
    <h2 className="mt-3 flex items-start gap-2 break-words text-lg font-black text-cut-burgundy"><Scissors className="mt-0.5 h-5 w-5 shrink-0"/>{services.length?services.join(" + "):(ar?"خدمات الحجز":"Booked services")}</h2>
    <div className="mt-3 space-y-2 text-sm text-cut-black/80">
      <p className="flex items-start gap-2"><CalendarDays className="h-4 w-4 shrink-0"/>{bookingCalendarLabel(b,lang)} {ar?"(القاهرة)":"(Cairo)"}</p>
      {branch&&<p className="flex items-start gap-2"><MapPin className="h-4 w-4 shrink-0"/>{branch}</p>}
      {barber&&<p className="flex items-start gap-2"><User className="h-4 w-4 shrink-0"/>{barber}</p>}
      {b.priceBasis==="BOOKING_SERVICE_SNAPSHOT"&&b.totalDurationMinutes>0&&<p className="flex items-start gap-2"><Clock className="h-4 w-4 shrink-0"/>{b.totalDurationMinutes} {ar?"دقيقة":"min"}</p>}
    </div>
    <p className="mt-4 text-sm font-bold text-cut-burgundy">{b.priceBasis==="BOOKING_SERVICE_SNAPSHOT"?(ar?"قيمة الخدمات: ":"Service subtotal: ")+new Intl.NumberFormat(ar?"ar-EG-u-nu-latn":"en-GB",{maximumFractionDigits:2}).format(b.serviceSubtotal)+(ar?" جنيه":" EGP"):(ar?"أكد السعر مع الفرع":"Confirm price with reception")}</p>
    <MemberBookingActions booking={b} lang={lang} lockedBy={lockedBy} onLock={onLock} onRefresh={onRefresh}/>
  </article>;
}

function BookingPageInner(){
  const {lang,dir}=useLanguage();
  const ar=lang==="ar";
  const searchParams=useSearchParams();
  const code=normalizeBookingCode(searchParams.get("code")??"");
  const initialCode=isValidBookingCodeShape(code)?code:undefined;
  const [legacy,setLegacy]=useState(Boolean(initialCode));
  const [auth,setAuth]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const [state,setState]=useState<State>({kind:"loading"});
  const [lockedBy,setLockedBy]=useState<string|null>(null);
  const lockedRef=useRef<string|null>(null);
  const [notice,setNotice]=useState<Notice|null>(null);
  const onLock=(code:string|null)=>{lockedRef.current=code;setLockedBy(code);};
  const refresh=()=>{if(lockedRef.current!==null)return;setState({kind:"loading"});setAttempt(n=>n+1);};
  const changed=(result:Notice)=>{onLock(null);setNotice(result);refresh();};
  useEffect(()=>{
    if(legacy||auth)return;
    const controller=new AbortController();
    let live=true;
    setState({kind:"loading"});
    fetch("/api/club/booking/upcoming",{credentials:"same-origin",cache:"no-store",signal:controller.signal})
      .then(async r=>{
        const data=await r.json().catch(()=>null);
        if(!live)return;
        if(r.status===401&&data?.code==="SESSION_REQUIRED"){setState({kind:"guest"});return;}
        if(r.status===409&&data?.code==="ACCOUNT_LINK_REQUIRED"){setState({kind:"link"});return;}
        const parsed=memberUpcomingResponse.safeParse(data);
        setState(r.ok&&parsed.success?{kind:"ready",data:parsed.data}:{kind:"error"});
      }).catch(()=>{if(live)setState({kind:"error"});});
    const revalidate=()=>{if(document.visibilityState==="visible"&&live&&lockedRef.current===null){setState({kind:"loading"});setAttempt(n=>n+1);}};
    window.addEventListener("pageshow",revalidate);
    document.addEventListener("visibilitychange",revalidate);
    return ()=>{live=false;controller.abort();window.removeEventListener("pageshow",revalidate);document.removeEventListener("visibilitychange",revalidate);};
  },[attempt,legacy,auth]);
  if(auth)return <CutClubAuth onVerified={()=>{setAuth(false);refresh();}}/>;
  return <main dir={dir} lang={lang} className="min-h-[80svh] bg-cut-soft-ivory text-cut-black">
    <div className="mx-auto max-w-3xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-7 sm:pt-10">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="font-heading text-3xl font-black text-cut-burgundy">{ar?"حجوزاتي":"My bookings"}</h1>
          <p className="mt-2 text-sm text-cut-black/65">{ar?"تابع مواعيدك القادمة من حسابك.":"Your upcoming appointments, in one place."}</p></div>
        <Link href="/book" className={button}>{ar?"احجز ميعاد جديد":"Book now"}</Link>
      </div>
      {notice&&<p role="status" className={panel+" mb-4 text-sm"}>{notice==="cancelled"?(ar?"تم تأكيد إلغاء الحجز من السيستم.":"Cancellation confirmed by the booking system."):notice==="rescheduled"?(ar?"تم تأكيد الموعد الجديد من السيستم.":"New time confirmed by the booking system."):(ar?"تعذر تنفيذ الإجراء. راجع الحجوزات المحدثة أو تواصل مع الاستقبال.":"This action could not be completed. Review refreshed bookings or contact reception.")}</p>}
      {legacy ? <section className={panel} aria-label={ar?"البحث بالكود":"Booking code lookup"}>
        <button type="button" className={secondary+" mb-4"} onClick={()=>{setLegacy(false);refresh();}}>{ar?"العودة إلى حجوزاتي":"Back to my bookings"}</button>
        <BookingLookupPanel initialCode={initialCode} surface="brand" readOnly/>
      </section> : <>
        {state.kind==="loading"&&<p className={panel} role="status">{ar?"جاري تحميل حجوزاتك…":"Loading your bookings…"}</p>}
        {state.kind==="guest"&&<section className={panel}>
          <h2 className="font-bold text-cut-burgundy">{ar?"سجّل دخولك لعرض حجوزاتك":"Sign in to view your bookings"}</h2>
          <p className="my-3 text-sm text-cut-black/65">{ar?"استخدم حسابك الحالي وتحقق برقم واتساب.":"Use your existing account and verify with WhatsApp."}</p>
          <button type="button" className={button} onClick={()=>setAuth(true)}>{ar?"تسجيل الدخول":"Sign in"}</button>
        </section>}
        {state.kind==="link"&&<section className={panel} role="status"><h2 className="font-bold">{ar?"الحساب يحتاج ربط البيانات":"Account link required"}</h2>
          <p className="my-3 text-sm">{ar?"تواصل مع الاستقبال لربط حسابك بسجل العميل الصحيح؛ لن تظهر بيانات الحجز قبل الربط.":"Contact reception to link your account to the correct customer record. No appointment details are shown before linking."}</p>
          <button type="button" className={secondary} onClick={refresh}>{ar?"إعادة المحاولة":"Try again"}</button></section>}
        {state.kind==="error"&&<section className={panel} role="alert"><p>{ar?"تعذر تحميل حجوزاتك مؤقتًا.":"Your bookings could not be loaded right now."}</p>
          <button type="button" className={secondary+" mt-3"} onClick={refresh}><RefreshCw className="h-4 w-4"/>{ar?"إعادة المحاولة":"Try again"}</button></section>}
        {state.kind==="ready"&&<section aria-label={ar?"الحجوزات القادمة":"Upcoming appointments"} className="space-y-3">
          <div className="flex items-center justify-between gap-2"><h2 className="font-bold text-cut-burgundy">{ar?"الحجوزات القادمة":"Upcoming appointments"} ({state.data.meta.count})</h2>
            <button type="button" className={secondary} disabled={lockedBy!==null} onClick={()=>{setNotice(null);refresh();}}><RefreshCw className="h-4 w-4"/>{ar?"تحديث":"Refresh"}</button></div>
          {state.data.bookings.length===0&&<p className={panel}>{ar?"مفيش حجوزات قادمة.":"You have no upcoming appointments."}</p>}
          {sortMemberBookings(state.data.bookings).map(b=><BookingCard booking={b} lang={lang} key={b.code} lockedBy={lockedBy} onLock={onLock} onRefresh={changed}/>)}
          {state.data.meta.hasMore&&<p className="text-sm text-cut-black/65">{ar?"دي أقرب 25 حجز؛ تواصل مع الاستقبال لو محتاج باقي الحجوزات.":"Showing the next 25 appointments; contact reception for the rest."}</p>}
        </section>}
        <div className="mt-6 border-t border-cut-burgundy/10 pt-4"><button type="button" className="min-h-11 text-sm font-semibold text-cut-burgundy underline underline-offset-4" disabled={lockedBy!==null} onClick={()=>{setLegacy(true);setNotice(null);setState({kind:"loading"});}}>{ar?"البحث بكود حجز سابق":"Look up a booking by code"}</button></div>
      </>}
    </div>
  </main>;
}
export default function BookingPage(){
  return <Suspense fallback={<main className="min-h-[80svh] bg-cut-soft-ivory" aria-busy="true"/>}><BookingPageInner/></Suspense>;
}
