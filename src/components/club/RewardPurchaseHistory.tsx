"use client";
import {useEffect,useRef,useState} from "react";
import {rewardPurchaseHistoryResponse} from "@/lib/club/rewardPurchaseContract";
import type {z} from "zod";

type Receipt=z.infer<typeof rewardPurchaseHistoryResponse>["receipts"][number];
type State={kind:"closed"|"loading"|"error"|"sign-in"}|{kind:"ready";receipts:Receipt[]};
const amount=(n:number)=>new Intl.NumberFormat("ar-EG",{maximumFractionDigits:2}).format(n);
const date=(iso:string)=>new Intl.DateTimeFormat("ar-EG",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Cairo"}).format(new Date(iso));

export default function RewardPurchaseHistory({items}:{items:readonly {id:number;nameAr:string}[]}){
  const [state,setState]=useState<State>({kind:"closed"});
  const active=useRef<AbortController|null>(null);
  useEffect(()=>()=>active.current?.abort(),[]);
  async function load(){
    active.current?.abort();
    const controller=new AbortController();active.current=controller;
    setState({kind:"loading"});
    try{
      const r=await fetch("/api/club/rewards/purchases",{credentials:"same-origin",cache:"no-store",signal:controller.signal});
      if(controller.signal.aborted)return;
      if(r.status===401){setState({kind:"sign-in"});return;}
      if(!r.ok)throw Error("HISTORY_UNAVAILABLE");
      const parsed=rewardPurchaseHistoryResponse.safeParse(await r.json());
      if(controller.signal.aborted)return;
      if(!parsed.success)throw Error("INVALID_HISTORY");
      setState({kind:"ready",receipts:parsed.data.receipts});
    }catch{if(!controller.signal.aborted)setState({kind:"error"});}
  }
  function close(){active.current?.abort();setState({kind:"closed"});}
  return <section aria-label="سجل شراء المكافآت" className="space-y-3 rounded-2xl border border-[#dec1a8]/25 p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-bold">سجل شراء المكافآت</h2>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={state.kind==="loading"} onClick={()=>void load()} className="min-h-11 rounded-xl border border-[#d5bba3]/40 px-4 text-sm font-bold">{state.kind==="closed"?"عرض العمليات المؤكدة":"تحديث العمليات المؤكدة"}</button>
        {state.kind!=="closed"&&<button type="button" onClick={close} className="min-h-11 px-3 text-sm">إخفاء السجل</button>}
      </div>
    </div>
    {state.kind!=="closed"&&<p className="text-xs leading-6 text-[#c4b1a2]">السجل يعرض آخر ٢٠ عملية شراء مؤكدة. عدم ظهور عملية لا يعني إنها فشلت؛ متبدأش شراء جديد لو نتيجة طلبك لسه غير مؤكدة.</p>}
    {state.kind==="loading"&&<p role="status">جاري تحميل العمليات…</p>}
    {state.kind==="error"&&<p role="alert">تعذر تحميل السجل. جرّب تحديث العمليات.</p>}
    {state.kind==="sign-in"&&<p role="alert">جلسة الحساب غير متاحة. <a href="/club" className="underline">سجّل دخولك مجددًا</a>.</p>}
    {state.kind==="ready"&&(state.receipts.length===0?<p role="status">مفيش عمليات مؤكدة ظاهرة حاليًا.</p>:<ul className="space-y-2">
      {state.receipts.map(r=><li key={r.inventoryId} className="rounded-xl border border-[#d5bba3]/20 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold">{items.find(i=>i.id===r.itemId)?.nameAr??"مكافأة CUT CLUB"}</span>
          <span className="font-bold tabular-nums">{amount(r.coinsCharged)} CC</span>
        </div>
        <p className="mt-1 text-xs text-[#c4b1a2]">{date(r.createdAtUtc)} — رصيد ما بعد العملية: {amount(r.balanceAfter)} CC</p>
      </li>)}
    </ul>)}
  </section>;
}
