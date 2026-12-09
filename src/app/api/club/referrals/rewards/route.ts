import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {casherMemberRequest,clubCookieNames,UpstreamClubError} from '@/lib/club/serverCasher';
import {referralRewardsResponse} from '@/lib/club/referralRewardsReadContract';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
export async function GET(){
 if(process.env.CUT_CLUB_WEBSITE_DYNAMIC_REWARDS_READ_ENABLED!=='true')return reply({ok:false,code:'REWARDS_DISABLED'},503);
 const token=(await cookies()).get(clubCookieNames.session)?.value;
 if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return reply({ok:false,code:'SESSION_REQUIRED'},401);
 try{
  // Cashier validates session and link in the same transaction as reward reads.
  // Do not send client identifiers or perform a redundant wallet request.
  const result=referralRewardsResponse.safeParse(await casherMemberRequest('/referrals/rewards',{sessionToken:token}));
  return result.success?reply(result.data):reply({ok:false,code:'UPSTREAM_INVALID'},502);
 }catch(e){
  if(e instanceof UpstreamClubError&&e.status===401)return reply({ok:false,code:'SESSION_REQUIRED'},401);
  return reply({ok:false,code:'REWARDS_UNAVAILABLE'},503);
 }
}
const denied=()=>reply({ok:false,code:'REWARD_PURCHASE_NOT_RELEASED'},403);
export const POST=denied;
export const PUT=denied;
export const PATCH=denied;
export const DELETE=denied;
export const OPTIONS=denied;
