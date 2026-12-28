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
  if(!configuredMessageConfirmationPhone())return reply({ok:false,code:'MESSAGE_CONFIRMATION_UNAVAILABLE'},503);
  const pending=req.cookies.get(messageConfirmationCookieName())?.value;
  if(!pending||!tokenPattern.test(pending))return reply({ok:false,code:'MESSAGE_CONFIRMATION_EXPIRED_OR_USED'},410);
  try{
    const result=await casherMemberRequest('/auth/message-confirmation/poll',{method:'POST',body:{pendingToken:pending}}) as Record<string,unknown>;
    if(result?.ok===true&&result.status==='PENDING'&&!('sessionToken' in result))return reply({ok:true,status:'PENDING'});
    if(result?.ok!==true||typeof result.sessionToken!=='string'||!tokenPattern.test(result.sessionToken)||
      !['ACTIVE','UNLINKED','REVIEW_REQUIRED','SUSPENDED'].includes(String(result.status)))
      return reply({ok:false,code:'MESSAGE_CONFIRMATION_UNAVAILABLE'},503);
    const answer=reply({ok:true,status:result.status});
    answer.cookies.set(clubCookieNames.session,result.sessionToken,{...cookieOptions(),maxAge:CLUB_SESSION_MAX_AGE_SECONDS});
    answer.cookies.set(CLUB_SESSION_REFRESH_MARKER,'1',{...cookieOptions(),maxAge:86400});
    answer.cookies.set(messageConfirmationCookieName(),'',{...cookieOptions(),maxAge:0});
    answer.cookies.set(clubCookieNames.pending,'',{...cookieOptions(),maxAge:0});
    return answer;
  }catch(error){const answer=fail(error);if(answer.status===410)answer.cookies.set(messageConfirmationCookieName(),'',{...cookieOptions(),maxAge:0});return answer;}
}
