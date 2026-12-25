import { NextRequest,NextResponse } from 'next/server';
import { clubCookieNames, casherMemberRequest,UpstreamClubError } from '@/lib/club/serverCasher';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const noCache={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex'};
const response=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:noCache});
const authOrigin=(req:NextRequest)=>{
  const origin=req.headers.get('origin');
  // VPS may proxy Next on localhost: do NOT derive the public trust boundary
  // from Host/X-Forwarded-Host supplied by a remote browser.
  const expected=process.env.CUT_CLUB_PUBLIC_ORIGIN ||
    (process.env.NODE_ENV==='production'?'https://cutsaloon.com':req.nextUrl.origin);
  return origin===expected && req.headers.get('content-type')?.startsWith('application/json')===true;
};
const cookieOptions={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'};
function fail(error:unknown){
  if(error instanceof UpstreamClubError){
    if([400,401,409,410,429].includes(error.status))
      return response({ok:false,code:error.code},error.status);
  }
  return response({ok:false,code:'CUT_CLUB_UNAVAILABLE'},503);
}

/** A fresh WhatsApp code to the signed-in member's own phone, before spending coins or gems. */
export async function POST(req:NextRequest){
  if(!authOrigin(req))return response({ok:false,code:'ORIGIN_REQUIRED'},403);
  const token=req.cookies.get(clubCookieNames.session)?.value;
  if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return response({ok:false,code:'SESSION_REQUIRED'},401);
  try{
    const result=await casherMemberRequest('/auth/reauth',{method:'POST',body:{},sessionToken:token}) as Record<string,unknown>;
    if(result?.ok!==true ||typeof result.pendingToken!=='string' || !/^[A-Za-z0-9_-]{43}$/.test(result.pendingToken))
      return response({ok:false,code:'CUT_CLUB_UNAVAILABLE'},503);
    const answer=response({ok:true,resendAfterSec:typeof result.resendAfterSec==='number'?result.resendAfterSec:60});
    answer.cookies.set(clubCookieNames.pending,result.pendingToken,{...cookieOptions,maxAge:300});
    return answer;
  }catch(err){return fail(err);}
}
