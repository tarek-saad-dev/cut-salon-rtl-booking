import { getBookingConfig, getServices } from "@/lib/booking-api/services";
import { getAvailableDays, getAvailableSlots } from "@/lib/booking-api/availability";
import type { BookingService, BookingServiceCategory, ServicesCatalog, AvailableSlot } from "@/lib/booking-api/types";
import { summarizeNearestBranchSlots, nearestSlotOrder, type BranchSlotEvidence, type NearestBranch, type NearestBranchComparison } from "./nearest-branch-comparison";

export type NearestCatalogContext=NearestBranch&(
  |{status:"ok";catalog:ServicesCatalog}
  |{status:"not_eligible"|"failed"}
);
const branchKey=(code:string)=>code.trim().toUpperCase();
const validId=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>0;
const actualDate=(value:unknown):value is string=>{
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const n=Date.parse(value+"T00:00:00Z");
  return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value;
};
const validService=(s:BookingService)=>validId(s.id)&&s.isBookableOnline===true&&
  typeof s.price==="number"&&Number.isFinite(s.price)&&s.price>=0&&
  Number.isSafeInteger(s.durationMinutes)&&s.durationMinutes>0;
async function inPairs<T,R>(input:readonly T[],fn:(item:T)=>Promise<R>):Promise<R[]>{
  const result:R[]=[];
  for(let i=0;i<input.length;i+=2)result.push(...await Promise.all(input.slice(i,i+2).map(fn)));
  return result;
}

/** Only public branch APIs, never a write and never an inferred catalog from another branch. */
export async function loadNearestCatalogs(branches:readonly NearestBranch[]):Promise<NearestCatalogContext[]> {
  const counts=new Map<string,number>();
  for(const b of branches){const key=branchKey(b.branchCode);counts.set(key,(counts.get(key)??0)+1);}
  return inPairs(branches,async branch=>{
    if(!branchKey(branch.branchCode)||counts.get(branchKey(branch.branchCode))!==1||branch.timezone!=="Africa/Cairo")return {...branch,status:"failed" as const};
    try{
      const {data:config}=await getBookingConfig(branch.branchCode);
      if(!config||config.salon?.timezone!==branch.timezone||config.salon?.currency!=="EGP"||
        typeof config.salon?.bookingEnabled!=="boolean"||typeof config.settings?.allowNearestBarber!=="boolean")
        return {...branch,status:"failed" as const};
      if(!config.salon.bookingEnabled||!config.settings.allowNearestBarber)return {...branch,status:"not_eligible" as const};
      const {data:catalog}=await getServices(branch.branchCode);
      if(!catalog||!Array.isArray(catalog.services)||!Array.isArray(catalog.categories))return {...branch,status:"failed" as const};
      const services=catalog.services.filter(s=>s.isBookableOnline===true);
      if(services.some(s=>!validService(s))||new Set(services.map(s=>s.id)).size!==services.length)return {...branch,status:"failed" as const};
      return {...branch,status:"ok" as const,catalog:{...catalog,services}};
    }catch{return {...branch,status:"failed" as const};}
  });
}

export function buildNearestServiceCatalog(contexts:readonly NearestCatalogContext[]):{
  catalog:ServicesCatalog;serviceBranches:Record<number,string[]>;conflictingServiceIds:number[];partial:boolean;
}{
  const rows=new Map<number,{service:BookingService;branches:string[];category:BookingServiceCategory|undefined}>();
  const conflicts=new Set<number>();
  for(const context of contexts){
    if(context.status!=="ok")continue;
    for(const service of context.catalog.services){
      if(!validService(service))continue;
      const prior=rows.get(service.id);
      const cat=context.catalog.categories.find(c=>c.services.some(s=>s.id===service.id));
      if(!prior){rows.set(service.id,{service,branches:[context.branchCode],category:cat});continue;}
      if(prior.service.price!==service.price||prior.service.durationMinutes!==service.durationMinutes||
        prior.service.categoryId!==service.categoryId){conflicts.add(service.id);continue;}
      if(!prior.branches.some(code=>branchKey(code)===branchKey(context.branchCode)))prior.branches.push(context.branchCode);
      if(prior.service.bookingRecommendationRank!==service.bookingRecommendationRank){
        const {bookingRecommendationRank:_,...withoutRank}=prior.service;prior.service=withoutRank;
      }
    }
  }
  const groups=new Map<string,BookingServiceCategory>();
  const serviceBranches:Record<number,string[]>={};
  const services:BookingService[]=[];
  for(const [id,{service,branches,category}] of rows){
    if(conflicts.has(id))continue;
    services.push(service);serviceBranches[id]=[...branches];
    const catId=category?.id||service.categoryId||"uncategorized";
    const current=groups.get(catId);
    if(current)current.services.push(service);
    else groups.set(catId,{
      id:catId,name:category?.name??service.categoryName??"Other",nameAr:category?.nameAr??service.categoryNameAr??null,
      nameEn:category?.nameEn??service.categoryNameEn??null,sortOrder:category?.sortOrder??999999,serviceCount:0,services:[service],
    });
  }
  const categories=[...groups.values()].map(c=>({...c,serviceCount:c.services.length}))
    .sort((a,b)=>a.sortOrder-b.sortOrder||a.id.localeCompare(b.id));
  return {catalog:{services,categories,mostPopular:null},serviceBranches,conflictingServiceIds:[...conflicts].sort((a,b)=>a-b),
    partial:contexts.some(c=>c.status==="failed")};
}

export async function searchNearestBranchSlots(contexts:readonly NearestCatalogContext[],serviceIds:readonly number[],fromBusinessDate:string,options?:{notBefore:number}):Promise<NearestBranchComparison>{
  const safe=buildNearestServiceCatalog(contexts);
  const ids=[...new Set(serviceIds)];
  if((options&&!Number.isFinite(options.notBefore))||!actualDate(fromBusinessDate)||!ids.length||ids.some(id=>!validId(id)||!safe.serviceBranches[id]?.length)){
    return {slots:[],partial:true,failedBranchCodes:contexts.map(c=>c.branchCode)};
  }
  const evidence=await inPairs(contexts,async(context):Promise<BranchSlotEvidence>=>{
    if(context.status!=="ok")return {...context,status:context.status};
    if(ids.some(id=>!safe.serviceBranches[id]?.some(code=>branchKey(code)===branchKey(context.branchCode))))
      return {...context,status:"not_eligible"};
    const params={branchCode:context.branchCode,serviceIds:ids,mode:"nearest" as const};
    try{
      const {data}=await getAvailableDays(params);
      if(!Array.isArray(data)||data.some(day=>!actualDate(day.date)||typeof day.available!=="boolean"))return {...context,status:"failed"};
      const dates=[...new Set(data.filter(d=>d.available&&d.date>=fromBusinessDate).map(d=>d.date))].sort();
      const days:Array<{businessDate:string;slots:AvailableSlot[]}>=[];
      let partial=false;
      // Ordinary nearest search retains its original two-date behavior.
      // Quick booking searches the available calendar horizon until no later
      // business date can precede the best future slot (including overnight overlap).
      // The hard request bound is above the current 15-day API horizon; if a
      // larger response cannot be completely checked, report partial evidence.
      let bestFuture=Number.POSITIVE_INFINITY;
      const limit=options?32:2;
      for(const [index,businessDate] of dates.entries()){
        if(options&&Date.parse(businessDate+"T00:00:00Z")>bestFuture)break;
        if(index>=limit){if(options)partial=true;break;}
        try{
          const result=await getAvailableSlots({...params,date:businessDate});
          if(!Array.isArray(result.data)){partial=true;continue;}
          if(!result.data.some(s=>s.available===true))partial=true;
          const day={businessDate,slots:result.data};
          days.push(day);
          if(options){
            const proven=summarizeNearestBranchSlots([context],[{...context,status:"ok",days:[day]}]);
            if(proven.partial)partial=true;
            for(const slot of proven.slots){
              const order=nearestSlotOrder(slot);
              if(order>=options.notBefore&&order<bestFuture)bestFuture=order;
            }
          }
        }catch{partial=true;}
      }
      return {...context,status:"ok",days,partial};
    }catch{return {...context,status:"failed"};}
  });
  const result=summarizeNearestBranchSlots(contexts,evidence);
  return options?{...result,slots:result.slots.filter(slot=>nearestSlotOrder(slot)>=options.notBefore)}:result;
}
