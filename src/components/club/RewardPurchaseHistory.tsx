"use client";
import {useEffect,useRef,useState} from "react";
import {rewardPurchaseHistoryResponse,rewardVoucherResponse} from "@/lib/club/rewardPurchaseContract";
import type {z} from "zod";

type Receipt=z.infer<typeof rewardPurchaseHistoryResponse>["receipts"][number];
type State={kind:"closed"|"loading"|"error"|"sign-in"}|{kind:"ready";receipts:Receipt[]};
const amount=(n:number)=>new Intl.NumberFormat("ar-EG",{maximumFractionDigits:2}).format(n);
const date=(iso:string)=>new Intl.DateTimeFormat("ar-EG",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Cairo"}).format(new Date(iso));

export default function RewardPurchaseHistory({items}:{items:readonly {id:number;nameAr:string}[]}){
  const [state,setState]=useState<State>({kind:"closed"});
  const active=useRef<AbortController|null>(null);
  const revealRequest=useRef<AbortController|null>(null);
  const [voucher,setVoucher]=useState<{inventoryId:number;voucherCode:string}|null>(null);
  const [revealId,setRevealId]=useState<number|null>(null);
  const [revealError,setRevealError]=useState<number|null>(null);
  function clearVoucher(){
    revealRequest.current?.abort();revealRequest.current=null;
    setVoucher(null);setRevealId(null);setRevealError(null);
  }
  useEffect(()=>{
    const hide=()=>{if(document.visibilityState==="hidden"){active.current?.abort();clearVoucher();setState({kind:"closed"});}};
    const restore=(event:PageTransitionEvent)=>{if(event.persisted){active.current?.abort();clearVoucher();setState({kind:"closed"});}};
    document.addEventListener("visibilitychange",hide);window.addEventListener("pageshow",restore);
    return ()=>{active.current?.abort();revealRequest.current?.abort();document.removeEventListener("visibilitychange",hide);window.removeEventListener("pageshow",restore);};
  },[]);
  async function reveal(inventoryId:number){
    clearVoucher();
    const controller=new AbortController();revealRequest.current=controller;setRevealId(inventoryId);
    try{
      const r=await fetch("/api/club/rewards/voucher",{credentials:"same-origin",cache:"no-store",signal:controller.signal,
        headers:{"X-Cut-Club-Inventory-Id":String(inventoryId)}});
      if(controller.signal.aborted)return;
      if(r.status===401){clearVoucher();setState({kind:"sign-in"});return;}
      if(!r.ok)throw Error("VOUCHER_UNAVAILABLE");
      const parsed=rewardVoucherResponse.safeParse(await r.json());
      if(controller.signal.aborted)return;
      if(!parsed.success||parsed.data.voucher.inventoryId!==inventoryId)throw Error("INVALID_VOUCHER");
      setVoucher(parsed.data.voucher);
    }catch{if(!controller.signal.aborted)setRevealError(inventoryId);}
    finally{if(revealRequest.current===controller){revealRequest.current=null;setRevealId(null);}}
  }
  async function load(){
    clearVoucher();active.current?.abort();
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
  function close(){active.current?.abort();clearVoucher();setState({kind:"closed"});}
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
        <button type="button" disabled={revealId!==null} onClick={()=>voucher?.inventoryId===r.inventoryId?clearVoucher():void reveal(r.inventoryId)}
          className="mt-3 min-h-11 rounded-xl border border-[#d5bba3]/40 px-3 text-sm disabled:opacity-50">
          {voucher?.inventoryId===r.inventoryId?"إخفاء كود القسيمة":revealId===r.inventoryId?"جاري التحقق…":"إظهار كود القسيمة"}
        </button>
        {voucher?.inventoryId===r.inventoryId&&<p dir="ltr" className="mt-2 break-all select-all rounded-xl bg-black/25 p-3 font-mono text-sm">{voucher.voucherCode}</p>}
        {revealError===r.inventoryId&&<p role="alert" className="mt-2 text-xs text-[#c4b1a2]">الكود غير متاح حاليًا. قد تكون القسيمة مستخدمة أو منتهية أو غير مرتبطة بحسابك الحالي.</p>}
      </li>)}
    </ul>)}
  </section>;
}
