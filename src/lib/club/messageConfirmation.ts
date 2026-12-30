/** This checked-in release gate is intentionally hard OFF. No environment
 * value, query parameter, upstream response, or browser event can enable it.
 * A future reviewed release must change this source only after paired receiver
 * identity/migration and end-to-end production readiness are demonstrated.
 */
export function messageConfirmationReleaseEnabled():boolean {return false;}
export const MESSAGE_PENDING_COOKIE='__Host-cutclub_message_pending';
export const MESSAGE_PENDING_COOKIE_OPTIONS={httpOnly:true,secure:true,sameSite:'lax' as const,path:'/'};
export const SESSION_TOKEN_PATTERN=/^[A-Za-z0-9_-]{43}$/;
const destinationPattern=/^[1-9]\d{7,14}$/;
const challengePattern=/^CUT CLUB: أؤكد تسجيل الدخول\. طلب: [A-Za-z0-9_-]{32}$/;

/** Read only the signed Casher mode response. Never use a phone from env or the browser. */
export function verifiedMessageDestination(raw:unknown,releaseEnabled:boolean):string|null{
 if(!releaseEnabled||!raw||typeof raw!=='object')return null;
 const r=raw as Record<string,unknown>;
 return r.ok===true&&r.otpRequired===true&&r.messageConfirmationAvailable===true&&
  typeof r.messageConfirmationDestination==='string'&&destinationPattern.test(r.messageConfirmationDestination)
   ?r.messageConfirmationDestination:null;
}
export function makeMessageConfirmationLink(destination:unknown,message:unknown,expected:string):string|null{
 if(typeof destination!=='string'||destination!==expected||!destinationPattern.test(destination)||
   typeof message!=='string'||!challengePattern.test(message))return null;
 const url=new URL('https://wa.me/'+destination);url.searchParams.set('text',message);return url.href;
}
/** Resume is only a yes/no indication from a valid opaque site cookie; it is
 * not proof of verification and never exports the token or fabricates a TTL.
 */
export function canResumeMessageConfirmation(raw:unknown,releaseEnabled:boolean,pendingToken:unknown):boolean{
 return verifiedMessageDestination(raw,releaseEnabled)!==null&&typeof pendingToken==='string'&&SESSION_TOKEN_PATTERN.test(pendingToken);
}
/** Defense in depth for presentation: only the one vetted URL shape, with no redirect/extra fields. */
export function isMessageConfirmationLink(value:unknown):value is string{
 if(typeof value!=='string')return false;
 try{
  const url=new URL(value);const message=url.searchParams.get('text');
  return url.origin==='https://wa.me'&&!url.username&&!url.password&&!url.hash&&
    /^\/[1-9]\d{7,14}$/.test(url.pathname)&&Array.from(url.searchParams.keys()).length===1&&
    typeof message==='string'&&challengePattern.test(message);
 }catch{return false;}
}
