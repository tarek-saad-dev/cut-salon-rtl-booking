import {NextRequest,NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {casherMemberRequest,clubCookieNames,readCutClubMember,UpstreamClubError} from '@/lib/club/serverCasher';
import {referralResponse} from '@/lib/club/referrals';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex'};
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers});
async function request(method:'GET'|'POST'){
  if(process.env.CUT_CLUB_WEBSITE_REFERRALS_ENABLED!=='true') return reply({ok:false,code:'REFERRALS_DISABLED'},503);
  const token=(await cookies()).get(clubCookieNames.session)?.value;
  if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return reply({ok:false,code:'SESSION_REQUIRED'},401);
  const member=await readCutClubMember();
  if(!member)return reply({ok:false,code:'SESSION_REQUIRED'},401);
  if(member.linkStatus!=='ACTIVE')return reply({ok:false,code:'LINK_REQUIRED'},403);
  try{
    const result=referralResponse.safeParse(await casherMemberRequest('/referrals',method==='POST'?{method,sessionToken:token}:{sessionToken:token}));
    return result.success?reply(result.data):reply({ok:false,code:'UPSTREAM_INVALID'},502);
  }catch(error){
    if(error instanceof UpstreamClubError && [401,409,503].includes(error.status)){
      const allowed=['PAID_VISIT_REQUIRED','LINK_REQUIRED','REFERRAL_ACTIVATION_DISABLED'];
      return reply({ok:false,code:allowed.includes(error.code)?error.code:'CUT_CLUB_UNAVAILABLE'},error.status);
    }
    return reply({ok:false,code:'CUT_CLUB_UNAVAILABLE'},503);
  }
}
export async function GET(){return request('GET');}
export async function POST(req:NextRequest){
  const expected=process.env.CUT_CLUB_PUBLIC_ORIGIN||(process.env.NODE_ENV==='production'?'https://cutsaloon.com':req.nextUrl.origin);
  if(req.headers.get('origin')!==expected || !req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return reply({ok:false,code:'ORIGIN_REQUIRED'},403);
  if((await req.text()).length!==0)return reply({ok:false,code:'INVALID_REQUEST'},400);
  return request('POST');
}

const unsupported=()=>reply({ok:false,code:'METHOD_NOT_ALLOWED'},405);
export const PUT=unsupported;
export const PATCH=unsupported;
export const DELETE=unsupported;
