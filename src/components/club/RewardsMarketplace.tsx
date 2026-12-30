"use client";
import { useClubLanguage, localizedRewardName, localizedClubLabel } from "./clubLanguage";
import {useEffect,useState} from "react";
import {CheckCircle2,Coins,Gem,Gift,LockKeyhole,Percent,RefreshCw,ShieldCheck,Scissors} from "lucide-react";
import {type Reward,type Catalog,type Bought,type BoxResult,gemsOf,gemsWord as gemWord,priceLabel as formatPrice,effectLabel as formatEffect,reasonFor as formatReason,coins as formatCoins} from "./rewardLabels";
import MysteryBoxes,{BoxResultBanner} from "./MysteryBoxes";
import { spendFetch } from "@/lib/club/freshCode";
/** One key per purchase attempt; a retry of the same attempt reuses it, so a coin is never spent twice. */
const newKey=()=>typeof crypto!=="undefined"&&"randomUUID" in crypto
  ? crypto.randomUUID()
  : Array.from({length:32},()=>"abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random()*36)]).join("");
export default function RewardsMarketplace(){
  const {lang,dir,t,locale} = useClubLanguage();
  const coins=(n:number)=>formatCoins(n,lang);
  const gemsWord=(n:number)=>gemWord(n,lang);
  const priceLabel=(item:Reward)=>formatPrice(item,lang);
  const effectLabel=(item:Reward)=>formatEffect(item,lang);
  const reasonFor=(item:Reward,balance:number|null,gemBalance?:number|null)=>formatReason(item,balance,gemBalance,lang);
  const [catalog,setCatalog]=useState<Catalog|null>(null);
  const [status,setStatus]=useState<"loading"|"ready"|"sign-in"|"error">("loading");
  const [selected,setSelected]=useState<number|null>(null);
  const [reload,setReload]=useState(0);
  const [confirming,setConfirming]=useState<{id:number;key:string}|null>(null);
  const [buying,setBuying]=useState(false);
  const [buyError,setBuyError]=useState<string|null>(null);
  const [bought,setBought]=useState<Bought|null>(null);
  const [boxResult,setBoxResult]=useState<BoxResult|null>(null);
  async function buy(item:Reward,key:string){
    setBuying(true);setBuyError(null);
    try{
      const r=await spendFetch("/api/club/rewards/purchase",{
        method:"POST",credentials:"same-origin",cache:"no-store",
        headers:{"Content-Type":"application/json"},
        // A reward priced in gems also sends the gems price the member agreed to.
        body:JSON.stringify(gemsOf(item)>0
          ?{itemId:item.id,expectedCoins:item.priceCoins,expectedGems:gemsOf(item),idempotencyKey:key}
          :{itemId:item.id,expectedCoins:item.priceCoins,idempotencyKey:key}),
      });
      const data=await r.json().catch(()=>null) as {ok?:boolean;coinsCharged?:number;balanceAfter?:number;voucherCode?:string;gemsCharged?:number;gemsAfter?:number}|null;
      if(r.ok&&data?.ok&&typeof data.balanceAfter==="number"&&typeof data.coinsCharged==="number"&&typeof data.voucherCode==="string"){
        setBought({nameAr:item.nameAr,nameEn:item.nameEn,coinsCharged:data.coinsCharged,balanceAfter:data.balanceAfter,voucherCode:data.voucherCode,expiresAfterDays:item.expiresAfterDays,
          gemsCharged:typeof data.gemsCharged==="number"?data.gemsCharged:0,gemsAfter:typeof data.gemsAfter==="number"?data.gemsAfter:null});
        setConfirming(null);setReload(n=>n+1);return;
      }
      if(r.status===401||r.status===403){setStatus("sign-in");setConfirming(null);return;}
      if(r.status===409){
        // Refused by the cashier system (stock, balance or price changed); nothing was charged.
        setBuyError(t("المكافأة دي مش متاحة دلوقتي: ممكن تكون خلصت أو رصيدك أو السعر اتغير. مفيش أي Coins اتخصمت ولا جواهر.", "Reward unavailable: stock, balance or price may have changed. No coins or gems were charged."));
        setConfirming(null);setReload(n=>n+1);return;
      }
      setBuyError(t("تعذر إتمام الشراء دلوقتي. جرّب تاني بنفس الزرار، ومش هيتخصم منك مرتين.", "Purchase could not complete. Try again; you will not be charged twice."));
    }catch{
      setBuyError(t("الاتصال اتقطع. جرّب تاني بنفس الزرار، ومش هيتخصم منك مرتين.", "Connection lost. Try again; you will not be charged twice."));
    }finally{setBuying(false);}
  }
  useEffect(()=>{
    const controller=new AbortController();
    setStatus("loading");
    setCatalog(null);
    setSelected(null);
    fetch("/api/club/rewards",{credentials:"same-origin",cache:"no-store",signal:controller.signal})
      .then(async r=>{
        if(controller.signal.aborted)return;
        if(r.status===401||r.status===403){setStatus("sign-in");return;}
        if(!r.ok)throw Error("CATALOG_UNAVAILABLE");
        const data=await r.json() as Catalog;
        if(controller.signal.aborted)return;
        if(!data.ok||!Array.isArray(data.items))throw Error("CATALOG_INVALID");
        setCatalog(data);setStatus("ready");
      }).catch(e=>{if(!controller.signal.aborted)setStatus("error");});
    return ()=>controller.abort();
  },[reload]);
  return <section dir={dir} lang={lang} aria-label={t("كتالوج المكافآت", "Reward catalog")} className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p dir="ltr" lang="en" className="text-xs font-black tracking-[.22em] text-[#dec1a8]">CUT CLUB / REWARDS</p>
        <h1 className="mt-2 text-2xl font-black sm:text-3xl">{t("مكافآتك تستنى زيارتك", "Your rewards await your visit")}</h1>
        <p className="mt-3 text-sm leading-7 text-[#c4b1a2]">{catalog?.purchaseEnabled
          ?(catalog.gemBalance!==undefined
            ?t("اشتري المكافأة بالـ Coins أو الجواهر أو الاتنين، وهتلاقي القسيمة في محفظتك. في زيارتك الجاية قول للكاشير وهو يطبّقها على الخدمة.", "Buy rewards with coins, gems or both. Your voucher appears in your wallet. Show it to the cashier next time.")
            :t("اشتري المكافأة بالـ Coins بتاعتك، وهتلاقي القسيمة في محفظتك. في زيارتك الجاية قول للكاشير وهو يطبّقها على الخدمة.", "Buy rewards with your coins and show your wallet voucher to the cashier next time."))
          :t("مكافآت CUT CLUB وأسعارها الحقيقية من الكاشير. استبدال النقاط بمكافآت هيتاح بعد اكتمال الربط المالي.", "CUT CLUB rewards and current cashier prices. Redemption will be available after financial integration.")}</p>
      </div>
      <button type="button" onClick={()=>setReload(n=>n+1)}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#d5bba3]/25 px-4 text-sm font-bold text-[#ebd0b5] hover:bg-white/5">
        <RefreshCw size={16} className={status==="loading"?"animate-spin":""}/> {t("تحديث","Refresh")}
      </button>
    </header>
    {catalog&&status==="ready"&&<div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#dec1a8]/20 bg-[#24141d] p-5">
      <div className="flex items-center gap-3"><Coins className="text-[#efcb9f]"/>
        <div><p className="text-xs text-[#c9b5a4]">{t("رصيد CUT Coins", "CUT Coins balance")}</p>
          <p className="mt-1 text-2xl font-black tabular-nums">{catalog.balance===null?t("غير متاح", "Unavailable"):coins(catalog.balance)+" CC"}</p></div>
      </div>
      {catalog.gemBalance!==undefined&&<div className="flex items-center gap-3" data-testid="rewards-gem-balance"><Gem className="text-[#efcb9f]"/>
        <div><p className="text-xs text-[#c9b5a4]">{t("جواهر تقدر تصرفها", "Gems available to spend")}</p>
          <p className="mt-1 text-2xl font-black tabular-nums">{catalog.gemBalance===null?t("غير متاح", "Unavailable"):coins(catalog.gemBalance)}</p></div>
      </div>}
      <span className="rounded-full border border-[#f0ca9a]/25 px-3 py-1.5 text-xs font-semibold text-[#eacaaa]">{catalog.purchaseEnabled?t("اشتري مكافأتك بالـ Coins", "Buy rewards with coins"):t("متجر للعرض — الشراء قيد التجهيز", "Browse store — purchasing coming soon")}</span>
    </div>}
    {bought&&<div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-950/20 p-5 text-sm text-[#d7f2e3]">
      <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-300" size={20}/>
      <div className="space-y-1">
        <p className="font-bold">{t("اشتريت","Purchased")} {localizedRewardName(lang,bought)} {t("بـ","for")} {[bought.coinsCharged>0?coins(bought.coinsCharged)+" CC":"",bought.gemsCharged>0?coins(bought.gemsCharged)+" "+gemsWord(bought.gemsCharged):""].filter(Boolean).join(" + ")}{t(". رصيدك دلوقتي",". Balance now")} {coins(bought.balanceAfter)} CC{bought.gemsAfter!==null&&<>{t(" و", " and ")}{coins(bought.gemsAfter)} {gemsWord(bought.gemsAfter)}</>}.</p>
        <p>{t("القسيمة في محفظتك. في زيارتك الجاية قول للكاشير وهو يطبّقها على الخدمة.","Your voucher is in your wallet. Show it to the cashier next visit.")}{bought.expiresAfterDays!==null&&t(` صلاحيتها ${bought.expiresAfterDays} يوم.`,` Valid for ${bought.expiresAfterDays} days.`)}</p>
        <p dir="ltr" lang="en" className="font-mono text-[11px] text-[#a9cdb9]">{bought.voucherCode}</p>
      </div>
    </div>}
    {boxResult&&<BoxResultBanner result={boxResult}/>}
    {buyError&&<div role="alert" className="rounded-2xl border border-amber-400/30 bg-amber-950/20 p-5 text-sm text-[#f3dcb5]">{buyError}</div>}
    {status==="loading"&&<div role="status" className="rounded-2xl border border-[#dac1aa]/20 p-10 text-center text-sm text-[#dec1aa]">{t("جاري تحميل المكافآت من CUT Salon…", "Loading rewards from CUT Salon…")}</div>}
    {status==="sign-in"&&<div role="status" className="rounded-2xl border border-[#dac1aa]/20 p-8 text-center">
      <LockKeyhole className="mx-auto text-[#debd9e]" size={30}/>
      <p className="mt-4 font-bold">{t("سجّل دخولك بحساب CUT CLUB علشان تشوف المكافآت.", "Sign in to see your rewards.")}</p>
      <a href="/club" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#ead1b7] px-5 text-sm font-bold text-[#27131b]">{t("تسجيل الدخول", "Sign in")}</a>
    </div>}
    {status==="error"&&<div role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-950/20 p-7 text-sm text-[#f2c8c3]">{t("تعذر تحميل المكافآت حاليًا. جرّب التحديث.", "Could not load rewards. Try refreshing.")}</div>}
    {status==="ready"&&catalog?.boxes&&catalog.boxes.length>0&&<MysteryBoxes boxes={catalog.boxes} balance={catalog.balance}
      purchaseEnabled={catalog.purchaseEnabled} onSignIn={()=>setStatus("sign-in")}
      onResult={r=>{setBoxResult(r);setBought(null);setReload(n=>n+1);}}
      onError={m=>{setBuyError(m);if(m)setBoxResult(null);}} onRefresh={()=>setReload(n=>n+1)}/>}
    {status==="ready"&&catalog?.items.length===0&&!catalog.boxes?.length&&<div className="rounded-2xl border border-dashed border-[#dac1aa]/25 p-10 text-center">
      <Gift className="mx-auto text-[#dab99b]" size={30}/>
      <p className="mt-4 text-sm font-semibold">{t("مفيش مكافآت منشورة ومتاحة للعرض حاليًا.", "No published rewards are available now.")}</p>
      <p className="mt-2 text-xs text-[#c1aa9a]">{t("المكافآت بتظهر هنا فور اعتمادها من الإدارة.", "Rewards appear after they are approved.")}</p>
    </div>}
    {status==="ready"&&!!catalog?.items.length&&<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {catalog.items.map((item,index)=><article key={item.id}
        className="overflow-hidden rounded-[1.6rem] border border-[#d2b49d]/20 bg-[#1b1217]">
        <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-[#5e1e2b] via-[#351623] to-[#1b1116]">
          {item.kind==="DISCOUNT_PERCENT"?<Percent size={40} className="text-[#e9c9ac]"/>:<Scissors size={40} className="text-[#e9c9ac]"/>}
          <span className="absolute bottom-3 left-4 text-3xl font-black text-white/10">{String(index+1).padStart(2,"0")}</span>
        </div>
        <div className="space-y-3 p-5">
          <p dir="ltr" lang="en" className="text-[11px] font-black tracking-[.14em] text-[#d5baa7]">{item.nameEn}</p>
          <h2 className="text-lg font-bold text-[#fff2e5]">{localizedRewardName(lang,item)}</h2>
          {item.kind!==undefined&&<p className="text-sm font-semibold text-[#ead1b7]" data-testid="reward-effect">{effectLabel(item)}</p>}
          {item.kind===undefined
            ?<p className="text-xl font-black text-[#f1d0a6]">{coins(item.priceCoins)} <span className="text-sm">CC</span></p>
            :<p className="flex flex-wrap items-center gap-2 text-xl font-black text-[#f1d0a6]" data-testid="reward-price">
              {item.priceCoins>0&&<span>{coins(item.priceCoins)} <span className="text-sm">CC</span></span>}
              {item.priceCoins>0&&gemsOf(item)>0&&<span className="text-sm text-[#c3b0a2]">+</span>}
              {gemsOf(item)>0&&<span className="inline-flex items-center gap-1"><Gem size={16}/>{coins(gemsOf(item))} <span className="text-sm">{gemsWord(gemsOf(item))}</span></span>}
            </p>}
          <p className="text-xs text-[#c3b0a2]">{item.stockState==="out_of_stock"?t("غير متوفر حاليًا", "Currently unavailable"):item.canAfford===false?t("رصيدك أقل من سعر المكافأة", "Not enough coins"):item.canAffordGems===false?t("جواهرك أقل من سعر المكافأة", "Not enough gems"):catalog.purchaseEnabled&&item.purchaseAvailable?t("متاحة للشراء", "Available to buy"):t("عرض المكافأة متاح", "Available to view")}</p>
          <button type="button" onClick={()=>setSelected(selected===item.id?null:item.id)}
            aria-expanded={selected===item.id}
            className="min-h-11 w-full rounded-xl border border-[#d5bca6]/40 text-sm font-bold text-[#f1d8c3] hover:bg-white/5">
            {selected===item.id?t("إخفاء التفاصيل", "Hide details"):t("تفاصيل المكافأة", "Reward details")}
          </button>
          {selected===item.id&&<p role="region" className="rounded-xl bg-[#241820] p-3 text-xs leading-6 text-[#cdb8a8]">
            {item.description?localizedClubLabel(lang,item.description):t("خدمة من CUT Salon.", "CUT Salon service.")}
            {item.expiresAfterDays!==null&&<span className="block">{t(`صلاحية القسيمة بعد الشراء: ${item.expiresAfterDays} يوم.`,`Voucher valid for ${item.expiresAfterDays} days after purchase.`)}</span>}
            {!item.serviceMappingReady&&<span className="block text-amber-200">{t("ربط الخدمة بالكاشير تحت المراجعة.", "Service link is under review.")}</span>}
          </p>}
          {catalog.purchaseEnabled&&item.purchaseAvailable?(confirming?.id===item.id
            ?<div className="space-y-2 rounded-xl border border-[#ead1b7]/30 bg-[#241820] p-3">
              <p className="text-xs leading-6 text-[#eedcc9]">{t("هتدفع","You will pay")} {priceLabel(item)}
                {catalog.balance!==null&&item.priceCoins>0&&<> {t("ورصيدك هيبقى","leaving")} {coins(Math.round((catalog.balance-item.priceCoins)*100)/100)} CC</>}
                {typeof catalog.gemBalance==="number"&&gemsOf(item)>0&&<> {t("وهيفضلك","and")} {coins(catalog.gemBalance-gemsOf(item))} {gemsWord(catalog.gemBalance-gemsOf(item))}</>}{t(". متأكد؟",". Confirm?")}</p>
              <div className="flex gap-2">
                <button type="button" disabled={buying} onClick={()=>buy(item,confirming.key)}
                  className="min-h-11 flex-1 rounded-xl bg-[#ead1b7] px-3 text-sm font-bold text-[#27131b] disabled:opacity-60">
                  {buying?t("جاري الشراء…", "Purchasing…"):t("تأكيد الشراء", "Confirm purchase")}
                </button>
                <button type="button" disabled={buying} onClick={()=>{setConfirming(null);setBuyError(null);}}
                  className="min-h-11 rounded-xl border border-[#d5bca6]/40 px-3 text-sm font-bold text-[#f1d8c3] disabled:opacity-60">{t("إلغاء", "Cancel")}</button>
              </div>
            </div>
            :<button type="button" disabled={buying} onClick={()=>{setConfirming({id:item.id,key:newKey()});setBuyError(null);setBought(null);setBoxResult(null);}}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#ead1b7] px-4 text-sm font-bold text-[#27131b] disabled:opacity-60">
              {gemsOf(item)>0&&item.priceCoins<=0?<Gem size={15}/>:<Coins size={15}/>} {t("اشتري بـ","Buy for")} {priceLabel(item)}
            </button>)
          :<button type="button" disabled aria-label={catalog.purchaseEnabled?t("شراء ", "Buy ")+localizedRewardName(lang,item)+": "+reasonFor(item,catalog.balance,catalog.gemBalance):t("شراء ", "Buy ")+localizedRewardName(lang,item)+t(" غير متاح حاليًا", " unavailable now")}
            className="flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#614a48]/50 px-4 text-sm font-bold text-[#d8c4b6]/70">
            <LockKeyhole size={15}/> {catalog.purchaseEnabled?reasonFor(item,catalog.balance,catalog.gemBalance):t("الشراء قريبًا", "Purchasing coming soon")}
          </button>}
        </div>
      </article>)}
    </div>}
    <div className="flex items-start gap-2 rounded-xl border border-[#d9bca4]/15 bg-[#d9bca4]/5 p-4 text-xs leading-6 text-[#c9b7a8]">
      <ShieldCheck size={18} className="mt-1 shrink-0"/>
      {catalog?.purchaseEnabled
        ?t("الخصم بيحصل مرة واحدة بس لكل شراء، ولو الاتصال وقع وجرّبت تاني مش هيتخصم مرتين. المكافأة بتتباع لحد ما الكمية اللي الصالون حددها تخلص.", "Each purchase is charged once, even if you retry after a connection loss. Rewards are available while stock lasts.")+(catalog.gemBalance!==undefined?t(" صرف الجواهر مبينزلش مستواك.", " Spending gems does not lower your tier."):"")
        :t("لن يتم خصم أي Coins أو إنشاء قسيمة من الصفحة دي قبل اعتماد نظام الشراء الآمن وربطه بالفواتير.", "No coins will be charged and no voucher created before secure purchases are enabled.")}
    </div>
  </section>;
}
