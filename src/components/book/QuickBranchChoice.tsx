"use client";
import { useBookingTranslations } from "@/hooks/useBookingTranslations";
import type { NearestBranch } from "@/lib/booking/nearest-branch-comparison";

export function QuickBranchChoice({branches,value,onChange,disabled=false}:{
 branches:readonly NearestBranch[];value:string;onChange:(branch:string)=>void;disabled?:boolean;
}){
 const {isArabic:ar}=useBookingTranslations();
 return <label className="flex flex-col gap-1 text-sm font-semibold text-cut-black">
  {ar?"تغيير الفرع":"Change branch"}
  <select data-quick-branch value={value} onChange={e=>onChange(e.target.value)} disabled={disabled}
   className="min-h-11 rounded-xl border border-cut-black/20 bg-white px-3 py-2">
   <option value="">{ar?"كل الفروع":"All branches"}</option>
   {branches.map(b=><option key={b.branchCode} value={b.branchCode}>{b.branchName}</option>)}
  </select>
 </label>;
}

