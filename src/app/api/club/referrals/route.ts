import {NextResponse} from 'next/server';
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
