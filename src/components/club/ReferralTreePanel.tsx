"use client";
import {useEffect,useState} from "react";
import {Check,Clock,Coins,Gem,Network,Trophy,UserRound} from "lucide-react";
import type {ClubReferralTree} from "@/lib/club/clubReferralTree";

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

/** The signed-in member's referral tree: them on top, friends under them, friends' friends under those.
 * Read only. Shows nothing while the tree is switched off, so the referrals screen stays as it is. */
export default function ReferralTreePanel(){
  const [tree,setTree]=useState<Active|null>(null);
  const [status,setStatus]=useState<Status>("loading");
  useEffect(()=>{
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
  },[]);
  if(status==="hidden")return null;
  const box="mt-6 rounded-2xl border border-[#d9c0ad]/20 bg-black/10 p-5";
  if(status==="loading")return <div role="status" className={box+" text-sm text-[#dec1aa]"}>جاري تحميل شجرتك…</div>;
  if(status==="error"||!tree)return <div role="alert" className="mt-6 rounded-2xl border border-rose-400/30 bg-rose-950/20 p-5 text-sm text-[#f2c8c3]">تعذر تحميل شجرتك حاليًا. جرّب تاني بعد شوية.</div>;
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
