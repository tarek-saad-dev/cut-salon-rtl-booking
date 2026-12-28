import type { AvailableSlot } from "@/lib/booking-api/types";

export type NearestBranch = { branchCode:string; branchName:string; timezone:string };
export type BranchSlotEvidence = NearestBranch & (
  | {status:"ok";partial?:boolean;days:ReadonlyArray<{businessDate:string;slots:ReadonlyArray<AvailableSlot>}>}
  | {status:"failed"|"not_eligible"}
);
export type NearestBranchSlot = AvailableSlot & {
  branchCode:string; branchName:string; businessDate:string; date:string; dayOffset:0|1;
};
export type NearestBranchComparison = { slots:NearestBranchSlot[]; partial:boolean; failedBranchCodes:string[] };
const codeOf=(value:unknown)=>typeof value==="string"?value.trim().toUpperCase():"";
function dateMs(value:unknown):number|null {
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
  const n=Date.parse(value+"T00:00:00Z");
  return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n:null;
}
function timeMinutes(value:unknown):number|null {
  if(typeof value!=="string"||!/^\d{2}:\d{2}$/.test(value))return null;
  const [h,m]=value.split(":").map(Number);
  return h<24&&m<60?h*60+m:null;
}
/** Order validated Cairo wall-clock slots without changing the business-date identity. */
export function nearestSlotOrder(slot:NearestBranchSlot):number {
  return Date.parse(slot.businessDate+"T00:00:00Z")+(slot.dayOffset*1440+Number(slot.time.slice(0,2))*60+Number(slot.time.slice(3,5)))*60000;
}
/** Compare only proven results returned for requested Cairo branches.
 * BusinessDate remains unchanged for checkout; the ordering key applies dayOffset.
 * Missing/ambiguous or malformed evidence is partial, never a guessed available time.
 */
export function summarizeNearestBranchSlots(requested:readonly NearestBranch[],evidence:readonly BranchSlotEvidence[]):NearestBranchComparison {
  const groups=new Map<string,BranchSlotEvidence[]>();
  const failures=new Set<string>();
  const requestedCodes=new Set<string>();
  const candidates:Array<{slot:NearestBranchSlot;order:number}>=[];
  const seenSlots=new Set<string>();
  for(const branch of requested){
    const key=codeOf(branch.branchCode);
    if(!key||requestedCodes.has(key))failures.add(key||"unknown");
    requestedCodes.add(key);
  }
  for(const result of evidence){
    const key=codeOf(result.branchCode);
    if(!requestedCodes.has(key))continue;
    const list=groups.get(key)??[];list.push(result);groups.set(key,list);
  }
  for(const branch of requested){
    const key=codeOf(branch.branchCode);
    const results=groups.get(key);
    if(!key||failures.has(key)||results?.length!==1||branch.timezone!=="Africa/Cairo"){
      failures.add(key||"unknown");continue;
    }
    const result=results[0];
    if(result.timezone!==branch.timezone||result.status==="failed"){failures.add(key);continue;}
    if(result.status==="not_eligible")continue;
    if(result.status!=="ok"||!Array.isArray(result.days)){failures.add(key);continue;}
    if(result.partial===true)failures.add(key);
    for(const day of result.days){
      const base=dateMs(day.businessDate);
      if(base===null||!Array.isArray(day.slots)){failures.add(key);continue;}
      for(const slot of day.slots){
        if(!slot||typeof slot!=="object"){failures.add(key);continue;}
        if(slot.available===false)continue;
        const minute=timeMinutes(slot.time), offset=slot.dayOffset;
        if(slot.available!==true||minute===null||(offset!==0&&offset!==1)||
          (slot.branchCode!=null&&codeOf(slot.branchCode)!==key)||
          (slot.businessDate!=null&&slot.businessDate!==day.businessDate)){
          failures.add(key);continue;
        }
        const identity=JSON.stringify([key,day.businessDate,offset,slot.time]);
        if(seenSlots.has(identity))continue;
        seenSlots.add(identity);
        candidates.push({order:base+(offset*1440+minute)*60000,slot:{
          time:slot.time,available:true,dayOffset:offset,branchCode:branch.branchCode,branchName:branch.branchName,
          businessDate:day.businessDate,date:day.businessDate,
          ...(typeof slot.durationMinutes==="number"&&slot.durationMinutes>0?{durationMinutes:slot.durationMinutes}:{}),
          ...(typeof slot.empId==="number"&&Number.isSafeInteger(slot.empId)&&slot.empId>0?{empId:slot.empId}:{}),
        }});
      }
    }
  }
  candidates.sort((a,b)=>a.order-b.order||codeOf(a.slot.branchCode).localeCompare(codeOf(b.slot.branchCode))||
    a.slot.businessDate.localeCompare(b.slot.businessDate)||a.slot.dayOffset-b.slot.dayOffset);
  return {slots:candidates.map(c=>c.slot),partial:failures.size>0,failedBranchCodes:[...failures].sort()};
}
