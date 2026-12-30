import {NextRequest,NextResponse} from 'next/server';
import {clubCookieNames,casherMemberRequest,UpstreamClubError} from './serverCasher';
import {CLUB_SESSION_MAX_AGE_SECONDS,CLUB_SESSION_REFRESH_MARKER} from './clubSession';
import {messageConfirmationReleaseEnabled,verifiedMessageDestination,makeMessageConfirmationLink,MESSAGE_PENDING_COOKIE,MESSAGE_PENDING_COOKIE_OPTIONS,SESSION_TOKEN_PATTERN} from './messageConfirmation';

const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
const unavailable=()=>reply({ok:false,code:'MESSAGE_CONFIRMATION_UNAVAILABLE'},503);
const invalid=()=>reply({ok:false,code:'INVALID_REQUEST'},400);
const expired=()=>reply({ok:false,code:'MESSAGE_CONFIRMATION_EXPIRED_OR_USED'},410);
const linkStatuses=['ACTIVE','UNLINKED','REVIEW_REQUIRED','SUSPENDED'];
const cookieOptions=()=>({httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'});
function originOk(req:NextRequest){
 const expected=process.env.CUT_CLUB_PUBLIC_ORIGIN||(process.env.NODE_ENV==='production'?'https://cutsaloon.com':req.nextUrl.origin);
 return req.headers.get('origin')===expected&&req.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()==='application/json';
}
function fail(err:unknown){
 if(err instanceof UpstreamClubError&&[400,401,409,410,429].includes(err.status))
  return reply({ok:false,code:err.code},err.status);
 return unavailable();
}
async function strictBody(req:NextRequest,keys:readonly string[]):Promise<Record<string,unknown>|null>{
 try{
  const text=await req.text();
  if(text.length>1024)return null;
  const body=JSON.parse(text);
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==keys.length||keys.some(k=>!Object.prototype.hasOwnProperty.call(body,k)))return null;
  return body;
 }catch{return null;}
}
function pendingCookie(req:NextRequest){const p=req.cookies.get(MESSAGE_PENDING_COOKIE)?.value;return p&&SESSION_TOKEN_PATTERN.test(p)?p:null;}
export function clearMessagePending(answer:NextResponse,req:NextRequest){
 if(req.cookies.has(MESSAGE_PENDING_COOKIE))answer.cookies.set(MESSAGE_PENDING_COOKIE,'',{...MESSAGE_PENDING_COOKIE_OPTIONS,maxAge:0});
 return answer;
}
async function cancelUpstream(request:typeof casherMemberRequest,pending:string){
 const r=await request('/auth/message-confirmation/cancel',{method:'POST',body:{pendingToken:pending}}) as Record<string,unknown>|null;
 if(r?.ok!==true)throw new UpstreamClubError(503,'MESSAGE_CONFIRMATION_UNAVAILABLE');
}
/** Method switch is server-authoritative. OFF never calls a new upstream route.
 * If a future reviewed release is enabled, don't start/verify OTP or report logout
 * until a current alternate pending challenge is cancelled by the signed BFF.
 */
export async function cancelMessageBeforeOtpOrLogout(req:NextRequest){
 if(!messageConfirmationReleaseEnabled())return;
 const pending=pendingCookie(req);if(pending)await cancelUpstream(casherMemberRequest,pending);
}

/** Dependency injection is for isolated tests only. Actual route exports below
 * use the hard-OFF checked-in release gate and signed Casher client exclusively.
 */
export function createMessageConfirmationHandlers(deps:{releaseEnabled:()=>boolean;casherRequest:typeof casherMemberRequest}){
 const {releaseEnabled,casherRequest}=deps;
 async function destination(){
  return verifiedMessageDestination(await casherRequest('/auth/mode'),releaseEnabled());
 }
 return {
  async start(req:NextRequest){
   if(!originOk(req))return reply({ok:false,code:'ORIGIN_REQUIRED'},403);
   if(!releaseEnabled())return unavailable();
   const data=await strictBody(req,['phone','purpose']);
   if(!data||typeof data.phone!=='string'||data.phone.trim().length<8||data.phone.length>32||
      (data.purpose!=='LOGIN'&&data.purpose!=='CUT_CLUB_SIGNUP'))return invalid();
   try{
    const expected=await destination();if(!expected)return unavailable();
    const prior=pendingCookie(req);if(prior)await cancelUpstream(casherRequest,prior);
    const result=await casherRequest('/auth/message-confirmation/start',{method:'POST',body:{phone:data.phone,purpose:data.purpose}}) as Record<string,unknown>|null;
    const expires=typeof result?.expiresAtUtc==='string'?Date.parse(result.expiresAtUtc):NaN;
    const remaining=expires-Date.now(),ttl=Math.floor(remaining/1000);
    const link=makeMessageConfirmationLink(result?.destinationPhone,result?.message,expected);
    if(result?.ok!==true||typeof result.pendingToken!=='string'||!SESSION_TOKEN_PATTERN.test(result.pendingToken)||
       !link||!Number.isFinite(ttl)||ttl<=0||remaining>120000)return unavailable();
    const answer=reply({ok:true,whatsappLink:link,expiresAtUtc:new Date(expires).toISOString()});
    answer.cookies.set(MESSAGE_PENDING_COOKIE,result.pendingToken,{...MESSAGE_PENDING_COOKIE_OPTIONS,maxAge:ttl});
    answer.cookies.set(clubCookieNames.pending,'',{...cookieOptions(),maxAge:0});
    return answer;
   }catch(err){return fail(err);}
  },
  async poll(req:NextRequest){
   if(!originOk(req))return reply({ok:false,code:'ORIGIN_REQUIRED'},403);
   if(!releaseEnabled())return unavailable();
   if(!await strictBody(req,[]))return invalid();
   const pending=pendingCookie(req);if(!pending)return expired();
   try{
    if(!await destination())return unavailable();
    const result=await casherRequest('/auth/message-confirmation/poll',{method:'POST',body:{pendingToken:pending}}) as Record<string,unknown>|null;
    if(result?.ok===true&&result.status==='PENDING'&&Object.keys(result).length===2)return reply({ok:true,status:'PENDING'});
    const ttl=result?.expiresInSec;
    if(result?.ok!==true||result.status!=='VERIFIED'||typeof result.linkStatus!=='string'||!linkStatuses.includes(result.linkStatus)||
       typeof result.sessionToken!=='string'||!SESSION_TOKEN_PATTERN.test(result.sessionToken)||
       typeof ttl!=='number'||!Number.isSafeInteger(ttl)||ttl<=0||ttl>CLUB_SESSION_MAX_AGE_SECONDS)return unavailable();
    const answer=reply({ok:true,status:'VERIFIED',linkStatus:result.linkStatus});
    answer.cookies.set(clubCookieNames.session,result.sessionToken,{...cookieOptions(),maxAge:ttl});
    answer.cookies.set(CLUB_SESSION_REFRESH_MARKER,'1',{...cookieOptions(),maxAge:Math.min(86400,ttl)});
    answer.cookies.set(MESSAGE_PENDING_COOKIE,'',{...MESSAGE_PENDING_COOKIE_OPTIONS,maxAge:0});
    answer.cookies.set(clubCookieNames.pending,'',{...cookieOptions(),maxAge:0});
    return answer;
   }catch(err){
    const answer=fail(err);return answer.status===410?clearMessagePending(answer,req):answer;
   }
  },
  async cancel(req:NextRequest){
   if(!originOk(req))return reply({ok:false,code:'ORIGIN_REQUIRED'},403);
   if(!releaseEnabled())return unavailable();
   if(!await strictBody(req,[]))return invalid();
   const pending=pendingCookie(req);
   try{
    if(pending)await cancelUpstream(casherRequest,pending);
    return clearMessagePending(reply({ok:true}),req);
   }catch(err){return fail(err);}
  }
 };
}
export const actualMessageConfirmationHandlers=createMessageConfirmationHandlers({
 releaseEnabled:messageConfirmationReleaseEnabled,casherRequest:casherMemberRequest
});
