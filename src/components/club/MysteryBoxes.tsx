"use client";
import {useState} from "react";
import {Coins,Gift,LockKeyhole,Sparkles} from "lucide-react";
import {type MysteryBox,type BoxResult,coins,chanceLabel,prizeEffect} from "./rewardLabels";
import { spendFetch } from "@/lib/club/freshCode";

/** One key per opening attempt; a retry of the same attempt reuses it, so a box is never charged twice. */
const newKey=()=>typeof crypto!=="undefined"&&"randomUUID" in crypto
  ? crypto.randomUUID()
  : Array.from({length:32},()=>"abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random()*36)]).join("");

/** Kept by the parent, because the store reloads after an opening and this list is replaced. */
type Props={boxes:MysteryBox[];balance:number|null;purchaseEnabled:boolean;
  onResult:(r:BoxResult)=>void;onError:(message:string|null)=>void;onRefresh:()=>void;onSignIn:()=>void};

/** What came out of the box; shown above the store until the next purchase. */
export function BoxResultBanner({result}:{result:BoxResult}){
  return <div role="status" className="rounded-2xl border border-[#f0ca9a]/40 bg-gradient-to-br from-[#5e1e2b] to-[#24141d] p-6 text-center motion-safe:animate-[pulse_1s_ease-out_1]" data-testid="mystery-box-result">
    <Sparkles className="mx-auto text-[#f1d0a6]" size={34}/>
    <p className="mt-3 text-sm text-[#e7cfb9]">طلعلك من {result.boxNameAr}</p>
    <p className="mt-1 text-2xl font-black text-white">{result.prizeNameAr}</p>
    <p className="mt-2 text-sm text-[#ead1b7]">{prizeEffect(result)}. القسيمة في محفظتك، وفي زيارتك الجاية قول للكاشير وهو يطبّقها.</p>
    <p className="mt-2 text-xs text-[#c9b5a4]">دفعت {coins(result.coinsCharged)} CC، ورصيدك دلوقتي {coins(result.balanceAfter)} CC.</p>
    <p dir="ltr" lang="en" className="mt-2 font-mono text-[11px] text-[#c9b5a4]">{result.voucherCode}</p>
  </div>;
}

/**
 * CUT CLUB mystery box: paid in coins only. The member sees every prize and its chance before opening,
 * and the prize is drawn by the cashier system, never in the browser.
 */
export default function MysteryBoxes({boxes,balance,purchaseEnabled,onResult,onError,onRefresh,onSignIn}:Props){
  const [confirming,setConfirming]=useState<{id:number;key:string}|null>(null);
  const [opening,setOpening]=useState(false);
  async function open(box:MysteryBox,key:string){
    setOpening(true);onError(null);
    try{
      const r=await spendFetch("/api/club/rewards/purchase",{method:"POST",credentials:"same-origin",cache:"no-store",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({itemId:box.id,expectedCoins:box.priceCoins,idempotencyKey:key})});
      const data=await r.json().catch(()=>null) as {ok?:boolean;coinsCharged?:number;balanceAfter?:number;voucherCode?:string;
        prize?:{nameAr:string;kind:"FREE_SERVICE"|"DISCOUNT_PERCENT";discountPercent:number|null}}|null;
      if(r.ok&&data?.ok&&data.prize&&typeof data.coinsCharged==="number"&&typeof data.balanceAfter==="number"&&typeof data.voucherCode==="string"){
        setConfirming(null);
        onResult({boxNameAr:box.nameAr,prizeNameAr:data.prize.nameAr,kind:data.prize.kind,discountPercent:data.prize.discountPercent,
          coinsCharged:data.coinsCharged,balanceAfter:data.balanceAfter,voucherCode:data.voucherCode});return;
      }
      if(r.status===401||r.status===403){setConfirming(null);onSignIn();return;}
      if(r.status===409){
        setConfirming(null);
        onError("الصندوق مش متاح دلوقتي: ممكن يكون خلص أو رصيدك أو السعر اتغير. مفيش أي Coins اتخصمت.");onRefresh();return;
      }
      onError("تعذر فتح الصندوق دلوقتي. جرّب تاني بنفس الزرار، ومش هيتخصم منك مرتين.");
    }catch{
      onError("الاتصال اتقطع. جرّب تاني بنفس الزرار، ومش هيتخصم منك مرتين.");
    }finally{setOpening(false);}
  }
  if(boxes.length===0)return null;
  return <section aria-label="صندوق المفاجأة" className="space-y-4" data-testid="mystery-boxes">
    {boxes.map(box=><article key={box.id} className="overflow-hidden rounded-[1.6rem] border border-[#f0ca9a]/30 bg-[#1b1217]" data-testid="mystery-box">
      <div className="flex flex-wrap items-center gap-4 bg-gradient-to-br from-[#5e1e2b] via-[#351623] to-[#1b1116] p-5">
        <Gift size={44} className="text-[#f1d0a6]"/>
        <div className="flex-1">
          <p dir="ltr" lang="en" className="text-[11px] font-black tracking-[.14em] text-[#d5baa7]">{box.nameEn}</p>
          <h2 className="text-xl font-black text-[#fff2e5]">{box.nameAr}</h2>
          <p className="mt-1 text-sm text-[#e0c8b4]">{box.description||"افتح الصندوق بالكوينز، وكل مرة بتكسب حاجة."}</p>
        </div>
        <p className="text-2xl font-black text-[#f1d0a6]" data-testid="mystery-box-price">{coins(box.priceCoins)} <span className="text-sm">CC</span></p>
      </div>
      <div className="space-y-3 p-5">
        <p className="text-xs font-bold text-[#d5baa7]">ممكن يطلعلك</p>
        <ul className="space-y-1.5">
          {box.prizes.map((p,i)=><li key={i} className="flex items-center justify-between gap-3 text-sm" data-testid="mystery-box-prize">
            <span className="text-[#f1e2d4]">{p.nameAr} <span className="text-xs text-[#c3b0a2]">({prizeEffect(p)})</span></span>
            <span className="tabular-nums text-[#ead1b7]">{chanceLabel(p.chancePercent)}</span>
          </li>)}
        </ul>
        <p className="text-xs text-[#c3b0a2]">{box.stockState==="out_of_stock"?"الصندوق مش متاح حاليًا":"كل فتحة بتكسب جايزة من دول."}{box.expiresAfterDays!==null&&` صلاحية الجايزة لحد ${box.expiresAfterDays} يوم لو الجايزة نفسها ملهاش مدة.`}</p>
        {purchaseEnabled&&box.purchaseAvailable?(confirming?.id===box.id
          ?<div className="space-y-2 rounded-xl border border-[#ead1b7]/30 bg-[#241820] p-3">
            <p className="text-xs leading-6 text-[#eedcc9]">هتدفع {coins(box.priceCoins)} CC{balance!==null&&<> ورصيدك هيبقى {coins(Math.round((balance-box.priceCoins)*100)/100)} CC</>}. الجايزة بتتحدد لما تفتح. متأكد؟</p>
            <div className="flex gap-2">
              <button type="button" disabled={opening} onClick={()=>open(box,confirming.key)}
                className="min-h-11 flex-1 rounded-xl bg-[#ead1b7] px-3 text-sm font-bold text-[#27131b] disabled:opacity-60">{opening?"بيتفتح…":"افتح الصندوق"}</button>
              <button type="button" disabled={opening} onClick={()=>{setConfirming(null);onError(null);}}
                className="min-h-11 rounded-xl border border-[#d5bca6]/40 px-3 text-sm font-bold text-[#f1d8c3] disabled:opacity-60">إلغاء</button>
            </div>
          </div>
          :<button type="button" disabled={opening} onClick={()=>{setConfirming({id:box.id,key:newKey()});onError(null);}}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#ead1b7] px-4 text-sm font-bold text-[#27131b] disabled:opacity-60">
            <Coins size={15}/> افتح بـ {coins(box.priceCoins)} CC
          </button>)
        :<button type="button" disabled className="flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#614a48]/50 px-4 text-sm font-bold text-[#d8c4b6]/70">
          <LockKeyhole size={15}/> {!purchaseEnabled?"الفتح قريبًا":box.stockState==="out_of_stock"?"خلص حاليًا":box.canAfford===false?"رصيدك أقل من سعر الصندوق":"مش متاح دلوقتي"}
        </button>}
      </div>
    </article>)}
  </section>;
}
