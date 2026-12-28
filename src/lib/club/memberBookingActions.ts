import { z } from "zod";
const code=z.string().regex(/^BK-[A-HJ-NP-Z2-9]{4,12}$/i);
const requestId=z.string().uuid();
const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{
  const d=new Date(s+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s;
});
const time=z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const dayOffset=z.union([z.literal(0),z.literal(1)]);
const offerToken=z.string().min(1).max(8192);
export const memberCancelRequest=z.object({code,requestId}).strict();
const previewRequest=z.object({action:z.literal("preview"),code,workDate:day,time,dayOffset}).strict();
const confirmRequest=z.object({action:z.literal("confirm"),code,offerToken,requestId}).strict();
export const memberRescheduleRequest=z.discriminatedUnion("action",[previewRequest,confirmRequest]);
export const memberCancelResponse=z.object({ok:z.literal(true),cancellation:z.object({code,status:z.literal("cancelled"),cancelledAt:z.string().datetime().nullable(),idempotentReplay:z.boolean()}).strict()}).strict();
export const memberPreviewResponse=z.object({ok:z.literal(true),preview:z.object({code,date:day,time,dayOffset,durationMinutes:z.number().int().positive().safe(),offerToken,expiresAtMs:z.number().int().positive().safe()}).strict()}).strict();
export const memberConfirmResponse=z.object({ok:z.literal(true),reschedule:z.object({code,status:z.literal("confirmed"),date:day,time,dayOffset,idempotentReplay:z.boolean()}).strict()}).strict();
export type CancelCommand=z.infer<typeof memberCancelRequest>;
export type RescheduleCommand=z.infer<typeof memberRescheduleRequest>;
export type PreviewOffer=z.infer<typeof memberPreviewResponse>["preview"];
export type BookingSlot={date:string;time:string;dayOffset:0|1};
/** Business workDate is preserved in the contract; display the actual Cairo calendar date. */
export function memberSlotLabel(slot:BookingSlot,lang:"ar"|"en"){
  const date=new Date(slot.date+"T12:00:00Z");
  date.setUTCDate(date.getUTCDate()+slot.dayOffset);
  const dayLabel=new Intl.DateTimeFormat(lang==="ar"?"ar-EG-u-nu-latn":"en-GB",{timeZone:"UTC",weekday:"short",day:"numeric",month:"long",year:"numeric"}).format(date);
  const [h,m]=slot.time.split(":").map(Number);
  return dayLabel+" · "+(h%12||12)+":"+String(m).padStart(2,"0")+" "+(h>=12?(lang==="ar"?"م":"PM"):(lang==="ar"?"ص":"AM"));
}
export function sameBookingSlot(a:BookingSlot,b:BookingSlot){
  return a.date===b.date&&a.time===b.time&&a.dayOffset===b.dayOffset;
}
