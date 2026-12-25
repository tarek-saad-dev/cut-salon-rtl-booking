"use client";
import {useEffect,useState} from "react";
import {Check,Clock,Coins,Gem,Network,Trophy,UserRound} from "lucide-react";
import type {ClubReferralTree} from "@/lib/club/clubReferralTree";
import {motion,useReducedMotion} from "framer-motion";
import {useClubFun} from "./fun/ClubFunContext";
import {XpBar} from "./fun/FunBits";
import Shanabo from "./fun/Shanabo";

type Active=Extract<ClubReferralTree,{status:"ACTIVE"}>;
type Status="loading"|"hidden"|"error"|"ready";
const ar=(n:number)=>n.toLocaleString("ar-EG");

function prize(p:{coins:number;gems:number;titleAr:string|null}){
  return [p.gems?`${ar(p.gems)} جوهرة`:"",p.coins?`${ar(p.coins)} كوين`:"",p.titleAr?`لقب «${p.titleAr}»`:""].filter(Boolean).join(" و");
}

function Person({name,returned,sub}:{name:string;returned:boolean;sub?:string}){
  return <div className="flex min-h-12 items-center gap-3 rounded-xl border border-[#e6c5a5]/20 bg-black/20 px-3 py-2">
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#ead1b7]/15 text-[#fae4d2]"><UserRound size={16}/></span>
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-bold text-[#fff7ed]">{name}</p>
      {sub&&<p className="text-xs text-[#c8b5a6]">{sub}</p>}
    </div>
    {returned
      ?<span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300"><Check size={14}/>رجع تاني</span>
      :<span className="inline-flex items-center gap-1 text-xs text-[#d8bfaa]"><Clock size={14}/>لسه مرجعش</span>}
  </div>;
}

const initial=(n:string)=>Array.from(n.trim())[0]??"؟";
const HUES=["#f2c46d","#8fd0ff","#e8798a","#b98cff","#58cc7a","#ffb36b"];

/** The playful tree: you on top, friends pop in under you with lines growing between, milestones as badges. */
function FunTree({tree}:{tree:Active}){
  const reduced=useReducedMotion();
  const friends=tree.nodes.filter(n=>n.depth===1);
  const under=(id:string)=>tree.nodes.filter(n=>n.depth===2&&n.parent===id);
  const next=tree.milestones.next;
  const base=next?Math.max(0,...tree.milestones.steps.filter(s=>s.size<=tree.size).map(s=>s.size)):0;
  const pop=(i:number)=>({initial:reduced?false:{scale:0,opacity:0},animate:{scale:1,opacity:1},
    transition:{type:"spring" as const,stiffness:420,damping:18,delay:.15+i*.09}});
  const grow=(i:number)=>({initial:reduced?false:{scaleY:0},animate:{scaleY:1},transition:{duration:.35,delay:.1+i*.09}});
  const Bubble=({name,returned,i,small=false}:{name:string;returned:boolean;i:number;small?:boolean})=>
    <motion.div {...pop(i)} className="flex flex-col items-center gap-1" data-testid="club-fun-tree-person">
      <span className={"relative grid place-items-center rounded-full font-black text-[#1b0f14] shadow-[0_4px_0_rgba(0,0,0,.35)] "+(small?"h-11 w-11 text-base":"h-14 w-14 text-xl")}
        style={{background:HUES[i%HUES.length]}}>
        {initial(name)}
        {returned&&<motion.span aria-hidden="true" className="absolute -bottom-1 -left-1 grid h-5 w-5 place-items-center rounded-full bg-[#58cc7a] text-[#0c2a16] ring-2 ring-[#1b1217]"
          animate={reduced?undefined:{scale:[1,1.2,1]}} transition={{duration:1.2,repeat:Infinity,repeatDelay:1.5}}><Check size={12}/></motion.span>}
      </span>
      <span className="max-w-[5.5rem] truncate text-xs font-bold text-[#fff3e6]">{name}</span>
      <span className={"text-[10px] font-bold "+(returned?"text-emerald-300":"text-[#bca69a]")}>{returned?"رجع تاني":"لسه مرجعش"}</span>
    </motion.div>;
  let n=0;
  return <section className="mt-6 rounded-3xl border-2 border-white/10 bg-[#1b1217] p-5 shadow-[0_6px_0_rgba(0,0,0,.3)]" data-testid="club-referral-tree" aria-label="شجرة الإحالات بتاعتك">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="inline-flex items-center gap-2 text-lg font-black text-[#fae4d2]"><Network size={20}/>شجرتك</h3>
      {tree.milestones.title&&<span data-testid="club-referral-tree-title" className="inline-flex items-center gap-1 rounded-full bg-[#f2c46d] px-3 py-1 text-xs font-black text-[#2a1408]"><Trophy size={14}/>{tree.milestones.title}</span>}
    </div>
    <p className="mt-2 text-sm text-[#c8b5a6]"><span data-testid="club-referral-tree-size" className="text-3xl font-black text-[#fff7ed]">{ar(tree.size)}</span>{" "}شخص في شجرتك</p>
    <div className="mt-5 overflow-x-auto pb-2">
      <div className="mx-auto flex w-max min-w-full flex-col items-center">
        <motion.div {...pop(0)} className="flex flex-col items-center">
          <span className="grid h-20 w-20 place-items-center overflow-hidden rounded-full bg-[#f6e3cc] shadow-[0_5px_0_#b99b80]"><Shanabo mood="happy" size={70}/></span>
          <span className="mt-1 text-sm font-black text-[#ffe3b0]">{tree.me.name} (انت)</span>
        </motion.div>
        {friends.length===0
          ?<p className="mt-4 max-w-xs text-center text-sm text-[#c8b5a6]">شجرتك لسه بذرة. أول صاحب يدفع أول فاتورة بكودك هيطلع هنا.</p>
          :<>
            <motion.span {...grow(0)} style={{transformOrigin:"top"}} className="h-5 w-1 rounded-full bg-[#e6c5a5]/40"/>
            <div className="flex items-start justify-center gap-4 border-t-4 border-[#e6c5a5]/30 px-2 pt-0">
              {friends.map(f=>{const kids=under(f.id);const fi=++n;return <div key={f.id} className="flex flex-col items-center">
                <motion.span {...grow(fi)} style={{transformOrigin:"top"}} className="h-4 w-1 rounded-full bg-[#e6c5a5]/40"/>
                <Bubble name={f.name} returned={f.returned} i={fi}/>
                {kids.length>0&&<>
                  <motion.span {...grow(fi+1)} style={{transformOrigin:"top"}} className="h-4 w-1 rounded-full bg-[#e6c5a5]/30"/>
                  <div className="flex gap-2" aria-label={"أصحاب "+f.name}>{kids.map(k=><Bubble key={k.id} name={k.name} returned={k.returned} i={++n} small/>)}</div>
                </>}
              </div>;})}
            </div>
          </>}
      </div>
    </div>
    {next&&<div className="mt-5 space-y-2">
      <XpBar value={tree.size-base} max={Math.max(1,next.size-base)} label={"التقدم لشجرة "+ar(next.size)} color="#58cc7a"/>
      <p data-testid="club-referral-tree-next" className="text-sm font-bold text-[#c9f5d6]">
        {next.needed===1?"فاضل صاحب واحد بس! ":`فاضل ${ar(next.needed)} `}وشجرتك توصل {ar(next.size)}، وتاخد {prize(next)}.</p>
    </div>}
    {tree.milestones.steps.length>0&&<ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="جوايز حجم الشجرة">
      {tree.milestones.steps.map((s,i)=>{const isNext=next?.size===s.size;return <motion.li key={s.size} {...pop(i)}
        className={"relative rounded-2xl border-2 p-3 text-center text-xs font-bold "+(s.reached?"border-[#f2c46d] bg-[#f2c46d]/15 text-[#ffe3b0]":isNext?"border-[#58cc7a]/70 text-[#e9fbe9]":"border-white/10 text-[#a99592]")}>
        <Trophy className={"mx-auto mb-1 h-6 w-6 "+(s.reached?"text-[#f2c46d]":isNext?"text-[#58cc7a]":"text-[#6d5a5f]")} aria-hidden="true"/>
        <span className="block text-base font-black">{ar(s.size)}</span>{prize(s)}
        {s.reached&&<span className="sr-only"> (وصلتلها)</span>}
      </motion.li>;})}
    </ol>}
    {(tree.earned.coins>0||tree.earned.gems>0)&&<p className="mt-4 inline-flex flex-wrap items-center gap-3 text-sm text-[#d8bfaa]">كسبت من شجرتك:
      <span className="inline-flex items-center gap-1 font-black text-[#fff7ed]"><Coins size={14}/>{ar(tree.earned.coins)} كوين</span>
      {tree.earned.gems>0&&<span className="inline-flex items-center gap-1 font-black text-[#fff7ed]"><Gem size={14}/>{ar(tree.earned.gems)} جوهرة</span>}</p>}
    {(tree.rules.secondVisitReferrerCoins>0||tree.rules.level2Coins>0)&&<ul className="mt-4 space-y-1 text-sm text-[#c8b5a6]">
      {tree.rules.secondVisitReferrerCoins>0&&<li>صاحبك يرجع زيارة تانية: انت تاخد {ar(tree.rules.secondVisitReferrerCoins)} كوين{tree.rules.secondVisitFriendCoins>0?` وهو ياخد ${ar(tree.rules.secondVisitFriendCoins)}`:""}.</li>}
      {tree.rules.level2Coins>0&&<li>صاحبك يجيب حد ويدفع: انت تاخد {ar(tree.rules.level2Coins)} كوين زيادة.</li>}
    </ul>}
  </section>;
}

/** The signed-in member's referral tree: them on top, friends under them, friends' friends under those.
 * Read only. Shows nothing while the tree is switched off, so the referrals screen stays as it is. */
export default function ReferralTreePanel(){
  const [tree,setTree]=useState<Active|null>(null);
  const [status,setStatus]=useState<Status>("loading");
  const {enabled:fun,demo}=useClubFun();
  useEffect(()=>{
    if(demo){setTree(demo.tree);setStatus("ready");return;}
    const controller=new AbortController();
    fetch("/api/club/referrals/tree",{credentials:"same-origin",cache:"no-store",signal:controller.signal})
      .then(async r=>{
        // Signed out, not linked or not released: the code panel above already says what to do.
        if(r.status===401||r.status===403||r.status===503){setStatus("hidden");return;}
        const body=await r.json().catch(()=>null) as {ok?:boolean;tree?:ClubReferralTree}|null;
        if(!r.ok||body?.ok!==true||!body.tree){setStatus("error");return;}
        if(body.tree.status!=="ACTIVE"){setStatus("hidden");return;}
        setTree(body.tree);setStatus("ready");
      })
      .catch(()=>{if(!controller.signal.aborted)setStatus("error");});
    return ()=>controller.abort();
  },[demo]);
  if(status==="hidden")return null;
  const box="mt-6 rounded-2xl border border-[#d9c0ad]/20 bg-black/10 p-5";
  if(status==="loading")return <div role="status" className={box+" text-sm text-[#dec1aa]"}>جاري تحميل شجرتك…</div>;
  if(status==="error"||!tree)return <div role="alert" className="mt-6 rounded-2xl border border-rose-400/30 bg-rose-950/20 p-5 text-sm text-[#f2c8c3]">تعذر تحميل شجرتك حاليًا. جرّب تاني بعد شوية.</div>;
  if(fun)return <FunTree tree={tree}/>;
  const friends=tree.nodes.filter(n=>n.depth===1);
  const under=(id:string)=>tree.nodes.filter(n=>n.depth===2&&n.parent===id);
  const next=tree.milestones.next;
  const base=next?Math.max(0,...tree.milestones.steps.filter(s=>s.size<=tree.size).map(s=>s.size)):0;
  const pct=next?Math.min(100,Math.round(((tree.size-base)/Math.max(1,next.size-base))*100)):100;
  const r=tree.rules;
  return <section className={box} data-testid="club-referral-tree" aria-label="شجرة الإحالات بتاعتك">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="inline-flex items-center gap-2 text-lg font-black text-[#fae4d2]"><Network size={20}/>شجرتك</h3>
      {tree.milestones.title&&<span data-testid="club-referral-tree-title" className="inline-flex items-center gap-1 rounded-full bg-[#ead1b7] px-3 py-1 text-xs font-black text-[#27131b]"><Trophy size={14}/>{tree.milestones.title}</span>}
    </div>
    <p className="mt-3 text-sm text-[#c8b5a6]">
      <span data-testid="club-referral-tree-size" className="text-3xl font-black text-[#fff7ed]">{ar(tree.size)}</span>{" "}شخص في شجرتك
      {tree.level2>0&&` (${ar(tree.direct)} جم بكودك و${ar(tree.level2)} عن طريق أصحابك)`}
    </p>
    {next&&<div className="mt-4">
      <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className="h-full rounded-full bg-[#ead1b7]" style={{width:pct+"%"}}/>
      </div>
      <p data-testid="club-referral-tree-next" className="mt-2 text-sm text-[#e4c1a6]">فاضل {ar(next.needed)} وشجرتك توصل {ar(next.size)}، وتاخد {prize(next)}.</p>
    </div>}
    {(tree.earned.coins>0||tree.earned.gems>0)&&<p className="mt-3 inline-flex flex-wrap items-center gap-3 text-sm text-[#d8bfaa]">كسبت من شجرتك:
      <span className="inline-flex items-center gap-1 font-black text-[#fff7ed]"><Coins size={14}/>{ar(tree.earned.coins)} كوين</span>
      {tree.earned.gems>0&&<span className="inline-flex items-center gap-1 font-black text-[#fff7ed]"><Gem size={14}/>{ar(tree.earned.gems)} جوهرة</span>}</p>}
    <div className="mt-5 space-y-3">
      <div className="rounded-xl border border-[#ead1b7]/40 bg-[#ead1b7]/10 px-3 py-2 text-sm font-black text-[#fff7ed]">{tree.me.name} (انت)</div>
      {friends.length===0
        ?<p className="text-sm text-[#c8b5a6]">لسه محدش دخل شجرتك. أول ما صاحب يدفع أول فاتورة بكودك هيظهر هنا.</p>
        :<ul className="space-y-3 border-s border-[#e6c5a5]/20 ps-4">{friends.map(f=><li key={f.id} className="space-y-2">
          <Person name={f.name} returned={f.returned}/>
          {under(f.id).length>0&&<ul className="space-y-2 border-s border-[#e6c5a5]/15 ps-4" aria-label={"أصحاب "+f.name}>
            {under(f.id).map(g=><li key={g.id}><Person name={g.name} returned={g.returned} sub={"صاحب "+f.name}/></li>)}</ul>}
        </li>)}</ul>}
    </div>
    {(r.secondVisitReferrerCoins>0||r.level2Coins>0)&&<ul className="mt-5 space-y-1 text-sm text-[#c8b5a6]">
      {r.secondVisitReferrerCoins>0&&<li>لما صاحبك يرجع زيارة تانية: انت تاخد {ar(r.secondVisitReferrerCoins)} كوين{r.secondVisitFriendCoins>0?` وهو ياخد ${ar(r.secondVisitFriendCoins)}`:""}.</li>}
      {r.level2Coins>0&&<li>لما صاحبك يجيب حد ويدفع أول فاتورة: صاحبك ياخد مكافأته كاملة، وانت تاخد {ar(r.level2Coins)} كوين.</li>}
    </ul>}
    {tree.milestones.steps.length>0&&<ol className="mt-5 grid gap-2 sm:grid-cols-2" aria-label="جوايز حجم الشجرة">
      {tree.milestones.steps.map(s=><li key={s.size} className={"rounded-xl border px-3 py-2 text-sm "+(s.reached?"border-emerald-400/40 text-emerald-200":"border-white/10 text-[#d8bfaa]")}>
        {s.reached?"✓ ":""}{ar(s.size)} شخص: {prize(s)}</li>)}
    </ol>}
  </section>;
}
