import {describe,it,expect,vi,afterEach} from 'vitest';
const upstream=vi.hoisted(()=>vi.fn());
vi.mock('@/lib/club/serverCasher',()=>({casherMemberRequest:upstream}));
import {GET} from '@/app/api/club/auth/mode/route';
afterEach(()=>{vi.unstubAllEnvs();upstream.mockReset();});
describe('explicit hard-off message capability',()=>{
 it('does not advertise the alternate method or destination even when environment and upstream claim readiness',async()=>{
   vi.stubEnv('CUT_CLUB_MESSAGE_CONFIRMATION_ENABLED','true');
   vi.stubEnv('CUT_CLUB_MESSAGE_CONFIRMATION_DESTINATION_PHONE','201012345678');
   upstream.mockResolvedValue({ok:true,otpRequired:true,messageConfirmationAvailable:true,messageConfirmationDestination:'201012345678'});
   expect(await (await GET()).json()).toEqual({ok:true,otpRequired:true,messageConfirmationAvailable:false});
 });
 it('preserves OTP paused mode, with the alternate method explicitly unavailable',async()=>{
   upstream.mockResolvedValue({ok:true,otpRequired:false,messageConfirmationAvailable:true});
   expect(await (await GET()).json()).toEqual({ok:true,otpRequired:false,messageConfirmationAvailable:false});
 });
});
