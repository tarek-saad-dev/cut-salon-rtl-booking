"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, CalendarDays, Loader2 } from "lucide-react";
import BookingServiceSelect from "@/components/BookingServiceSelect";
import { useBookingTranslations } from "@/hooks/useBookingTranslations";
import { getCoreServiceIdSet } from "@/lib/bookingServiceGroups";
import { addBusinessDays, todayBusinessDate } from "@/lib/bookingV2/businessDate";
import { loadNearestCatalogs, buildNearestServiceCatalog, searchNearestBranchSlots, type NearestCatalogContext } from "@/lib/booking/nearest-branch-search";
import type { NearestBranch, NearestBranchSlot, NearestBranchComparison } from "@/lib/booking/nearest-branch-comparison";
import type { ServicesCatalog } from "@/lib/booking-api/types";

export type NearestBranchSelection={serviceIds:number[];slot:NearestBranchSlot;catalog:ServicesCatalog};
const empty:NearestCatalogContext[]=[];
function key(code:string){return code.trim().toUpperCase();}
export default function NearestBranchFinder({branches,initialServiceIds,onSelect,onChooseBranch,notice,loadingBranches=false}:{
 branches:readonly NearestBranch[];
 initialServiceIds:readonly number[];
 onSelect:(selection:NearestBranchSelection)=>void;
 onChooseBranch:(ids?:number[])=>void;
 notice?:string|null;
 loadingBranches?:boolean;
}){
 const {isArabic:ar,dir,format}=useBookingTranslations();
 const [contexts,setContexts]=useState<NearestCatalogContext[]|null>(null);
 const [ids,setIds]=useState<number[]>(()=>[...new Set(initialServiceIds)].slice(0,12));
 const [result,setResult]=useState<NearestBranchComparison|null>(null);
 const [searching,setSearching]=useState(false);
 const [reload,setReload]=useState(0);
 const [invalidInitial,setInvalidInitial]=useState(false);
 const generation=useRef(0);
 const stableBranches=useMemo(()=>branches,[branches]);
 useEffect(()=>{
  let live=true;const token=++generation.current;
  setContexts(null);setResult(null);setSearching(false);
  if(!stableBranches.length){if(!loadingBranches)setContexts([]);return ()=>{live=false;generation.current++;};}
  loadNearestCatalogs(stableBranches).then(next=>{
   if(!live||generation.current!==token)return;
   setContexts(next);
   const available=buildNearestServiceCatalog(next);
   const permitted=new Set(available.catalog.services.map(s=>s.id));
   setIds(prev=>prev.filter(id=>permitted.has(id)));
   setInvalidInitial(initialServiceIds.some(id=>!permitted.has(id)));
  }).catch(()=>{if(live&&generation.current===token)setContexts(stableBranches.map(b=>({...b,status:"failed"})));});
  return ()=>{live=false;generation.current++;};
 // Initial IDs initialize this finder instance; search changes are local until explicit handoff.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[stableBranches,reload,loadingBranches]);
 const merged=useMemo(()=>buildNearestServiceCatalog(contexts??empty),[contexts]);
 const selected=merged.catalog.services.filter(s=>ids.includes(s.id));
 const validSelection=ids.length>0&&selected.length===ids.length;
 const changeIds=(next:number[])=>{generation.current++;setIds([...new Set(next)].slice(0,12));setSearching(false);setResult(null);};
 async function find(){
  if(!contexts||searching||!validSelection)return;
  const token=++generation.current;const selectedIds=[...ids];
  setSearching(true);setResult(null);
  try{
   const found=await searchNearestBranchSlots(contexts,selectedIds,todayBusinessDate());
   if(generation.current===token)setResult(found);
  }catch{
   if(generation.current===token)setResult({slots:[],partial:true,failedBranchCodes:contexts.map(c=>c.branchCode)});
  }finally{if(generation.current===token)setSearching(false);}
 }
 function choose(slot:NearestBranchSlot){
  if(!result||!validSelection||searching)return;
  const matched=contexts?.find(c=>key(c.branchCode)===key(slot.branchCode));
  if(matched?.status!=="ok"||ids.some(id=>!matched.catalog.services.some(s=>s.id===id&&s.isBookableOnline)))return;
  onSelect({serviceIds:[...ids],slot,catalog:matched.catalog});
 }
 return <section dir={dir} data-nearest-finder className="space-y-3">
  <div className="flex flex-col gap-2 rounded-2xl border border-cut-black/10 bg-white/60 p-3">
   <h2 className="text-lg font-bold text-cut-black">{ar?"أقرب ميعاد في الفروع":"Find the nearest slot across branches"}</h2>
   <p className="text-sm text-cut-black/65">{ar?"اختار خدماتك وهنقارن المواعيد المتاحة في الفروع، وبعدها اختار ميعادك.":"Choose your services, then compare confirmed availability from the branches."}</p>
   <button type="button" className="min-h-11 text-sm font-semibold text-cut-black underline underline-offset-4 text-start" onClick={()=>onChooseBranch([...ids])}>{ar?"اختيار فرع بدلًا من ذلك":"Choose a branch instead"}</button>
  </div>
  {notice?<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{notice}</p>:null}
  {contexts===null?<div role="status" className="flex items-center gap-2 p-4"><Loader2 className="animate-spin h-4 w-4"/>{ar?"جاري تحميل خدمات الفروع":"Loading branch services"}</div>:
  <>
   {invalidInitial?<p className="rounded-xl bg-amber-50 p-3 text-sm" role="status">{ar?"بعض الخدمات المختارة تحتاج تحديد فرع. اختار من القائمة المتاحة.":"Some preselected services need a specific branch. Choose from the available list."}</p>:null}
   {merged.partial&&!result?<p className="rounded-xl bg-amber-50 p-3 text-sm" role="status">{ar?"تعذر تحميل بعض الفروع؛ البحث الحالي قد يكون غير مكتمل.":"Some branch catalogs could not be checked; the comparison may be incomplete."}</p>:null}
   {merged.conflictingServiceIds.length>0?<p className="text-xs text-cut-black/65">{ar?"الخدمات المختلفة في السعر أو المدة تحتاج اختيار فرع.":"Services with different prices or durations require a selected branch."}</p>:null}
   {merged.catalog.services.length===0?<div className="p-3"><p>{ar?"لا توجد خدمات مثبتة للحجز بين الفروع الآن.":"No bookable cross-branch services are confirmed right now."}</p><button type="button" className="min-h-11 underline" onClick={()=>setReload(n=>n+1)}>{ar?"إعادة المحاولة":"Retry"}</button></div>:
    !result&&!searching?<BookingServiceSelect
     services={merged.catalog.services} categories={merged.catalog.categories} selectedIds={ids}
     onCoreSelect={id=>{const core=getCoreServiceIdSet(merged.catalog.services);changeIds([id,...ids.filter(v=>!core.has(v))]);}}
     onToggleService={id=>changeIds(ids.includes(id)?ids.filter(v=>v!==id):ids.length<12?[...ids,id]:ids)}
     recommendationAllowed={(id,kind)=>{
      const core=getCoreServiceIdSet(merged.catalog.services);
      const retained=kind==="replacement"?ids.filter(v=>!core.has(v)):ids;
      if(kind==="addon"&&retained.length>=12)return false;
      const candidateBranches=merged.serviceBranches[id]??[];
      return candidateBranches.some(branch=>retained.every(v=>(merged.serviceBranches[v]??[]).includes(branch)));
     }}
     totalPrice={selected.reduce((sum,s)=>sum+s.price,0)}
     totalDuration={selected.reduce((sum,s)=>sum+s.durationMinutes,0)}
     selectedCount={ids.length} onContinue={()=>void find()} hideIntro
    />:null}
   {searching?<div role="status" className="flex items-center gap-2 p-4"><Loader2 className="animate-spin h-4 w-4"/>{ar?"جاري مقارنة المواعيد":"Comparing branch availability"}<button type="button" className="ms-auto underline min-h-11" onClick={()=>changeIds(ids)}>{ar?"تعديل الخدمات":"Edit services"}</button></div>:null}
   {result?<section className="space-y-3" data-nearest-results>
    <h3 className="text-base font-bold">{ar?"المواعيد المتاحة":"Available times"}</h3>
    {result.partial?<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{ar?"تعذر فحص بعض الفروع. هذه مواعيد متاحة في الفروع التي تم التحقق منها فقط.":"Some branches could not be checked. These times are from checked branches only."}</p>:null}
    {!result.slots.length?<p className="p-3 text-sm">{result.partial?(ar?"تعذر تأكيد مواعيد متاحة. جرّب مرة أخرى.":"No times could be confirmed. Try again."):(ar?"لا توجد مواعيد متاحة لهذه الخدمات.":"No available times for these services.")}</p>:
      <div className="grid gap-2">
      {result.slots.slice(0,12).map((slot,i)=><button type="button" key={JSON.stringify([slot.branchCode,slot.businessDate,slot.time,slot.dayOffset])}
       data-nearest-slot={slot.branchCode} onClick={()=>choose(slot)}
       className="min-h-14 rounded-xl border border-cut-black/15 bg-white/65 p-3 text-start flex items-center justify-between gap-3 hover:border-cut-black/40">
        <span className="space-y-1"><span className="flex items-center gap-1.5 font-semibold"><MapPin className="h-4 w-4"/>{slot.branchName}</span>
        <span className="flex items-center gap-1.5 text-xs text-cut-black/65"><CalendarDays className="h-4 w-4"/>{format.date(addBusinessDays(slot.businessDate,slot.dayOffset))}{slot.dayOffset===1?(ar?" · بعد منتصف الليل":" · after midnight"):""}</span></span>
        <span className="text-end"><span className="block text-base font-bold">{format.time(slot.time)}</span>
        {i===0&&!result.partial?<span className="text-xs text-cut-black/65">{ar?"أقرب ميعاد متاح":"Earliest available"}</span>:null}</span>
      </button>)}
      </div>}
    <div className="flex flex-wrap gap-3"><button type="button" className="min-h-11 underline text-sm" onClick={()=>changeIds(ids)}>{ar?"تعديل الخدمات":"Edit services"}</button><button type="button" className="min-h-11 underline text-sm" onClick={()=>void find()}>{ar?"تحديث المواعيد":"Refresh times"}</button></div>
   </section>:null}
  </>}
 </section>;
}
