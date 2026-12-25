"use client";
import {useEffect,useState} from "react";
import {CheckCircle2,Coins,Gem,Gift,LockKeyhole,Percent,RefreshCw,ShieldCheck,Scissors} from "lucide-react";
import {type Reward,type Catalog,type Bought,type BoxResult,gemsOf,gemsWord,priceLabel,effectLabel,reasonFor,coins} from "./rewardLabels";
import MysteryBoxes,{BoxResultBanner} from "./MysteryBoxes";
import {motion,useReducedMotion} from "framer-motion";
import {useClubFun,chunkyGold,chunkyGhost} from "./fun/ClubFunContext";
import Celebration from "./fun/Celebration";
import {MascotSays} from "./fun/FunBits";
/** One key per purchase attempt; a retry of the same attempt reuses it, so a coin is never spent twice. */
const newKey=()=>typeof crypto!=="undefined"&&"randomUUID" in crypto
  ? crypto.randomUUID()
  : Array.from({length:32},()=>"abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random()*36)]).join("");
export default function RewardsMarketplace(){
  const [catalog,setCatalog]=useState<Catalog|null>(null);
  const [status,setStatus]=useState<"loading"|"ready"|"sign-in"|"error">("loading");
  const [selected,setSelected]=useState<number|null>(null);
  const [reload,setReload]=useState(0);
  const [confirming,setConfirming]=useState<{id:number;key:string}|null>(null);
  const [buying,setBuying]=useState(false);
  const [buyError,setBuyError]=useState<string|null>(null);
  const [bought,setBought]=useState<Bought|null>(null);
  const [boxResult,setBoxResult]=useState<BoxResult|null>(null);
  const {enabled:fun,demo}=useClubFun();
  const reduced=useReducedMotion();
  const [party,setParty]=useState(false);
  async function buy(item:Reward,key:string){
    setBuying(true);setBuyError(null);
    if(demo){
      // Owner's preview: nothing is sent; only the sample balance changes on screen.
      const c=catalog;const gems=gemsOf(item);
      const balanceAfter=Math.max(0,(c?.balance??0)-item.priceCoins);
      const gemsAfter=typeof c?.gemBalance==="number"?Math.max(0,c.gemBalance-gems):null;
      setCatalog(prev=>prev&&{...prev,balance:balanceAfter,gemBalance:gemsAfter??prev.gemBalance});
      setBought({nameAr:item.nameAr,coinsCharged:item.priceCoins,balanceAfter,voucherCode:"CUT-PREVIEW-"+key.slice(0,8).toUpperCase(),
        expiresAfterDays:item.expiresAfterDays,gemsCharged:gems,gemsAfter});
      setConfirming(null);setBuying(false);if(fun)setParty(true);return;
    }
    try{
      const r=await fetch("/api/club/rewards/purchase",{
        method:"POST",credentials:"same-origin",cache:"no-store",
        headers:{"Content-Type":"application/json"},
        // A reward priced in gems also sends the gems price the member agreed to.
        body:JSON.stringify(gemsOf(item)>0
          ?{itemId:item.id,expectedCoins:item.priceCoins,expectedGems:gemsOf(item),idempotencyKey:key}
          :{itemId:item.id,expectedCoins:item.priceCoins,idempotencyKey:key}),
      });
      const data=await r.json().catch(()=>null) as {ok?:boolean;coinsCharged?:number;balanceAfter?:number;voucherCode?:string;gemsCharged?:number;gemsAfter?:number}|null;
      if(r.ok&&data?.ok&&typeof data.balanceAfter==="number"&&typeof data.coinsCharged==="number"&&typeof data.voucherCode==="string"){
        setBought({nameAr:item.nameAr,coinsCharged:data.coinsCharged,balanceAfter:data.balanceAfter,voucherCode:data.voucherCode,expiresAfterDays:item.expiresAfterDays,
          gemsCharged:typeof data.gemsCharged==="number"?data.gemsCharged:0,gemsAfter:typeof data.gemsAfter==="number"?data.gemsAfter:null});
        setConfirming(null);setReload(n=>n+1);if(fun)setParty(true);return;
      }
      if(r.status===401||r.status===403){setStatus("sign-in");setConfirming(null);return;}
      if(r.status===409){
        // Refused by the cashier system (stock, balance or price changed); nothing was charged.
        setBuyError("المكافأة دي مش متاحة دلوقتي: ممكن تكون خلصت أو رصيدك أو السعر اتغير. مفيش أي Coins اتخصمت ولا جواهر.");
        setConfirming(null);setReload(n=>n+1);return;
      }
      setBuyError("تعذر إتمام الشراء دلوقتي. جرّب تاني بنفس الزرار، ومش هيتخصم منك مرتين.");
    }catch{
      setBuyError("الاتصال اتقطع. جرّب تاني بنفس الزرار، ومش هيتخصم منك مرتين.");
    }finally{setBuying(false);}
  }
  useEffect(()=>{
    if(demo){setCatalog(c=>c??demo.catalog);setStatus("ready");return;}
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
  },[reload,demo]);
  return <section dir="rtl" lang="ar" aria-label="كتالوج المكافآت" className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <p dir="ltr" lang="en" className="text-xs font-black tracking-[.22em] text-[#dec1a8]">CUT CLUB / REWARDS</p>
        <h1 className="mt-2 text-2xl font-black sm:text-3xl">مكافآتك تستنى زيارتك</h1>
        <p className="mt-3 text-sm leading-7 text-[#c4b1a2]">{catalog?.purchaseEnabled
          ?(catalog.gemBalance!==undefined
            ?"اشتري المكافأة بالـ Coins أو الجواهر أو الاتنين، وهتلاقي القسيمة في محفظتك. في زيارتك الجاية قول للكاشير وهو يطبّقها على الخدمة."
            :"اشتري المكافأة بالـ Coins بتاعتك، وهتلاقي القسيمة في محفظتك. في زيارتك الجاية قول للكاشير وهو يطبّقها على الخدمة.")
          :"مكافآت CUT CLUB وأسعارها الحقيقية من الكاشير. استبدال النقاط بمكافآت هيتاح بعد اكتمال الربط المالي."}</p>
      </div>
      <button type="button" onClick={()=>setReload(n=>n+1)}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#d5bba3]/25 px-4 text-sm font-bold text-[#ebd0b5] hover:bg-white/5">
        <RefreshCw size={16} className={status==="loading"?"animate-spin":""}/> تحديث
      </button>
    </header>
    {catalog&&status==="ready"&&<div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#dec1a8]/20 bg-[#24141d] p-5">
      <div className="flex items-center gap-3"><Coins className="text-[#efcb9f]"/>
        <div><p className="text-xs text-[#c9b5a4]">رصيد CUT Coins</p>
          <p className="mt-1 text-2xl font-black tabular-nums">{catalog.balance===null?"غير متاح":coins(catalog.balance)+" CC"}</p></div>
      </div>
      {catalog.gemBalance!==undefined&&<div className="flex items-center gap-3" data-testid="rewards-gem-balance"><Gem className="text-[#efcb9f]"/>
        <div><p className="text-xs text-[#c9b5a4]">جواهر تقدر تصرفها</p>
          <p className="mt-1 text-2xl font-black tabular-nums">{catalog.gemBalance===null?"غير متاح":coins(catalog.gemBalance)}</p></div>
      </div>}
      <span className="rounded-full border border-[#f0ca9a]/25 px-3 py-1.5 text-xs font-semibold text-[#eacaaa]">{catalog.purchaseEnabled?"اشتري مكافأتك بالـ Coins":"متجر للعرض — الشراء قيد التجهيز"}</span>
    </div>}
    {fun&&<Celebration open={party&&!!bought} title={bought?`مبروك! ${bought.nameAr} بقت بتاعتك`:""} onClose={()=>setParty(false)} closeLabel="يا سلام، تمام">
      {bought&&<><p>القسيمة نزلت محفظتك. في زيارتك الجاية قول للكاشير وهو يطبّقها.</p>
        <p className="text-xs text-[#a99592]">رصيدك دلوقتي {coins(bought.balanceAfter)} CC</p></>}
    </Celebration>}
    {fun&&status==="ready"&&<MascotSays mood={catalog?.balance&&catalog.balance>=60?"happy":"idle"} size={84}>
      {catalog?.balance!==null&&catalog?.balance!==undefined
        ?catalog.balance>=60?`معاك ${coins(catalog.balance)} كوين. اختار مكافأتك أو جرّب حظك في الصندوق!`:`معاك ${coins(catalog.balance)} كوين. كل زيارة بتزوّد رصيدك.`
        :"المكافآت دي مستنياك."}
    </MascotSays>}
    {bought&&<div role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-950/20 p-5 text-sm text-[#d7f2e3]">
      <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-300" size={20}/>
      <div className="space-y-1">
        <p className="font-bold">اشتريت {bought.nameAr} بـ {[bought.coinsCharged>0?coins(bought.coinsCharged)+" CC":"",bought.gemsCharged>0?coins(bought.gemsCharged)+" "+gemsWord(bought.gemsCharged):""].filter(Boolean).join(" + ")}. رصيدك دلوقتي {coins(bought.balanceAfter)} CC{bought.gemsAfter!==null&&<> و{coins(bought.gemsAfter)} {gemsWord(bought.gemsAfter)}</>}.</p>
        <p>القسيمة في محفظتك. في زيارتك الجاية قول للكاشير وهو يطبّقها على الخدمة.{bought.expiresAfterDays!==null&&` صلاحيتها ${bought.expiresAfterDays} يوم.`}</p>
        <p dir="ltr" lang="en" className="font-mono text-[11px] text-[#a9cdb9]">{bought.voucherCode}</p>
      </div>
    </div>}
    {boxResult&&<BoxResultBanner result={boxResult}/>}
    {buyError&&<div role="alert" className="rounded-2xl border border-amber-400/30 bg-amber-950/20 p-5 text-sm text-[#f3dcb5]">{buyError}</div>}
    {status==="loading"&&<div role="status" className="rounded-2xl border border-[#dac1aa]/20 p-10 text-center text-sm text-[#dec1aa]">جاري تحميل المكافآت من CUT Salon…</div>}
    {status==="sign-in"&&<div role="status" className="rounded-2xl border border-[#dac1aa]/20 p-8 text-center">
      <LockKeyhole className="mx-auto text-[#debd9e]" size={30}/>
      <p className="mt-4 font-bold">سجّل دخولك بحساب CUT CLUB علشان تشوف المكافآت.</p>
      <a href="/club" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#ead1b7] px-5 text-sm font-bold text-[#27131b]">تسجيل الدخول</a>
    </div>}
    {status==="error"&&<div role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-950/20 p-7 text-sm text-[#f2c8c3]">تعذر تحميل المكافآت حاليًا. جرّب التحديث.</div>}
    {status==="ready"&&catalog?.boxes&&catalog.boxes.length>0&&<MysteryBoxes boxes={catalog.boxes} balance={catalog.balance}
      purchaseEnabled={catalog.purchaseEnabled} onSignIn={()=>setStatus("sign-in")}
      onResult={r=>{setBoxResult(r);setBought(null);if(demo)setCatalog(c=>c&&{...c,balance:r.balanceAfter});setReload(n=>n+1);}}
      onError={m=>{setBuyError(m);if(m)setBoxResult(null);}} onRefresh={()=>setReload(n=>n+1)}/>}
    {status==="ready"&&catalog?.items.length===0&&!catalog.boxes?.length&&<div className="rounded-2xl border border-dashed border-[#dac1aa]/25 p-10 text-center">
      <Gift className="mx-auto text-[#dab99b]" size={30}/>
      <p className="mt-4 text-sm font-semibold">مفيش مكافآت منشورة ومتاحة للعرض حاليًا.</p>
      <p className="mt-2 text-xs text-[#c1aa9a]">المكافآت بتظهر هنا فور اعتمادها من الإدارة.</p>
    </div>}
    {status==="ready"&&!!catalog?.items.length&&<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {catalog.items.map((item,index)=><motion.article key={item.id}
        initial={fun&&!reduced?{opacity:0,y:18,scale:.96}:false} animate={{opacity:1,y:0,scale:1}}
        transition={{type:"spring",stiffness:300,damping:22,delay:index*.06}}
        whileHover={fun&&!reduced?{y:-4}:undefined}
        className={"overflow-hidden rounded-[1.6rem] bg-[#1b1217] "+(fun?"border-2 border-white/10 shadow-[0_6px_0_rgba(0,0,0,.35)]":"border border-[#d2b49d]/20")}>
        <div className="relative flex h-36 items-center justify-center bg-gradient-to-br from-[#5e1e2b] via-[#351623] to-[#1b1116]">
          {fun&&item.kind==="DISCOUNT_PERCENT"&&typeof item.discountPercent==="number"
            ?<motion.span dir="ltr" className="text-5xl font-black text-[#ffe3b0] drop-shadow-[0_4px_0_rgba(0,0,0,.35)]"
              animate={reduced?undefined:{rotate:[0,-4,4,0]}} transition={{duration:.5,repeat:Infinity,repeatDelay:3+index}}>-{item.discountPercent}%</motion.span>
            :item.kind==="DISCOUNT_PERCENT"?<Percent size={40} className="text-[#e9c9ac]"/>:<Scissors size={40} className="text-[#e9c9ac]"/>}
          {fun&&item.kind==="FREE_SERVICE"&&<span className="absolute right-3 top-3 rounded-full bg-[#f2c46d] px-2.5 py-1 text-[11px] font-black text-[#2a1408]">ببلاش!</span>}
          <span className="absolute bottom-3 left-4 text-3xl font-black text-white/10">{String(index+1).padStart(2,"0")}</span>
        </div>
        <div className="space-y-3 p-5">
          <p dir="ltr" lang="en" className="text-[11px] font-black tracking-[.14em] text-[#d5baa7]">{item.nameEn}</p>
          <h2 className="text-lg font-bold text-[#fff2e5]">{item.nameAr}</h2>
          {item.kind!==undefined&&<p className="text-sm font-semibold text-[#ead1b7]" data-testid="reward-effect">{effectLabel(item)}</p>}
          {item.kind===undefined
            ?<p className="text-xl font-black text-[#f1d0a6]">{coins(item.priceCoins)} <span className="text-sm">CC</span></p>
            :<p className="flex flex-wrap items-center gap-2 text-xl font-black text-[#f1d0a6]" data-testid="reward-price">
              {item.priceCoins>0&&<span>{coins(item.priceCoins)} <span className="text-sm">CC</span></span>}
              {item.priceCoins>0&&gemsOf(item)>0&&<span className="text-sm text-[#c3b0a2]">+</span>}
              {gemsOf(item)>0&&<span className="inline-flex items-center gap-1"><Gem size={16}/>{coins(gemsOf(item))} <span className="text-sm">{gemsWord(gemsOf(item))}</span></span>}
            </p>}
          <p className="text-xs text-[#c3b0a2]">{item.stockState==="out_of_stock"?"غير متوفر حاليًا":item.canAfford===false?"رصيدك أقل من سعر المكافأة":item.canAffordGems===false?"جواهرك أقل من سعر المكافأة":catalog.purchaseEnabled&&item.purchaseAvailable?"متاحة للشراء":"عرض المكافأة متاح"}</p>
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
          {catalog.purchaseEnabled&&item.purchaseAvailable?(confirming?.id===item.id
            ?<div className="space-y-2 rounded-xl border border-[#ead1b7]/30 bg-[#241820] p-3">
              <p className="text-xs leading-6 text-[#eedcc9]">هتدفع {priceLabel(item)}
                {catalog.balance!==null&&item.priceCoins>0&&<> ورصيدك هيبقى {coins(Math.round((catalog.balance-item.priceCoins)*100)/100)} CC</>}
                {typeof catalog.gemBalance==="number"&&gemsOf(item)>0&&<> وهيفضلك {coins(catalog.gemBalance-gemsOf(item))} {gemsWord(catalog.gemBalance-gemsOf(item))}</>}. متأكد؟</p>
              <div className="flex gap-2">
                <button type="button" disabled={buying} onClick={()=>buy(item,confirming.key)}
                  className={fun?chunkyGold+" flex-1":"min-h-11 flex-1 rounded-xl bg-[#ead1b7] px-3 text-sm font-bold text-[#27131b] disabled:opacity-60"}>
                  {buying?"جاري الشراء…":"تأكيد الشراء"}
                </button>
                <button type="button" disabled={buying} onClick={()=>{setConfirming(null);setBuyError(null);}}
                  className={fun?chunkyGhost:"min-h-11 rounded-xl border border-[#d5bca6]/40 px-3 text-sm font-bold text-[#f1d8c3] disabled:opacity-60"}>إلغاء</button>
              </div>
            </div>
            :<button type="button" disabled={buying} onClick={()=>{setConfirming({id:item.id,key:newKey()});setBuyError(null);setBought(null);setBoxResult(null);}}
              className={fun?chunkyGold+" w-full":"flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#ead1b7] px-4 text-sm font-bold text-[#27131b] disabled:opacity-60"}>
              {gemsOf(item)>0&&item.priceCoins<=0?<Gem size={15}/>:<Coins size={15}/>} اشتري بـ {priceLabel(item)}
            </button>)
          :<button type="button" disabled aria-label={catalog.purchaseEnabled?"شراء "+item.nameAr+": "+reasonFor(item,catalog.balance,catalog.gemBalance):"شراء "+item.nameAr+" غير متاح حاليًا"}
            className="flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-[#614a48]/50 px-4 text-sm font-bold text-[#d8c4b6]/70">
            <LockKeyhole size={15}/> {catalog.purchaseEnabled?reasonFor(item,catalog.balance,catalog.gemBalance):"الشراء قريبًا"}
          </button>}
        </div>
      </motion.article>)}
    </div>}
    <div className="flex items-start gap-2 rounded-xl border border-[#d9bca4]/15 bg-[#d9bca4]/5 p-4 text-xs leading-6 text-[#c9b7a8]">
      <ShieldCheck size={18} className="mt-1 shrink-0"/>
      {catalog?.purchaseEnabled
        ?"الخصم بيحصل مرة واحدة بس لكل شراء، ولو الاتصال وقع وجرّبت تاني مش هيتخصم مرتين. المكافأة بتتباع لحد ما الكمية اللي الصالون حددها تخلص."+(catalog.gemBalance!==undefined?" صرف الجواهر مبينزلش مستواك.":"")
        :"لن يتم خصم أي Coins أو إنشاء قسيمة من الصفحة دي قبل اعتماد نظام الشراء الآمن وربطه بالفواتير."}
    </div>
  </section>;
}
