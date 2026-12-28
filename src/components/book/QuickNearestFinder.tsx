"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useBookingTranslations } from "@/hooks/useBookingTranslations";
import { loadNearestCatalogs, searchNearestBranchSlots } from "@/lib/booking/nearest-branch-search";
import type { NearestBranch } from "@/lib/booking/nearest-branch-comparison";
import { collectQuickNearestOptions, type QuickNearestOption } from "@/lib/booking/quick-nearest";
import { addBusinessDays, todayBusinessDate } from "@/lib/bookingV2/businessDate";
import type { NearestBranchSelection } from "./NearestBranchFinder";

import { QuickBranchChoice } from "./QuickBranchChoice";

export default function QuickNearestFinder({branches,loadingBranches,preferredBranch,onBranchChange,onSelect,requireExplicit}:{
 branches:readonly NearestBranch[];loadingBranches:boolean;preferredBranch:string;
 onBranchChange:(code:string)=>void;onSelect:(selection:NearestBranchSelection)=>void;requireExplicit:boolean;
}){
 const {isArabic:ar,dir,format}=useBookingTranslations();
 const [result,setResult]=useState<Awaited<ReturnType<typeof collectQuickNearestOptions>>|null>(null);
 const [reload,setReload]=useState(0);
 const onSelectRef=useRef(onSelect);onSelectRef.current=onSelect;
 function choose(option:QuickNearestOption){
  onSelectRef.current({serviceIds:[option.service.id],slot:option.slot,catalog:option.catalog});
 }
 useEffect(()=>{
  let live=true;
  setResult(null);
  if(loadingBranches||!branches.length){
   if(!loadingBranches)setResult({options:[],partial:true});
   return ()=>{live=false;};
  }
  const eligible=branches.filter(b=>!preferredBranch||b.branchCode===preferredBranch);
  if(!eligible.length){setResult({options:[],partial:true});return ()=>{live=false;};}
  const today=todayBusinessDate() as Parameters<typeof addBusinessDays>[0];
  const time=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());
  const [hour,minute]=time.split(":").map(Number);
  const now=Date.parse(today+"T00:00:00Z")+(hour*60+minute)*60000;
  void loadNearestCatalogs(eligible).then(contexts=>collectQuickNearestOptions(contexts,addBusinessDays(today,-1),searchNearestBranchSlots,now)).then(next=>{
   if(!live)return;
   setResult(next);
   // Read-only preparation: no plan/create here. A changed/partial result needs a tap.
   if(!next.partial&&!requireExplicit&&next.options.length)choose(next.options[0]);
  }).catch(()=>{if(live)setResult({options:[],partial:true});});
  return ()=>{live=false;};
 },[branches,loadingBranches,preferredBranch,reload,requireExplicit]);
 return <section dir={dir} data-quick-nearest className="space-y-4">
  <h2 className="text-xl font-bold">{ar?"حجز سريع — حلاقة شعر":"Quick booking — Hair Cut"}</h2>
  <QuickBranchChoice branches={branches} value={preferredBranch} onChange={code=>{setResult(null);onBranchChange(code);}}/>
  {result===null?<p role="status" className="flex gap-2 items-center py-4"><Loader2 className="h-4 w-4 animate-spin"/>{ar?"بندور على أقرب ميعاد متاح…":"Finding the earliest available appointment…"}</p>:<>
   {requireExplicit?<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm">{ar?"الموعد اتغير. اختار الموعد الجديد قبل المتابعة.":"The appointment changed. Select a new time before continuing."}</p>:null}
   {result.partial?<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm">{ar?"تعذر تأكيد كل المواعيد. اختار فقط من النتائج المتحقّق منها.":"Not every branch could be checked. Choose only from the verified options."}</p>:null}
   {result.options.map(option=><button type="button" key={option.slot.branchCode}
    onClick={()=>choose(option)} data-quick-option={option.slot.branchCode}
    className="w-full min-h-14 rounded-2xl border border-cut-black/15 bg-white p-3 text-start">
    <strong>{option.slot.branchName}</strong>
    <span className="block">{format.date(addBusinessDays(option.slot.businessDate,option.slot.dayOffset))} · {format.time(option.slot.time)}</span>
    <span className="block text-sm">{ar?"حلاقة شعر":"Hair Cut"} · {format.duration(option.service.durationMinutes)} · {format.price(option.service.price)}</span>
   </button>)}
   {!result.options.length?<p className="text-sm">{ar?"مفيش ميعاد متأكد لحلاقة الشعر دلوقتي.":"No confirmed Hair Cut appointment right now."}</p>:null}
   <button type="button" className="min-h-11 underline text-sm" onClick={()=>setReload(n=>n+1)}>{ar?"إعادة البحث":"Search again"}</button>
  </>}
  <Link href="/book" className="block min-h-11 underline text-sm">{ar?"اختار خدمة تانية / الحجز العادي":"Choose another service / regular booking"}</Link>
 </section>;
}
