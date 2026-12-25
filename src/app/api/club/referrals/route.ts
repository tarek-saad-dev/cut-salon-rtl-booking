import {NextRequest,NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {
  casherMemberRequest,clubCookieNames,clubReferralResponse,UpstreamClubError,
} from '@/lib/club/serverCasher';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex'};
const reply=(data:unknown,status=200)=>NextResponse.json(data,{status,headers});
/** Read only: the signed-in member's own referral code. Identity comes from the cookie session alone. */
export async function GET(){
  const token=(await cookies()).get(clubCookieNames.session)?.value;
  if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return reply({ok:false,code:'SESSION_REQUIRED'},401);
  try{
    const result=clubReferralResponse.safeParse(
      await casherMemberRequest('/referrals',{sessionToken:token})
    );
    if(!result.success)return reply({ok:false,code:'UPSTREAM_INVALID'},502);
    return reply(result.data);
  }catch(e){
    if(e instanceof UpstreamClubError&&[400,401,403].includes(e.status))
      return reply({ok:false,code:e.code},e.status);
    if(e instanceof UpstreamClubError&&e.code==='REFERRALS_NOT_RELEASED')
      return reply({ok:false,code:e.code},503);
    return reply({ok:false,code:'CUT_CLUB_UNAVAILABLE'},503);
  }
}

const sameOrigin=(req:NextRequest)=>{
  // Never derive the trust boundary from Host headers a remote browser controls.
  const expected=process.env.CUT_CLUB_PUBLIC_ORIGIN||
    (process.env.NODE_ENV==='production'?'https://cutsaloon.com':req.nextUrl.origin);
  return req.headers.get('origin')===expected;
};
/**
 * Create the signed-in member's own referral code from their past paid visit. Casher decides:
 * it refuses unless historical activation is switched on there and the member has a paid visit.
 * No body, no clientId: identity comes from the cookie session alone.
 */
export async function POST(req:NextRequest){
  if(!sameOrigin(req))return reply({ok:false,code:'ORIGIN_REQUIRED'},403);
  const token=(await cookies()).get(clubCookieNames.session)?.value;
  if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return reply({ok:false,code:'SESSION_REQUIRED'},401);
  try{
    const result=clubReferralResponse.safeParse(
      await casherMemberRequest('/referrals',{method:'POST',sessionToken:token})
    );
    if(!result.success)return reply({ok:false,code:'UPSTREAM_INVALID'},502);
    return reply(result.data);
  }catch(e){
    if(e instanceof UpstreamClubError&&[400,401,403,409].includes(e.status))
      return reply({ok:false,code:e.code},e.status);
    if(e instanceof UpstreamClubError&&(e.code==='REFERRALS_NOT_RELEASED'||e.code==='REFERRAL_ACTIVATION_DISABLED'))
      return reply({ok:false,code:e.code},503);
    return reply({ok:false,code:'CUT_CLUB_UNAVAILABLE'},503);
  }
}
