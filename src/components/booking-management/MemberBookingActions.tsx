"use client";
import { useRef,useState } from "react";
import { memberActionAvailable,type MemberBooking } from "@/lib/club/memberUpcoming";
import { memberCancelResponse,memberConfirmResponse,memberPreviewResponse,memberSlotLabel,sameBookingSlot,memberRescheduleRequest,type CancelCommand,type RescheduleCommand,type PreviewOffer } from "@/lib/club/memberBookingActions";

type Mode="cancel"|"reschedule";
type Command={kind:"cancel";body:CancelCommand}|{kind:"reschedule";body:Extract<RescheduleCommand,{action:"confirm"}>};
type Props={booking:MemberBooking;lang:"ar"|"en";lockedBy:string|null;onLock:(code:string|null)=>void;onRefresh:(notice:"cancelled"|"rescheduled"|"unavailable")=>void};
const primary="min-h-11 rounded-lg bg-cut-burgundy px-4 py-2 text-xs font-bold text-cut-ivory disabled:opacity-50";
const secondary="min-h-11 rounded-lg border border-cut-burgundy/25 px-4 py-2 text-xs font-bold text-cut-burgundy disabled:opacity-50";
const blocked="min-h-11 rounded-lg border border-cut-black/10 px-3 py-2 text-xs text-cut-black/50";
const input="w-full min-w-0 min-h-11 rounded-lg border border-cut-burgundy/20 bg-cut-soft-ivory px-3 text-sm";
async function call(path:string,body:unknown){
  const response=await fetch(path,{method:"POST",credentials:"same-origin",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  return {status:response.status,ok:response.ok,data:await response.json().catch(()=>null) as unknown};
}
export default function MemberBookingActions({booking:b,lang,lockedBy,onLock,onRefresh}:Props){
  const ar=lang==="ar",t=(a:string,e:string)=>ar?a:e;
  const canCancel=memberActionAvailable(b,"cancel"),canMove=memberActionAvailable(b,"reschedule");
  const [mode,setMode]=useState<Mode|null>(null);
  const [date,setDate]=useState(b.workDate??"");
  const [time,setTime]=useState(b.time??"");
  const [offset,setOffset]=useState<0|1>(b.dayOffset??0);
  const [offer,setOffer]=useState<PreviewOffer|null>(null);
  const [busy,setBusy]=useState(false);
  const [unknown,setUnknown]=useState(false);
  const [error,setError]=useState("");
  const lock=useRef(false);
  const command=useRef<Command|null>(null);
  const other=lockedBy!==null&&lockedBy!==b.code;
  const busySet=(value:boolean)=>{lock.current=value;setBusy(value);};
  const open=(next:Mode)=>{
    if(other||lock.current||mode||!(next==="cancel"?canCancel:canMove))return;
    onLock(b.code);setMode(next);setError("");setUnknown(false);setOffer(null);command.current=null;
  };
  const close=()=>{
    if(lock.current||unknown)return;
    setMode(null);setOffer(null);setError("");command.current=null;onLock(null);
  };
  const change=()=>{setOffer(null);setError("");};
  const preview=async()=>{
    if(lock.current||!canMove||unknown||command.current!==null)return;
    const body={action:"preview" as const,code:b.code,workDate:date,time,dayOffset:offset};
    if(!memberRescheduleRequest.safeParse(body).success){setError(t("اختار يوم ووقت صحيحين.","Choose a valid date and time."));return;}
    if(b.workDate===date&&b.time===time&&b.dayOffset===offset){setError(t("اختار ميعاد مختلف.","Choose a different time."));return;}
    setOffer(null);setError("");busySet(true);
    try{
      const r=await call("/api/club/booking/reschedule",body);
      if(r.status===401||r.status===404){onRefresh("unavailable");return;}
      const result=memberPreviewResponse.safeParse(r.data);
      if(!r.ok||!result.success||result.data.preview.code!==b.code||!sameBookingSlot(result.data.preview,{date,time,dayOffset:offset})||result.data.preview.durationMinutes!==b.totalDurationMinutes||result.data.preview.expiresAtMs<=Date.now()){
        setError(t("الموعد غير متاح أو تغير. جرّب يوم ووقت مختلفين أو تواصل مع الاستقبال.","This time is unavailable or changed. Try a different time or contact reception."));return;
      }
      setOffer(result.data.preview);
    }catch{setError(t("تعذر التحقق من الموعد. جرّب تاني.","Could not check this time. Try again."));}
    finally{busySet(false);}
  };
  const confirm=async()=>{
    if(lock.current||!mode||(mode==="cancel"?!canCancel:!canMove))return;
    if(!command.current){
      if(mode==="reschedule"&&(!offer||offer.expiresAtMs<=Date.now())){setOffer(null);setError(t("صلاحية المراجعة انتهت. تحقق من الموعد تاني.","The offer expired. Check the time again."));return;}
      try{const requestId=crypto.randomUUID();
        command.current=mode==="cancel"?{kind:"cancel",body:{code:b.code,requestId}}:
          {kind:"reschedule",body:{action:"confirm",code:b.code,offerToken:offer!.offerToken,requestId}};
      }catch{setError(t("تعذر بدء الطلب. جرّب تاني.","Could not start the request. Try again."));return;}
    }
    const current=command.current;
    busySet(true);setError("");
    try{
      const r=await call(current.kind==="cancel"?"/api/club/booking/cancel":"/api/club/booking/reschedule",current.body);
      if([400,401,403,404,409].includes(r.status)){onRefresh("unavailable");return;}
      if(r.ok&&current.kind==="cancel"){
        const result=memberCancelResponse.safeParse(r.data);
        if(result.success&&result.data.cancellation.code===b.code){onRefresh("cancelled");return;}
      }
      if(r.ok&&current.kind==="reschedule"&&offer){
        const result=memberConfirmResponse.safeParse(r.data);
        if(result.success&&result.data.reschedule.code===b.code&&sameBookingSlot(result.data.reschedule,offer)){onRefresh("rescheduled");return;}
      }
      // Timeout/503/malformed reply may hide a committed result. Retry EXACT same request, never a new ID.
      setUnknown(true);setError(t("مش قادرين نأكد نتيجة الطلب. أعد نفس الطلب، أو اتصل بالاستقبال قبل أي تعديل جديد.","We could not confirm the outcome. Retry the same request or contact reception before making another change."));
    }catch{
      setUnknown(true);setError(t("مش قادرين نأكد نتيجة الطلب. أعد نفس الطلب، أو اتصل بالاستقبال قبل أي تعديل جديد.","We could not confirm the outcome. Retry the same request or contact reception before making another change."));
    }finally{busySet(false);}
  };
  const tel=b.branch?.phone&&/^\+?[\d\s-]{5,24}$/.test(b.branch.phone)?"tel:"+b.branch.phone.replace(/[\s-]/g,""):null;
  return <div className="mt-4 border-t border-cut-burgundy/10 pt-3" data-testid="member-booking-actions">
    {(!canCancel||!canMove)&&<p className="text-xs leading-6 text-cut-black/65">{!canCancel&&!canMove?t("للتعديل أو الإلغاء تواصل مع الاستقبال؛ غير متاحين إلكترونيًا حاليًا.","To reschedule or cancel, contact reception; online changes are not available yet."):t("للإجراء غير المتاح إلكترونيًا، تواصل مع الاستقبال.","For unavailable online actions, contact reception.")}</p>}
    <div className="mt-2 flex flex-wrap gap-2">
      <button type="button" disabled={!canMove||other||mode!==null} className={canMove?secondary:blocked} onClick={()=>open("reschedule")}>{t("تعديل","Reschedule")}</button>
      <button type="button" disabled={!canCancel||other||mode!==null} className={canCancel?secondary:blocked} onClick={()=>open("cancel")}>{t("إلغاء","Cancel")}</button>
      {tel&&<a className={secondary+" inline-flex items-center"} href={tel}>{t("اتصل بالفرع","Call branch")}</a>}
    </div>
    {mode&&<section className="mt-3 min-w-0 rounded-xl border border-cut-burgundy/15 bg-cut-soft-ivory p-3 sm:p-4" aria-label={mode==="cancel"?t("تأكيد الإلغاء","Confirm cancellation"):t("اختيار موعد جديد","Choose a new time")}>
      {mode==="cancel"?<>
        <h3 className="text-sm font-black text-cut-burgundy">{t("إلغاء الحجز؟","Cancel this booking?")}</h3>
        <p className="my-3 text-xs leading-6">{t("سيتم إلغاء هذا الموعد بعد تأكيدك فقط.","This appointment is cancelled only after your confirmation.")} <span dir="ltr">{b.code}</span></p>
      </>:<>
        <h3 className="text-sm font-black text-cut-burgundy">{t("تغيير اليوم أو الوقت","Change date or time")}</h3>
        <p className="my-2 text-xs leading-6">{t("نفس الفرع والحلاق والخدمات والسعر. اختار وقت، وبعد التأكد من توافره راجع الموعد قبل التأكيد.","Same branch, barber, services and price. Choose a time, check its availability, then review before confirming.")}</p>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <label className="grid min-w-0 gap-1 text-xs font-bold">{t("يوم عمل الفرع","Salon business day")}<input type="date" dir="ltr" className={input} value={date} onChange={e=>{setDate(e.target.value);change();}} disabled={busy||unknown}/></label>
          <label className="grid min-w-0 gap-1 text-xs font-bold">{t("الوقت بتوقيت القاهرة","Time in Cairo")}<input type="time" dir="ltr" className={input} value={time} onChange={e=>{setTime(e.target.value);change();}} disabled={busy||unknown}/></label>
        </div>
        <label className="mt-3 flex items-center gap-2 text-xs"><input type="checkbox" checked={offset===1} onChange={e=>{setOffset(e.target.checked?1:0);change();}} disabled={busy||unknown}/>{t("بعد منتصف الليل لليوم المحدد","After midnight of the selected business day")}</label>
        {!offer&&!unknown&&<button type="button" disabled={busy||!date||!time} className={secondary+" mt-3"} onClick={()=>void preview()}>{busy?t("جاري التحقق…","Checking…"):t("تحقق من الموعد","Check availability")}</button>}
        {offer&&<div className="mt-3 rounded-lg border border-cut-burgundy/15 bg-cut-ivory p-3" data-testid="member-reschedule-offer">
          <p className="text-xs font-semibold">{t("الموعد الجديد","New appointment")}</p>
          <p className="mt-1 text-sm font-bold text-cut-burgundy">{memberSlotLabel(offer,lang)}</p>
          <p className="mt-1 text-xs">{offer.durationMinutes} {t("دقيقة","min")} · {t("لن يتغير الحجز القديم قبل التأكيد.","Your original booking remains until confirmation.")}</p>
        </div>}
      </>}
      {error&&<p role="alert" className="mt-3 text-xs leading-6 text-cut-burgundy">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {(mode==="cancel"||offer)&&<button type="button" disabled={busy} className={primary} onClick={()=>void confirm()}>{busy?t("جاري التنفيذ…","Working…"):unknown?t("أعد نفس الطلب","Retry same request"):mode==="cancel"?t("تأكيد الإلغاء","Confirm cancellation"):t("تأكيد الموعد الجديد","Confirm new time")}</button>}
        {!unknown&&<button type="button" disabled={busy} className={secondary} onClick={close}>{t("رجوع","Go back")}</button>}
        {unknown&&tel&&<a className={secondary+" inline-flex items-center"} href={tel}>{t("اتصل بالاستقبال","Call reception")}</a>}
      </div>
    </section>}
  </div>;
}
