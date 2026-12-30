import {beforeEach,afterEach,describe,expect,it,vi} from 'vitest';
import {NextRequest} from 'next/server';
const upstream=vi.hoisted(()=>vi.fn());
vi.mock('@/lib/club/serverCasher',()=>({
 clubCookieNames:{session:'__Host-cutclub_session',pending:'__Host-cutclub_pending'},
 casherMemberRequest:upstream,
 UpstreamClubError:class extends Error{constructor(public status:number,public code:string){super(code);}},
}));
import {createMessageConfirmationHandlers} from '@/lib/club/messageConfirmationBff';
import {POST as liveStart} from '@/app/api/club/auth/message-confirmation/start/route';
import {POST as livePoll} from '@/app/api/club/auth/message-confirmation/poll/route';
import {POST as liveCancel} from '@/app/api/club/auth/message-confirmation/cancel/route';
import {POST as otpStart} from '@/app/api/club/auth/start/route';
import {POST as otpVerify} from '@/app/api/club/auth/verify/route';
import {POST as logout} from '@/app/api/club/auth/logout/route';

const origin='https://cutsaloon.com',pending='A'.repeat(43),session='B'.repeat(43),dest='201012345678';
const pendingCookie='__Host-cutclub_message_pending='+pending;
const message='CUT CLUB: أؤكد تسجيل الدخول. طلب: '+'C'.repeat(32);
const mode={ok:true,otpRequired:true,messageConfirmationAvailable:true,messageConfirmationDestination:dest};
const startResult=()=>({ok:true,pendingToken:pending,destinationPhone:dest,message,expiresAtUtc:new Date(Date.now()+110000).toISOString()});
const req=(body:unknown={},cookie='',from=origin)=>new NextRequest(origin+'/api/club/auth/message-confirmation',{
 method:'POST',headers:{origin:from,'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)
});
const fixture=()=>createMessageConfirmationHandlers({releaseEnabled:()=>true,casherRequest:upstream});
describe('hard off actual routes; synthetic injected capability only',()=>{
 beforeEach(()=>{upstream.mockReset();vi.stubEnv('NODE_ENV','production');vi.stubEnv('CUT_CLUB_PUBLIC_ORIGIN',origin);vi.stubEnv('CUT_CLUB_MESSAGE_CONFIRMATION_ENABLED','true');vi.stubEnv('CUT_CLUB_MESSAGE_CONFIRMATION_DESTINATION_PHONE',dest);});
 afterEach(()=>vi.unstubAllEnvs());

 it('all real routes stay unavailable before upstream even when env claims readiness',async()=>{
  for(const route of [liveStart,livePoll,liveCancel]){
   const r=await route(req({},pendingCookie));expect(r.status).toBe(503);expect(r.headers.get('set-cookie')).toBeNull();
  }
  expect(upstream).not.toHaveBeenCalled();
 });
 it('rejects foreign origin, browser token injection, and poll without cookie before upstream',async()=>{
  const f=fixture();
  expect((await f.start(req({},'', 'https://wrong.invalid'))).status).toBe(403);
  expect((await f.poll(req({pendingToken:pending,verified:true},pendingCookie))).status).toBe(400);
  expect((await f.poll(req())).status).toBe(410);expect(upstream).not.toHaveBeenCalled();
 });
 it('rejects paused OTP or unverified server capability, even if a cookie exists',async()=>{
  const f=fixture();upstream.mockResolvedValue({...mode,otpRequired:false});
  expect((await f.start(req({phone:'01001234567',purpose:'LOGIN'}))).status).toBe(503);
  expect((await f.poll(req({},pendingCookie))).status).toBe(503);
  expect(upstream.mock.calls.every(([p])=>p==='/auth/mode')).toBe(true);
 });
 it('unique start accepts only a matching server destination, secure HttpOnly cookie and no token in JSON',async()=>{
  const f=fixture();upstream.mockResolvedValueOnce(mode).mockResolvedValueOnce(startResult());
  const r=await f.start(req({phone:'01001234567',purpose:'LOGIN'}));expect(r.status).toBe(200);
  const body=await r.json();expect(body.whatsappLink).toMatch(/^https:\/\/wa\.me\/201012345678\?text=/);
  expect(JSON.stringify(body)).not.toContain(pending);const set=r.headers.get('set-cookie')??'';
  expect(set).toContain(pendingCookie);expect(set).toContain('HttpOnly');expect(set).toContain('Secure');
  expect(r.headers.get('cache-control')).toContain('no-store');
  expect(upstream.mock.calls[1]).toEqual(['/auth/message-confirmation/start',{method:'POST',body:{phone:'01001234567',purpose:'LOGIN'}}]);
 });
 it('rejects a substituted destination, malformed challenge or expired server response',async()=>{
  const f=fixture();
  for(const result of [{...startResult(),destinationPhone:'201199999999'},{...startResult(),message:'generic message'},{...startResult(),expiresAtUtc:new Date(Date.now()-1000).toISOString()}]){
   upstream.mockResolvedValueOnce(mode).mockResolvedValueOnce(result);
   const r=await f.start(req({phone:'01001234567',purpose:'LOGIN'}));expect(r.status).toBe(503);expect(r.headers.get('set-cookie')).toBeNull();
  }
 });
 it('poll uses only browser cookie, PENDING never issues session, exact verified signed response does',async()=>{
  const f=fixture();
  upstream.mockResolvedValueOnce(mode).mockResolvedValueOnce({ok:true,status:'PENDING'});
  let r=await f.poll(req({},pendingCookie));expect(await r.json()).toEqual({ok:true,status:'PENDING'});expect(r.headers.get('set-cookie')).toBeNull();
  expect(upstream.mock.calls[1]).toEqual(['/auth/message-confirmation/poll',{method:'POST',body:{pendingToken:pending}}]);
  upstream.mockResolvedValueOnce(mode).mockResolvedValueOnce({ok:true,status:'PENDING',sessionToken:session});
  r=await f.poll(req({},pendingCookie));expect(r.status).toBe(503);expect(r.headers.get('set-cookie')).toBeNull();
  upstream.mockResolvedValueOnce(mode).mockResolvedValueOnce({ok:true,status:'ACTIVE',sessionToken:session});
  r=await f.poll(req({},pendingCookie));expect(r.status).toBe(503);expect(r.headers.get('set-cookie')).toBeNull();
  upstream.mockResolvedValueOnce(mode).mockResolvedValueOnce({ok:true,status:'VERIFIED',linkStatus:'ACTIVE',sessionToken:session,expiresInSec:3600});
  r=await f.poll(req({},pendingCookie));expect(await r.json()).toEqual({ok:true,status:'VERIFIED',linkStatus:'ACTIVE'});
  const set=r.headers.get('set-cookie')??'';expect(set).toContain('__Host-cutclub_session='+session);
  expect(set).toContain('__Host-cutclub_message_pending=;');expect(set).toContain('Secure');expect(set).toContain('HttpOnly');
 });
 it('switching methods cancels current cookie before creating a new challenge, cancellation failure blocks start',async()=>{
  const f=fixture();upstream.mockResolvedValueOnce(mode).mockResolvedValueOnce({ok:false});
  expect((await f.start(req({phone:'01001234567',purpose:'LOGIN'},pendingCookie))).status).toBe(503);
  expect(upstream.mock.calls.map(([p])=>p)).toEqual(['/auth/mode','/auth/message-confirmation/cancel']);
  upstream.mockClear();upstream.mockResolvedValueOnce({ok:true});
  const r=await f.cancel(req({},pendingCookie));expect(r.status).toBe(200);
  expect(upstream).toHaveBeenCalledWith('/auth/message-confirmation/cancel',{method:'POST',body:{pendingToken:pending}});
  expect(r.headers.get('set-cookie')).toContain('__Host-cutclub_message_pending=;');
  upstream.mockClear();expect((await f.cancel(req({pendingToken:'Z'.repeat(43)},pendingCookie))).status).toBe(400);
  expect(upstream).not.toHaveBeenCalled();
 });
 it('existing OTP send, OTP verify, and logout stay unchanged while release is hard off',async()=>{
  upstream.mockResolvedValueOnce({ok:true,pendingToken:pending,resendAfterSec:60});
  let r=await otpStart(req({phone:'01001234567',purpose:'LOGIN'},pendingCookie));expect(r.status).toBe(200);
  expect(upstream.mock.calls.map(([p])=>p)).toEqual(['/auth/start']);
  upstream.mockClear();upstream.mockResolvedValueOnce({ok:true,sessionToken:session,status:'ACTIVE'});
  r=await otpVerify(req({code:'123456'},'__Host-cutclub_pending='+pending));expect(r.status).toBe(200);
  expect(upstream.mock.calls.map(([p])=>p)).toEqual(['/auth/verify']);
  upstream.mockClear();r=await logout(req({},pendingCookie));expect(r.status).toBe(200);expect(upstream).not.toHaveBeenCalled();
 });
});
