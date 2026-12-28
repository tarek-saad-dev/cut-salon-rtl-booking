import type { AvailableSlot, BookingPlan, BookingService, ServicesCatalog } from "@/lib/booking-api/types";
import type { searchNearestBranchSlots, NearestCatalogContext } from "./nearest-branch-search";
import type { NearestBranchSlot } from "./nearest-branch-comparison";

const haircutLabels = new Set(["hair cut", "haircut", "حلاقة شعر"]);
function normalizeLabel(value:string) {return value.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();}
function isExactHaircut(s: BookingService): boolean {
 const labels=[s.name,s.nameAr,s.nameEn].filter((label):label is string=>typeof label==="string"&&!!label.trim());
 return labels.length>0&&labels.every(label=>haircutLabels.has(normalizeLabel(label)))&&s.isBookableOnline===true&&
   !s.isPackage&&!s.groomContextOnly&&Number.isSafeInteger(s.id)&&s.id>0&&Number.isFinite(s.price)&&s.price>0&&
   Number.isSafeInteger(s.durationMinutes)&&s.durationMinutes>0;
}
/** No guessed ID, ranking alias, or fallback to a paid upgrade. */
export function resolveStandardHaircut(services:readonly BookingService[]):BookingService|null {
 const matches=services.filter(isExactHaircut);
 return matches.length===1&&services.filter(s=>s.id===matches[0].id).length===1?matches[0]:null;
}
export type QuickNearestOption={slot:NearestBranchSlot;service:BookingService;catalog:ServicesCatalog};
const codeOf=(value:string)=>value.trim().toUpperCase();
function slotOrder(slot:NearestBranchSlot):number {
 const [hours,minutes]=slot.time.split(":").map(Number);
 return Date.parse(slot.businessDate+"T00:00:00Z")+(slot.dayOffset*1440+hours*60+minutes)*60000;
}
/** Each branch's own proven service, price and duration; no merged cross-branch service fallback. */
export async function collectQuickNearestOptions(
 contexts:readonly NearestCatalogContext[], from:string,
 search:typeof searchNearestBranchSlots, notBefore:number=Number.NEGATIVE_INFINITY,
):Promise<{options:QuickNearestOption[];partial:boolean}>{
 const rows=await Promise.all(contexts.map(async ctx=>{
  if(ctx.status==="not_eligible")return {option:null,partial:false};
  if(ctx.status!=="ok")return {option:null,partial:true};
  const service=resolveStandardHaircut(ctx.catalog.services);
  if(!service)return {option:null,partial:true};
  try{
   const result=await search([ctx],[service.id],from);
   const slot=result.slots.find(s=>s.available&&codeOf(s.branchCode)===codeOf(ctx.branchCode)&&slotOrder(s)>=notBefore);
   const stale=result.slots.some(s=>slotOrder(s)<notBefore);
   return {option:slot?{slot,service,catalog:ctx.catalog}:null,partial:result.partial||stale};
  }catch{return {option:null,partial:true};}
 }));
 const options=rows.flatMap(row=>row.option?[row.option]:[]);
 options.sort((a,b)=>slotOrder(a.slot)-slotOrder(b.slot)||codeOf(a.slot.branchCode).localeCompare(codeOf(b.slot.branchCode)));
 return {options,partial:rows.some(row=>row.partial)};
}
/** The exact slot/service must remain bound to the authoritative plan. Price/duration may
 * change, but the existing review explicitly displays final terms before submission. */
export function quickPlanMatchesSelection(plan:BookingPlan,branchCode:string,slot:AvailableSlot,serviceId:number):boolean {
 const evidence=plan.appointmentEvidence;
 const item=plan.plan.length===1?plan.plan[0]:null;
 return !!plan.planToken&&!!evidence&&codeOf(evidence.branchCode)===codeOf(branchCode)&&
   codeOf(plan.branchCode??"")===codeOf(branchCode)&&evidence.date===slot.businessDate&&
   evidence.time===slot.time&&evidence.dayOffset===slot.dayOffset&&!!item&&item.serviceId===serviceId&&item.date===evidence.date&&item.startTime===evidence.time&&
   evidence.serviceId===serviceId&&evidence.totalPrice===plan.totalPrice&&evidence.totalDurationMinutes===plan.totalDurationMinutes&&
   evidence.servicePrice===item.price&&evidence.serviceDurationMinutes===item.durationMinutes&&
   Number.isFinite(plan.totalPrice)&&plan.totalPrice>=0&&Number.isSafeInteger(plan.totalDurationMinutes)&&plan.totalDurationMinutes>0&&
   Number.isFinite(item.price)&&item.price>=0&&Number.isSafeInteger(item.durationMinutes)&&item.durationMinutes>0;
}
