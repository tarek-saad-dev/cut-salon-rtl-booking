import { z } from "zod";
const str = z.string().max(500);
const nullable = str.nullable();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s => {
  const d = new Date(s + "T00:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === s;
}).nullable();
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).nullable();
const instant = z.string().datetime().nullable();
const amount = z.number().finite().nonnegative().max(Number.MAX_SAFE_INTEGER);
const id = z.number().int().positive().safe();
const booking = z.object({
  code:z.string().regex(/^BK-[A-HJ-NP-Z2-9]{4,12}$/i),
  status:str,statusLabel:str,statusLabelAr:str,
  branch:z.object({branchCode:str,branchName:str,address:nullable,phone:nullable}).strict().nullable(),
  barber:z.object({empId:id.nullable(),nameAr:nullable,nameEn:nullable,imageUrl:nullable}).strict().nullable(),
  workDate:day,calendarDate:day,time,dayOffset:z.union([z.literal(0),z.literal(1)]).nullable(),
  startDateTime:instant,endDateTime:instant,dateSource:z.enum(["canonical","legacy_derived","ambiguous"]),
  services:z.array(z.object({serviceId:id,nameAr:str,nameEn:nullable,price:amount,durationMinutes:amount,
    snapshotSource:z.enum(["booking_detail","legacy_catalog_fallback"])}).strict()).max(100),
  totalDurationMinutes:amount,serviceSubtotal:amount,currency:z.literal("EGP"),
  priceBasis:z.enum(["BOOKING_SERVICE_SNAPSHOT","LEGACY_OR_INCOMPLETE"]),
  // Eligibility comes only from the signed account response; an inconsistent pair is never actionable.
  canCancel:z.boolean(),canReschedule:z.boolean(),
  actionAvailability:z.object({cancel:z.enum(["CONTACT_RECEPTION","AVAILABLE"]),reschedule:z.enum(["CONTACT_RECEPTION","AVAILABLE"])}).strict()
}).strict();
export const memberUpcomingResponse = z.object({ok:z.literal(true),bookings:z.array(booking).max(25),
  meta:z.object({count:z.number().int().min(0).max(25),hasMore:z.boolean()}).strict()
}).strict().refine(r => r.meta.count===r.bookings.length && new Set(r.bookings.map(b=>b.code.toUpperCase())).size===r.bookings.length);
export type MemberBooking = z.infer<typeof booking>;
export type MemberUpcoming= z.infer<typeof memberUpcomingResponse>;
const cairo = new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
function localDateTime(b:MemberBooking):{date:string;time:string}|null{
  if(b.dateSource==="ambiguous") return null;
  if(b.startDateTime){
    const p=cairo.formatToParts(new Date(b.startDateTime));
    const part=(key:string)=>p.find(x=>x.type===key)?.value??"";
    return {date:part("year")+"-"+part("month")+"-"+part("day"),time:part("hour")+":"+part("minute")};
  }
  return b.calendarDate && b.time ? {date:b.calendarDate,time:b.time}:null;
}
export function sortMemberBookings(items:MemberBooking[]){
  const key=(b:MemberBooking)=>{const local=localDateTime(b);return local ? local.date+"T"+local.time : "~";};
  return [...items].sort((a,b)=>{const ka=key(a),kb=key(b);return (ka<kb?-1:ka>kb?1:0)||a.code.localeCompare(b.code);});
}
export function bookingCalendarLabel(b:MemberBooking,lang:"ar"|"en"){
  const local=localDateTime(b);
  if(!local)return lang==="ar"?"أكد الموعد مع الفرع":"Confirm time with reception";
  const date = new Intl.DateTimeFormat(lang==="ar"?"ar-EG-u-nu-latn":"en-GB",{timeZone:"UTC",weekday:"short",day:"numeric",month:"long",year:"numeric"}).format(new Date(local.date+"T12:00:00Z"));
  const [h,m]=local.time.split(":").map(Number);
  return date+" · "+(h%12||12)+":"+String(m).padStart(2,"0")+" "+(h>=12?(lang==="ar"?"م":"PM"):(lang==="ar"?"ص":"AM"));
}

export function memberActionAvailable(booking:MemberBooking,action:"cancel"|"reschedule"){
  return (action==="cancel"?booking.canCancel:booking.canReschedule)===true&&booking.actionAvailability[action]==="AVAILABLE";
}
