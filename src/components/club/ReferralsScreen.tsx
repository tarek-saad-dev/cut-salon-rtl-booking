'use client';
import {useCallback,useEffect,useState} from 'react';
import type {Referral} from '@/lib/club/referrals';

const messages:Record<string,string>={REFERRALS_DISABLED:'الإحالات غير مفعّلة حاليًا.',REFERRAL_ACTIVATION_DISABLED:'تفعيل الإحالات غير متاح حاليًا.',PAID_VISIT_REQUIRED:'تحتاج إلى زيارة مدفوعة مؤهلة لتفعيل الكود.',LINK_REQUIRED:'يجب ربط عضويتك بسجل العميل أولًا.',SESSION_REQUIRED:'سجّل دخولك واربط عضويتك لعرض الإحالات.'};
export default function ReferralsScreen({linked}:{linked:boolean}){
 const [referral,setReferral]=useState<Referral|null>(null);
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(false);
 const [copied,setCopied]=useState(false);
 const load=useCallback(async(method:'GET'|'POST'='GET')=>{
  setLoading(true);setError('');setReferral(null);
  try{
   const res=await fetch('/api/club/referrals',{method,cache:'no-store',...(method==='POST'?{headers:{'Content-Type':'application/json'}}:{})});
   const data=await res.json();
   if(!res.ok||!data.ok)throw new Error(data.code);
   setReferral(data.referral);
  }catch(e){setReferral(null);setError(messages[e instanceof Error?e.message:'']||'تعذر تحميل الإحالات مؤقتًا. حاول مرة أخرى.');}
  finally{setLoading(false);}
 },[]);
 useEffect(()=>{if(linked)void load();},[linked,load]);
 const button='inline-flex min-h-11 items-center justify-center rounded-xl bg-[#ead7c4] px-5 py-2 text-sm font-bold text-[#31131e] disabled:opacity-50';
 const code=referral?.status==='ACTIVE'?referral.code:null;
 const share=code?`https://wa.me/?text=${encodeURIComponent(`جرّب CUT Salon بكود الإحالة ${code}. صديقي يحصل على خصم 50% في أول زيارة مدفوعة مؤهلة، وصاحب الكود يحصل على قسيمة 20% بعد إتمام الدفع المؤهل. لا يمكن الجمع مع عروض أخرى.`)}`:null;
 return <section className="rounded-2xl border border-[#d9c0ad]/20 bg-[#1c121a] p-5 sm:p-8" aria-labelledby="referrals-title">
  <h1 id="referrals-title" className="text-2xl font-black">دعواتك وإحالاتك</h1>
  {linked&&referral&&<p className="mt-3 text-sm leading-7 text-[#cbb6a7]">صديقك يحصل على خصم 50% في أول زيارة مدفوعة مؤهلة، وتحصل أنت على قسيمة 20% بعد إتمام الدفع المؤهل. لا يمكن الجمع مع عروض أخرى. قسائم الإحالة منفصلة عن CUT Coins.</p>}
  {!linked?<p className="mt-5" role="status">سجّل دخولك واربط عضويتك لعرض الإحالات.</p>:<>
   {loading&&<p className="mt-5" role="status">جارٍ التحميل...</p>}
   {error&&<div className="mt-5" role="alert"><p>{error}</p><button type="button" className={button+' mt-3'} onClick={()=>void load()} disabled={loading}>إعادة المحاولة</button></div>}
   {referral?.status==='LINK_REQUIRED'&&<p className="mt-5">يجب ربط عضويتك بسجل العميل أولًا.</p>}
   {referral?.status==='NOT_ACTIVATED'&&<div className="mt-5"><p>كود الإحالة غير مفعّل.</p>{referral.canActivate&&<button type="button" className={button+' mt-3'} onClick={()=>void load('POST')} disabled={loading}>تفعيل كود الإحالة</button>}</div>}
   {code&&<div className="mt-5"><p dir="ltr" className="break-all text-right text-lg font-bold">{code}</p><div className="mt-4 flex flex-wrap gap-3"><button type="button" className={button} onClick={async()=>{try{await navigator.clipboard.writeText(code);setCopied(true)}catch{setCopied(false)}}}>{copied?'تم النسخ':'نسخ الكود'}</button><a className={button} href={share!} target="_blank" rel="noopener noreferrer">مشاركة واتساب</a></div></div>}
   {referral&&referral.status!=='LINK_REQUIRED'&&<dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">{([['الإحالات الناجحة',referral.summary.successfulReferrals],['قسائم الإحالة المتاحة',referral.summary.availableRewards],['قسائم الإحالة المستخدمة',referral.summary.usedRewards]] as const).map(([label,value])=><div key={label} className="rounded-xl bg-white/5 p-4"><dt className="text-sm">{label}</dt><dd className="mt-2 text-2xl font-bold">{value}</dd></div>)}</dl>}
  </>}
 </section>;
}
