'use client';
import {useEffect,useRef,useState} from 'react';
import {referralRewardsResponse,type ReferralRewardsResponse} from '@/lib/club/referralRewardsReadContract';
const fmt=new Intl.NumberFormat('ar-EG',{maximumFractionDigits:2});
export default function ReferralRewardsPanel(){
 const [data,setData]=useState<ReferralRewardsResponse|null>(null);
 const [loading,setLoading]=useState(false),[error,setError]=useState('');
 const pending=useRef<AbortController|null>(null);
 useEffect(()=>()=>pending.current?.abort(),[]);
 async function load(){
  pending.current?.abort();const controller=new AbortController();pending.current=controller;
  setData(null);setError('');setLoading(true);
  try{
   const res=await fetch('/api/club/referrals/rewards',{cache:'no-store',credentials:'same-origin',signal:controller.signal});
   if(!res.ok)throw Error('UNAVAILABLE');
   const parsed=referralRewardsResponse.safeParse(await res.json());
   if(!parsed.success)throw Error('INVALID');
   if(!controller.signal.aborted)setData(parsed.data);
  }catch{if(!controller.signal.aborted)setError('تعذر عرض مكافآت الإحالات حاليًا. حاول مرة أخرى.');}
  finally{if(!controller.signal.aborted)setLoading(false);}
 }
 return <section aria-label="مكافآت الإحالات" className="mt-5 rounded-2xl border border-[#d9c0ad]/20 bg-[#1c121a] p-5 sm:p-6">
  <h2 className="text-lg font-bold text-[#fff7ed]">مكافآت الإحالات</h2>
  <p className="mt-2 text-sm leading-7 text-[#cbb6a7]">رصيد الإحالات الترويجي وقسائم الخصم منفصلان عن نقاط المحفظة. العرض للاستعلام فقط؛ الصرف غير مفعّل.</p>
  <button type="button" onClick={()=>void load()} disabled={loading} className="mt-3 min-h-11 rounded-xl bg-[#ead7c4] px-4 text-sm font-bold text-[#31131e] disabled:opacity-50">{data?'تحديث مكافآت الإحالات':'عرض مكافآت الإحالات'}</button>
  {loading&&<p role="status" className="mt-3">جارٍ التحميل...</p>}
  {error&&<p role="alert" className="mt-3">{error}</p>}
  {data?.status==='LINK_REQUIRED'&&<p role="status" className="mt-3">اربط عضويتك بسجل العميل لعرض المكافآت.</p>}
  {data?.status==='ACTIVE'&&<div className="mt-5 space-y-4">
   <dl className="grid gap-3 sm:grid-cols-2">
    <div className="rounded-xl bg-white/5 p-4"><dt>رصيد الإحالات الترويجي</dt><dd className="mt-2 text-2xl font-bold">{fmt.format(data.rewards.promoCreditMinor/100)} ج.م</dd></div>
    <div className="rounded-xl bg-white/5 p-4"><dt>نقاط المحفظة الحالية</dt><dd className="mt-2 text-2xl font-bold">{data.rewards.coins===null?'غير متاح':fmt.format(data.rewards.coins)+' CC'}</dd></div>
   </dl>
   <h3 className="font-bold">قسائم خصم الإحالات</h3>
   {data.rewards.vouchers.length===0?<p>لا توجد قسائم إحالات متاحة.</p>:<ul className="space-y-2">{data.rewards.vouchers.map(v=><li key={v.voucherId} className="rounded-xl border border-[#d9c0ad]/20 p-3"><span>قسيمة خصم </span><strong>{fmt.format(v.discountBps/100)}%</strong><p className="text-xs text-[#cbb6a7]">الصرف غير مفعّل</p></li>)}</ul>}
  </div>}
 </section>;
}
