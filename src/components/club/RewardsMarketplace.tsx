"use client";
import {useEffect,useRef,useState} from "react";
import {rewardPurchaseRequest,rewardPurchaseResponse,rewardIntentAction,rewardIntentResponse,rewardPurchaseRecoveryResponse,rewardVoucherResponse} from "@/lib/club/rewardPurchaseContract";
import type {z} from "zod";
import RewardPurchaseHistory from "./RewardPurchaseHistory";
import {Coins,Gift,LockKeyhole,RefreshCw,ShieldCheck,Scissors} from "lucide-react";
type Reward={
  id:number;nameAr:string;nameEn:string;description:string;priceCoins:number;
  serviceId:number|null;stockState:"available"|"out_of_stock";
  expiresAfterDays:number|null;canAfford:boolean|null;
  serviceMappingReady:boolean;purchaseAvailable:boolean;
};
type Catalog={ok:true;balance:number|null;purchaseEnabled:boolean;items:Reward[]};
type Intent=Extract<z.infer<typeof rewardIntentResponse>['intent'],{requestKey:string}>;
type Action=z.infer<typeof rewardIntentAction>;
type Receipt=Omit<z.infer<typeof rewardPurchaseResponse>["receipt"],"voucherCode">;
const canPurchase=(catalog:Catalog|null,item:Reward)=>catalog?.purchaseEnabled===true&&item.purchaseAvailable===true&&
  item.serviceMappingReady===true&&item.stockState==="available"&&item.canAfford===true&&
  catalog.balance!==null&&catalog.balance>=item.priceCoins&&
  rewardPurchaseRequest.safeParse({itemId:item.id,expectedCoins:item.priceCoins,idempotencyKey:"CATALOG_VALIDATION_ONLY_1"}).success;
const coins=(n:number)=>new Intl.NumberFormat("ar-EG",{maximumFractionDigits:2}).format(n);
export default function RewardsMarketplace(){
  const [catalog,setCatalog]=useState<Catalog|null>(null);
  const [status,setStatus]=useState<"loading"|"ready"|"sign-in"|"error">("loading");
  const [selected,setSelected]=useState<number|null>(null);
  const [reload,setReload]=useState(0);
  const [confirmation,setConfirmation]=useState<Reward|null>(null);
  const [intent,setIntent]=useState<Intent|null>(null);
  const [intentReady,setIntentReady]=useState(false);
  const [receipt,setReceipt]=useState<Receipt|null>(null);
  const [voucherCode,setVoucherCode]=useState<string|null>(null);
  const [voucherUnavailable,setVoucherUnavailable]=useState(false);
  const [sending,setSending]=useState(false);
  const [purchaseError,setPurchaseError]=useState(false);
  const active=useRef<AbortController|null>(null);
  const sendingRef=useRef(false);
  const locked=!intentReady||!!intent||!!receipt||sending;
  const actionClass="min-h-11 rounded-xl bg-[#ead1b7] px-4 font-bold text-[#27131b] disabled:opacity-50";
  const secondaryClass="min-h-11 rounded-xl border border-[#d5bba3]/40 px-4 disabled:opacity-50";

  // No browser persistence and no automatic financial POST. The server issues
  // the only valid key; recovery always reads the current cookie-owned intent.
  function resetAndReload(){
    active.current?.abort();active.current=null;sendingRef.current=false;
    setSending(false);setIntent(null);setIntentReady(false);setReceipt(null);
    setVoucherCode(null);setVoucherUnavailable(false);setConfirmation(null);setPurchaseError(false);
    setCatalog(null);setStatus("loading");setReload(n=>n+1);
  }
  function refreshCatalog(){if(!sendingRef.current)resetAndReload();}
  async function run(work:(signal:AbortSignal)=>Promise<void>){
    if(sendingRef.current)return;
    active.current?.abort();
    const controller=new AbortController();active.current=controller;
    sendingRef.current=true;setSending(true);setPurchaseError(false);
    try{await work(controller.signal);}
    catch{
      if(!controller.signal.aborted){
        // A POST may have committed before the response disappeared. Block new
        // purchases and clear secret data until a fresh current-session GET.
        setIntent(null);setIntentReady(false);setReceipt(null);setVoucherCode(null);setVoucherUnavailable(false);
        setConfirmation(null);setPurchaseError(true);
      }
    }finally{
      if(active.current===controller){active.current=null;sendingRef.current=false;setSending(false);}
    }
  }
  async function manage(action:Action,signal:AbortSignal){
    const r=await fetch("/api/club/rewards/intent",{
      method:"POST",credentials:"same-origin",cache:"no-store",signal,
      headers:{"Content-Type":"application/json"},body:JSON.stringify(action),
    });
    if(!r.ok)throw Error("INTENT_UNCONFIRMED");
    const parsed=rewardIntentResponse.safeParse(await r.json());
    if(signal.aborted)return;
    if(!parsed.success)throw Error("INTENT_UNCONFIRMED");
    const state=parsed.data.intent;
    if(action.action==="prepare"){
      if(!("requestKey" in state)||state.itemId!==action.itemId||state.expectedCoins!==action.expectedCoins)
        throw Error("INTENT_MISMATCH");
      setIntent(state);setIntentReady(true);setConfirmation(null);
    }else{
      if(state.status!==(action.action==="cancel"?"CANCELLED":"ACKNOWLEDGED"))throw Error("INTENT_UNCONFIRMED");
      resetAndReload();
    }
  }
  function confirmPurchase(){
    if(!confirmation||locked||sendingRef.current)return;
    const current=catalog?.items.find(x=>x.id===confirmation.id);
    if(!current||current.priceCoins!==confirmation.priceCoins||!canPurchase(catalog,current))return;
    const action=rewardIntentAction.safeParse({action:"prepare",itemId:current.id,expectedCoins:current.priceCoins});
    if(!action.success)return;
    // Save consent only; a separate explicit click is required to spend.
    void run(signal=>manage(action.data,signal));
  }
  function sendPurchase(attempt:Intent){
    if(!intentReady||intent?.requestKey!==attempt.requestKey||
       attempt.status!=="PENDING"||receipt)return;
    void run(async signal=>{
      const request=rewardPurchaseRequest.parse({itemId:attempt.itemId,expectedCoins:attempt.expectedCoins,idempotencyKey:attempt.requestKey});
      const r=await fetch("/api/club/rewards/purchase",{
        method:"POST",credentials:"same-origin",cache:"no-store",signal,
        headers:{"Content-Type":"application/json"},body:JSON.stringify(request),
      });
      if(!r.ok)throw Error("PURCHASE_UNCONFIRMED");
      const parsed=rewardPurchaseResponse.safeParse(await r.json());
      if(signal.aborted)return;
      if(!parsed.success||parsed.data.receipt.itemId!==attempt.itemId||
         parsed.data.receipt.coinsCharged!==attempt.expectedCoins)throw Error("PURCHASE_UNCONFIRMED");
      const {itemId,inventoryId,coinsCharged,balanceAfter}=parsed.data.receipt;
      setIntent({...attempt,status:"COMMITTED"});setReceipt({itemId,inventoryId,coinsCharged,balanceAfter});
      setVoucherCode(null);setVoucherUnavailable(false);
    });
  }
  function recoverPurchase(attempt:Intent){
    if(!intentReady||intent?.requestKey!==attempt.requestKey||attempt.status!=="COMMITTED"||receipt)return;
    void run(async signal=>{
      const r=await fetch("/api/club/rewards/purchases",{
        credentials:"same-origin",cache:"no-store",signal,
        headers:{"X-Cut-Club-Request-Key":attempt.requestKey},
      });
      if(!r.ok)throw Error("RECEIPT_UNCONFIRMED");
      const parsed=rewardPurchaseRecoveryResponse.safeParse(await r.json());
      if(signal.aborted)return;
      if(!parsed.success||parsed.data.status!=="COMMITTED"||
         parsed.data.receipt.itemId!==attempt.itemId||parsed.data.receipt.coinsCharged!==attempt.expectedCoins)
        throw Error("RECEIPT_UNCONFIRMED");
      const {itemId,inventoryId,coinsCharged,balanceAfter}=parsed.data.receipt;
      setReceipt({itemId,inventoryId,coinsCharged,balanceAfter});
      setVoucherCode(null);setVoucherUnavailable(false);
    });
  }
  function revealVoucher(){
    if(!receipt||intent?.status!=="COMMITTED"||sendingRef.current)return;
    if(voucherCode){setVoucherCode(null);return;}
    setVoucherUnavailable(false);
    void run(async signal=>{
      const r=await fetch("/api/club/rewards/voucher",{credentials:"same-origin",cache:"no-store",signal,
        headers:{"X-Cut-Club-Inventory-Id":String(receipt.inventoryId)}});
      if(signal.aborted)return;
      if(r.status===404){setVoucherUnavailable(true);return;}
      if(!r.ok)throw Error("VOUCHER_UNAVAILABLE");
      const parsed=rewardVoucherResponse.safeParse(await r.json());
      if(signal.aborted)return;
      if(!parsed.success||parsed.data.voucher.inventoryId!==receipt.inventoryId)throw Error("VOUCHER_MISMATCH");
      setVoucherCode(parsed.data.voucher.voucherCode);
    });
  }
  useEffect(()=>{
    const controller=new AbortController();active.current=controller;
    setStatus("loading");setCatalog(null);setSelected(null);setIntentReady(false);
    async function load(){
      try{
        const r=await fetch("/api/club/rewards",{credentials:"same-origin",cache:"no-store",signal:controller.signal});
        if(controller.signal.aborted)return;
        if(r.status===401||r.status===403){setStatus("sign-in");return;}
        if(!r.ok)throw Error("CATALOG_UNAVAILABLE");
        const data=await r.json() as Catalog;
        if(controller.signal.aborted)return;
        if(data.ok!==true||!Array.isArray(data.items))throw Error("CATALOG_INVALID");
        setCatalog(data);setStatus("ready");
        // The production catalog is intentionally read-only. Only future
        // server-issued purchase readiness triggers an intent recovery call.
        if(data.purchaseEnabled!==true)return;
        const recovery=await fetch("/api/club/rewards/intent",{credentials:"same-origin",cache:"no-store",signal:controller.signal});
        if(controller.signal.aborted)return;
        if(recovery.status===401){setCatalog(null);setStatus("sign-in");return;}
        if(!recovery.ok)throw Error("INTENT_UNAVAILABLE");
        const parsed=rewardIntentResponse.safeParse(await recovery.json());
        if(controller.signal.aborted)return;
        if(!parsed.success)throw Error("INTENT_INVALID");
        const state=parsed.data.intent;
        if(state.status!=="NONE"&&!("requestKey" in state))throw Error("INTENT_INVALID");
        setIntent("requestKey" in state?state:null);setIntentReady(true);
      }catch{
        if(!controller.signal.aborted){setPurchaseError(true);setIntentReady(false);setStatus(old=>old==="ready"?"ready":"error");}
      }finally{if(active.current===controller)active.current=null;}
    }
    void load();
    return ()=>{controller.abort();active.current?.abort();active.current=null;sendingRef.current=false;};
  },[reload]);
  useEffect(()=>{
    // Clear any account-specific receipt immediately when the page is hidden,
    // and revalidate current ownership on return (including bfcache restore).
    const clear=()=>{
      active.current?.abort();active.current=null;sendingRef.current=false;
      setSending(false);setReceipt(null);setVoucherCode(null);setVoucherUnavailable(false);setIntent(null);
      setIntentReady(false);setConfirmation(null);setCatalog(null);setStatus("loading");
    };
    const visibility=()=>{if(document.visibilityState==="hidden")clear();else resetAndReload();};
    const restored=(event:PageTransitionEvent)=>{if(event.persisted)resetAndReload();};
    document.addEventListener("visibilitychange",visibility);
    window.addEventListener("pageshow",restored);
    return ()=>{document.removeEventListener("visibilitychange",visibility);window.removeEventListener("pageshow",restored);};
  },[]);
  return <section dir="rtl" lang="ar" aria-label="كتالوج المكافآت" className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p dir="ltr" lang="en" className="text-xs font-black tracking-[.22em] text-[#dec1a8]">CUT CLUB / REWARDS</p>
        <h1 className="mt-2 text-2xl font-black sm:text-3xl">مكافآتك تستنى زيارتك</h1>
        <p className="mt-3 text-sm leading-7 text-[#c4b1a2]">مكافآت CUT CLUB وأسعارها الحقيقية من الكاشير. {catalog?.purchaseEnabled===true?"اختار مكافأتك وراجع عدد النقاط قبل التأكيد.":"استبدال النقاط بمكافآت هيتاح بعد اكتمال الربط المالي."}</p>
      </div>
      <button type="button" onClick={refreshCatalog} disabled={sending}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#d5bba3]/25 px-4 text-sm font-bold text-[#ebd0b5] hover:bg-white/5">
        <RefreshCw size={16} className={status==="loading"?"animate-spin":""}/> تحديث
      </button>
    </header>
    {catalog&&status==="ready"&&<div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#dec1a8]/20 bg-[#24141d] p-5">
      <div className="flex items-center gap-3"><Coins className="text-[#efcb9f]"/>
        <div><p className="text-xs text-[#c9b5a4]">رصيد CUT Coins</p>
          <p className="mt-1 text-2xl font-black tabular-nums">{catalog.balance===null?"غير متاح":coins(catalog.balance)+" CC"}</p></div>
      </div>
      <span className="rounded-full border border-[#f0ca9a]/25 px-3 py-1.5 text-xs font-semibold text-[#eacaaa]">{catalog.purchaseEnabled===true?"المكافآت المتاحة":"متجر للعرض — الشراء قيد التجهيز"}</span>
    </div>}
    {confirmation&&!locked&&<section aria-label="تأكيد شراء المكافأة" className="space-y-3 rounded-2xl border border-[#dec1a8]/25 bg-[#24141d] p-5">
      <h2 className="text-lg font-bold">تأكيد شراء {confirmation.nameAr}</h2>
      <p className="text-sm leading-6">هيتم خصم {coins(confirmation.priceCoins)} CC من رصيدك.</p>
      {purchaseError&&<p role="alert">تعذر بدء الشراء بأمان. جرّب تحديث الصفحة.</p>}
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={confirmPurchase} disabled={sending} className="min-h-11 rounded-xl bg-[#ead1b7] px-4 font-bold text-[#27131b]">حفظ طلب الشراء</button>
        <button type="button" onClick={()=>{setConfirmation(null);setPurchaseError(false);}} className="min-h-11 rounded-xl border border-[#d5bba3]/40 px-4">إلغاء</button>
      </div>
    </section>}
    {catalog?.purchaseEnabled===true&&!intentReady&&<div className="space-y-3 rounded-2xl border border-[#dec1a8]/25 p-5">
      {purchaseError?<><p role="alert">مش قادرين نتأكد من آخر طلب. حدّث حالة الطلب قبل أي شراء جديد.</p>
        <button type="button" disabled={sending} onClick={refreshCatalog} className={actionClass}>إعادة التحقق من الطلب</button></>:<p role="status">جاري التحقق من طلباتك الحالية…</p>}
    </div>}
    {intentReady&&intent&&!receipt&&<section aria-label="متابعة عملية الشراء" className="space-y-3 rounded-2xl border border-[#dec1a8]/25 p-5">
      <h2 className="font-bold">{catalog?.items.find(i=>i.id===intent.itemId)?.nameAr??"مكافأة CUT CLUB"} — {coins(intent.expectedCoins)} CC</h2>
      {intent.status==="PENDING"&&<><p>طلبك محفوظ. مفيش خصم جديد إلا بعد تأكيدك لتنفيذ الشراء.</p>
        <button type="button" disabled={sending} onClick={()=>sendPurchase(intent)} className={actionClass}>تنفيذ الشراء</button></>}
      {intent.status==="COMMITTED"&&<><p role="status">عملية الشراء مؤكدة. استرجع إيصالك وكود القسيمة.</p>
        <button type="button" disabled={sending} onClick={()=>recoverPurchase(intent)} className={actionClass}>استرجاع إيصال الشراء</button></>}
      {intent.status==="EXPIRED_UNCONFIRMED"&&<p role="alert">انتهت صلاحية تأكيد السعر. يمكنك إلغاء الطلب غير المؤكد بعد التحقق من السيرفر.</p>}
      {intent.status!=="COMMITTED"&&<button type="button" disabled={sending} onClick={()=>void run(signal=>manage({action:"cancel",requestKey:intent.requestKey},signal))} className={secondaryClass}>إلغاء الطلب المحفوظ</button>}
      {sending&&<p role="status">جاري التحقق من العملية…</p>}
    </section>}
    {receipt&&<section aria-label="إيصال شراء المكافأة" className="space-y-3 rounded-2xl border border-[#dec1a8]/25 bg-[#24141d] p-5">
      <h2 role="status" className="text-lg font-bold">تم شراء المكافأة</h2>
      <p>تم خصم {coins(receipt.coinsCharged)} CC</p>
      <p>رصيدك بعد العملية: {coins(receipt.balanceAfter)} CC</p>
      <p className="text-xs text-[#c4b1a2]">الرصيد أعلاه هو نتيجة هذه العملية. حدّث المتجر لمعرفة الرصيد الحالي.</p>
      <button type="button" disabled={sending} onClick={revealVoucher} className="min-h-11 rounded-xl border border-[#d5bba3]/40 px-4">{voucherCode?"إخفاء كود القسيمة":"إظهار كود القسيمة"}</button>
      {voucherCode&&<p dir="ltr" className="break-all select-all rounded-xl bg-black/25 p-3 font-mono text-sm">{voucherCode}</p>}
      {voucherUnavailable&&<p role="alert" className="text-xs">القسيمة غير متاحة حاليًا. ممكن تكون مستخدمة أو منتهية. عملية الشراء نفسها مؤكدة ويمكنك إغلاق الطلب.</p>}
      <p className="text-xs">اعرض الكود على موظف الكاشير عند استخدام المكافأة.</p>
      <p className="text-xs">بعد إغلاق الطلب، تقدر ترجع لسجل العمليات المؤكدة وتظهر كود القسيمة طالما لسه صالحة وغير مستخدمة.</p>
      <button type="button" disabled={sending||(!voucherCode&&!voucherUnavailable)||!intent} onClick={()=>{if(intent)void run(signal=>manage({action:"acknowledge",requestKey:intent.requestKey},signal));}} className={actionClass}>{voucherUnavailable?"إغلاق الطلب المؤكد":"استلمت الكود — إغلاق الطلب"}</button>
    </section>}
    {status==="ready"&&catalog?.purchaseEnabled===true&&<RewardPurchaseHistory key={reload} items={catalog.items}/>}
    {status==="loading"&&<div role="status" className="rounded-2xl border border-[#dac1aa]/20 p-10 text-center text-sm text-[#dec1aa]">جاري تحميل المكافآت من CUT Salon…</div>}
    {status==="sign-in"&&<div role="status" className="rounded-2xl border border-[#dac1aa]/20 p-8 text-center">
      <LockKeyhole className="mx-auto text-[#debd9e]" size={30}/>
      <p className="mt-4 font-bold">سجّل دخولك بحساب CUT CLUB علشان تشوف المكافآت.</p>
      <a href="/club" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#ead1b7] px-5 text-sm font-bold text-[#27131b]">تسجيل الدخول</a>
    </div>}
    {status==="error"&&<div role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-950/20 p-7 text-sm text-[#f2c8c3]">تعذر تحميل المكافآت حاليًا. جرّب التحديث.</div>}
    {status==="ready"&&catalog?.items.length===0&&<div className="rounded-2xl border border-dashed border-[#dac1aa]/25 p-10 text-center">
      <Gift className="mx-auto text-[#dab99b]" size={30}/>
      <p className="mt-4 text-sm font-semibold">مفيش مكافآت منشورة ومتاحة للعرض حاليًا.</p>
      <p className="mt-2 text-xs text-[#c1aa9a]">المكافآت بتظهر هنا فور اعتمادها من الإدارة.</p>
    </div>}
    {status==="ready"&&!!catalog?.items.length&&<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {catalog.items.map((item,index)=><article key={item.id}
        className="overflow-hidden rounded-[1.6rem] border border-[#d2b49d]/20 bg-[#1b1217]">
        <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-[#5e1e2b] via-[#351623] to-[#1b1116]">
          <Scissors size={40} className="text-[#e9c9ac]"/>
          <span className="absolute bottom-3 left-4 text-3xl font-black text-white/10">0{index+1}</span>
        </div>
        <div className="space-y-3 p-5">
          <p dir="ltr" lang="en" className="text-[11px] font-black tracking-[.14em] text-[#d5baa7]">{item.nameEn}</p>
          <h2 className="text-lg font-bold text-[#fff2e5]">{item.nameAr}</h2>
          <p className="text-xl font-black text-[#f1d0a6]">{coins(item.priceCoins)} <span className="text-sm">CC</span></p>
          <p className="text-xs text-[#c3b0a2]">{item.stockState==="out_of_stock"?"غير متوفر حاليًا":item.canAfford===false?"رصيدك أقل من سعر المكافأة":"عرض المكافأة متاح"}</p>
          <button type="button" onClick={()=>setSelected(selected===item.id?null:item.id)}
            aria-expanded={selected===item.id}
            className="min-h-11 w-full rounded-xl border border-[#d5bca6]/40 text-sm font-bold text-[#f1d8c3] hover:bg-white/5">
            {selected===item.id?"إخفاء التفاصيل":"تفاصيل المكافأة"}
          </button>
          {selected===item.id&&<p role="region" className="rounded-xl bg-[#241820] p-3 text-xs leading-6 text-[#cdb8a8]">
            {item.description||"خدمة من CUT Salon."}
            {item.expiresAfterDays!==null&&<span className="block">صلاحية القسيمة بعد الشراء: {item.expiresAfterDays} يوم.</span>}
            {!item.serviceMappingReady&&<span className="block text-amber-200">ربط الخدمة بالكاشير تحت المراجعة.</span>}
          </p>}
          {canPurchase(catalog,item)?<button type="button" disabled={locked||!!confirmation}
            onClick={()=>{if(!locked){setConfirmation(item);setPurchaseError(false);}}}
            aria-label={"شراء "+item.nameAr}
            className="min-h-11 w-full rounded-xl bg-[#ead1b7] px-4 text-sm font-bold text-[#27131b] disabled:opacity-50">شراء المكافأة</button>:
          <button type="button" disabled aria-label={"شراء "+item.nameAr+" غير متاح حاليًا"}
            className="flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#614a48]/50 px-4 text-sm font-bold text-[#d8c4b6]/70">
            <LockKeyhole size={15}/> {catalog.purchaseEnabled===true?"غير متاح":"الشراء قريبًا"}
          </button>}
        </div>
      </article>)}
    </div>}
    <div className="flex items-start gap-2 rounded-xl border border-[#d9bca4]/15 bg-[#d9bca4]/5 p-4 text-xs leading-6 text-[#c9b7a8]">
      <ShieldCheck size={18} className="mt-1 shrink-0"/>
      {catalog?.purchaseEnabled===true?"راجع عدد النقاط قبل التأكيد. لا تعِد الشراء إذا كانت نتيجة طلبك غير مؤكدة.":"لن يتم خصم أي Coins أو إنشاء قسيمة من الصفحة دي قبل اعتماد نظام الشراء الآمن وربطه بالفواتير."}
    </div>
  </section>;
}
