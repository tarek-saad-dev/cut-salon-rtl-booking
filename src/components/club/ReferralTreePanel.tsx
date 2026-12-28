"use client";
import { useClubLanguage, localizedClubLabel } from "./clubLanguage";
import {useEffect,useState} from "react";
import {Check,Clock,Coins,Gem,Network,Trophy,UserRound} from "lucide-react";
import type {ClubReferralTree} from "@/lib/club/clubReferralTree";

type Active=Extract<ClubReferralTree,{status:"ACTIVE"}>;
type Status="loading"|"hidden"|"error"|"ready";
const ar=(n:number)=>n.toLocaleString("ar-EG");

function prize(p:{coins:number;gems:number;titleAr:string|null}, lang:"ar"|"en"="ar"){
  if(lang === "en") return [p.gems?`${p.gems} gems`:"",p.coins?`${p.coins} coins`:"",p.titleAr?localizedClubLabel(lang,p.titleAr):""].filter(Boolean).join(" and ");
  return [p.gems?`${ar(p.gems)} جوهرة`:"",p.coins?`${ar(p.coins)} كوين`:"",p.titleAr?`لقب «${p.titleAr}»`:""].filter(Boolean).join(" و");
}

function Person({name,returned,sub}:{name:string;returned:boolean;sub?:string}){
  const {lang,dir,t,locale} = useClubLanguage();
  return <div className="flex min-h-12 items-center gap-3 rounded-xl border border-[#e6c5a5]/20 bg-black/20 px-3 py-2">
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#ead1b7]/15 text-[#fae4d2]"><UserRound size={16}/></span>
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-bold text-[#fff7ed]">{name}</p>
      {sub&&<p className="text-xs text-[#c8b5a6]">{sub}</p>}
    </div>
    {returned
      ?<span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300"><Check size={14}/>{t("رجع تاني", "Returned")}</span>
      :<span className="inline-flex items-center gap-1 text-xs text-[#d8bfaa]"><Clock size={14}/>{t("لسه مرجعش", "Not returned yet")}</span>}
  </div>;
}

/** The signed-in member's referral tree: them on top, friends under them, friends' friends under those.
 * Read only. Shows nothing while the tree is switched off, so the referrals screen stays as it is. */
export default function ReferralTreePanel(){
  const {lang,dir,t,locale} = useClubLanguage();
  const ar=(n:number)=>n.toLocaleString(locale);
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
  if(status==="loading")return <div role="status" className={box+" text-sm text-[#dec1aa]"}>{t("جاري تحميل شجرتك…", "Loading your tree…")}</div>;
  if(status==="error"||!tree)return <div role="alert" className="mt-6 rounded-2xl border border-rose-400/30 bg-rose-950/20 p-5 text-sm text-[#f2c8c3]">{t("تعذر تحميل شجرتك حاليًا. جرّب تاني بعد شوية.", "Could not load your tree. Try again later.")}</div>;
  const friends=tree.nodes.filter(n=>n.depth===1);
  const under=(id:string)=>tree.nodes.filter(n=>n.depth===2&&n.parent===id);
  const next=tree.milestones.next;
  const base=next?Math.max(0,...tree.milestones.steps.filter(s=>s.size<=tree.size).map(s=>s.size)):0;
  const pct=next?Math.min(100,Math.round(((tree.size-base)/Math.max(1,next.size-base))*100)):100;
  const r=tree.rules;
  return <section className={box} data-testid="club-referral-tree" aria-label={t("شجرة الإحالات بتاعتك", "Your referral tree")}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="inline-flex items-center gap-2 text-lg font-black text-[#fae4d2]"><Network size={20}/>{t("شجرتك", "Your tree")}</h3>
      {tree.milestones.title&&<span data-testid="club-referral-tree-title" className="inline-flex items-center gap-1 rounded-full bg-[#ead1b7] px-3 py-1 text-xs font-black text-[#27131b]"><Trophy size={14}/>{localizedClubLabel(lang,tree.milestones.title)}</span>}
    </div>
    <p className="mt-3 text-sm text-[#c8b5a6]">
      <span data-testid="club-referral-tree-size" className="text-3xl font-black text-[#fff7ed]">{ar(tree.size)}</span>{" "}{t("شخص في شجرتك","people in your tree")}
      {tree.level2>0&&t(` (${ar(tree.direct)} جم بكودك و${ar(tree.level2)} عن طريق أصحابك)`,` (${ar(tree.direct)} used your code and ${ar(tree.level2)} joined through friends)`)}
    </p>
    {next&&<div className="mt-4">
      <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className="h-full rounded-full bg-[#ead1b7]" style={{width:pct+"%"}}/>
      </div>
      <p data-testid="club-referral-tree-next" className="mt-2 text-sm text-[#e4c1a6]">{t(`فاضل ${ar(next.needed)} وشجرتك توصل ${ar(next.size)}، وتاخد ${prize(next,lang)}.`,`${ar(next.needed)} more to reach ${ar(next.size)} and earn ${prize(next,lang)}.`)}</p>
    </div>}
    {(tree.earned.coins>0||tree.earned.gems>0)&&<p className="mt-3 inline-flex flex-wrap items-center gap-3 text-sm text-[#d8bfaa]">{t("كسبت من شجرتك:","Earned from your tree:")}
      <span className="inline-flex items-center gap-1 font-black text-[#fff7ed]"><Coins size={14}/>{ar(tree.earned.coins)} {t("كوين","coins")}</span>
      {tree.earned.gems>0&&<span className="inline-flex items-center gap-1 font-black text-[#fff7ed]"><Gem size={14}/>{ar(tree.earned.gems)} {t("جوهرة","gems")}</span>}</p>}
    <div className="mt-5 space-y-3">
      <div className="rounded-xl border border-[#ead1b7]/40 bg-[#ead1b7]/10 px-3 py-2 text-sm font-black text-[#fff7ed]">{tree.me.name} {t("(انت)","(you)")}</div>
      {friends.length===0
        ?<p className="text-sm text-[#c8b5a6]">{t("لسه محدش دخل شجرتك. أول ما صاحب يدفع أول فاتورة بكودك هيظهر هنا.", "No one has joined your tree yet. Friends appear after they pay their first bill using your code.")}</p>
        :<ul className="space-y-3 border-s border-[#e6c5a5]/20 ps-4">{friends.map(f=><li key={f.id} className="space-y-2">
          <Person name={f.name} returned={f.returned}/>
          {under(f.id).length>0&&<ul className="space-y-2 border-s border-[#e6c5a5]/15 ps-4" aria-label={t("أصحاب ", "Friends of ")+f.name}>
            {under(f.id).map(g=><li key={g.id}><Person name={g.name} returned={g.returned} sub={t("صاحب ", "Friend of ")+f.name}/></li>)}</ul>}
        </li>)}</ul>}
    </div>
    {(r.secondVisitReferrerCoins>0||r.level2Coins>0)&&<ul className="mt-5 space-y-1 text-sm text-[#c8b5a6]">
      {r.secondVisitReferrerCoins>0&&<li>{t("لما صاحبك يرجع زيارة تانية: انت تاخد","When your friend returns for a second visit: you earn")} {ar(r.secondVisitReferrerCoins)} {t("كوين","coins")}{r.secondVisitFriendCoins>0?t(` وهو ياخد ${ar(r.secondVisitFriendCoins)}`,` and they earn ${ar(r.secondVisitFriendCoins)}`):""}.</li>}
      {r.level2Coins>0&&<li>{t(`لما صاحبك يجيب حد ويدفع أول فاتورة: صاحبك ياخد مكافأته كاملة، وانت تاخد ${ar(r.level2Coins)} كوين.`,`When your friend refers someone who pays their first bill, your friend earns their full reward and you earn ${ar(r.level2Coins)} coins.`)}</li>}
    </ul>}
    {tree.milestones.steps.length>0&&<ol className="mt-5 grid gap-2 sm:grid-cols-2" aria-label={t("جوايز حجم الشجرة", "Tree milestone rewards")}>
      {tree.milestones.steps.map(s=><li key={s.size} className={"rounded-xl border px-3 py-2 text-sm "+(s.reached?"border-emerald-400/40 text-emerald-200":"border-white/10 text-[#d8bfaa]")}>
        {s.reached?"✓ ":""}{ar(s.size)} {t("شخص:","people:")} {prize(s,lang)}</li>)}
    </ol>}
  </section>;
}
