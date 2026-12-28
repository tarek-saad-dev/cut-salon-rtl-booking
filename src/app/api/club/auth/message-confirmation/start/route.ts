import {NextRequest,NextResponse} from 'next/server';
import {clubCookieNames,casherMemberRequest,UpstreamClubError} from '@/lib/club/serverCasher';
import {configuredMessageConfirmationPhone,messageConfirmationCookieName,makeMessageConfirmationLink} from '@/lib/club/messageConfirmation';
import {CLUB_SESSION_MAX_AGE_SECONDS,CLUB_SESSION_REFRESH_MARKER} from '@/lib/club/clubSession';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'};
const reply=(value:unknown,status=200)=>NextResponse.json(value,{status,headers});
const cookieOptions=()=>({httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'});
const tokenPattern=/^[A-Za-z0-9_-]{43}$/;
function originOk(req:NextRequest){
  const expected=process.env.CUT_CLUB_PUBLIC_ORIGIN||(process.env.NODE_ENV==='production'?'https://cutsaloon.com':req.nextUrl.origin);
  return req.headers.get('origin')===expected&&req.headers.get('content-type')?.startsWith('application/json')===true;
}
function fail(error:unknown){
  if(error instanceof UpstreamClubError&&[400,401,409,410,429].includes(error.status))
    return reply({ok:false,code:error.code},error.status);
  return reply({ok:false,code:'MESSAGE_CONFIRMATION_UNAVAILABLE'},503);
}
export async function POST(req:NextRequest){
  if(!originOk(req))return reply({ok:false,code:'ORIGIN_REQUIRED'},403);
  const expected=configuredMessageConfirmationPhone();
  if(!expected)return reply({ok:false,code:'MESSAGE_CONFIRMATION_UNAVAILABLE'},503);
  try{
    const data=await req.json();
    if(!data||typeof data.phone!=='string'||data.phone.length>32||!['LOGIN','CUT_CLUB_SIGNUP'].includes(data.purpose))
      return reply({ok:false,code:'INVALID_REQUEST'},400);
    const prior=req.cookies.get(messageConfirmationCookieName())?.value;
    if(prior&&tokenPattern.test(prior))await casherMemberRequest('/auth/message-confirmation/cancel',{method:'POST',body:{pendingToken:prior}});
    const result=await casherMemberRequest('/auth/message-confirmation/start',{method:'POST',body:{phone:data.phone,purpose:data.purpose}}) as Record<string,unknown>;
    const expiry=Date.parse(String(result?.expiresAtUtc??'')),ttl=Math.floor((expiry-Date.now())/1000);
    const link=makeMessageConfirmationLink(result?.destinationPhone,result?.message,expected);
    if(result?.ok!==true||typeof result.pendingToken!=='string'||!tokenPattern.test(result.pendingToken)||!link||!Number.isFinite(ttl)||ttl<=0||ttl>120)
      return reply({ok:false,code:'MESSAGE_CONFIRMATION_UNAVAILABLE'},503);
    const answer=reply({ok:true,whatsappLink:link,expiresAtUtc:new Date(expiry).toISOString()});
    answer.cookies.set(messageConfirmationCookieName(),result.pendingToken,{...cookieOptions(),maxAge:ttl});
    answer.cookies.set(clubCookieNames.pending,'',{...cookieOptions(),maxAge:0});
    return answer;
  }catch(error){return fail(error);}
}
