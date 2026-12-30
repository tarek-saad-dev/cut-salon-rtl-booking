import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
beforeEach(()=>vi.resetModules());
afterEach(()=>vi.unstubAllGlobals());
const read=async(mode:Record<string,unknown>,httpOk=true)=>{
 vi.stubGlobal('fetch',vi.fn(async()=>({ok:httpOk,json:async()=>mode})));
 const {readClubAuthMode}=await import('../otpMode');return readClubAuthMode();
};
describe('safe message resume mode parsing',()=>{
 it('only explicit signed-mode projection enables resuming a pending browser cookie',async()=>{
  expect(await read({ok:true,otpRequired:true,messageConfirmationAvailable:true,resumePending:true})).toMatchObject({messageConfirmationAvailable:true,resumePending:true});
 });
 it.each([
   {ok:true,otpRequired:false,messageConfirmationAvailable:true,resumePending:true},
   {ok:true,otpRequired:true,messageConfirmationAvailable:false,resumePending:true},
   {ok:true,messageConfirmationAvailable:true,resumePending:true},
 ])('does not resume when capability or OTP requirement is absent',async mode=>{
  expect(await read(mode)).toMatchObject({messageConfirmationAvailable:false,resumePending:false});
 });
 it('does not resume from an unsuccessful HTTP mode response',async()=>{
  expect(await read({ok:true,otpRequired:true,messageConfirmationAvailable:true,resumePending:true},false)).toMatchObject({messageConfirmationAvailable:false,resumePending:false});
 });
});
