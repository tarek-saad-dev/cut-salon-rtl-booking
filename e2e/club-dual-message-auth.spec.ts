import {expect,test} from '@playwright/test';
const msg='CUT CLUB: أؤكد تسجيل الدخول. طلب: '+'A'.repeat(32);
const validLink='https://wa.me/201012345678?text='+encodeURIComponent(msg);
for(const viewport of [{width:320,height:568},{width:390,height:844}]){
 test('synthetic dual choices, pending, cancel then OTP '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);
  let starts=0,polls=0,cancels=0,otpStarts=0;
  await page.route('**/api/club/auth/mode',r=>r.fulfill({json:{ok:true,otpRequired:true,messageConfirmationAvailable:true}}));
  await page.route('**/api/club/auth/message-confirmation/start',r=>{starts++;return r.fulfill({json:{ok:true,whatsappLink:validLink,expiresAtUtc:new Date(Date.now()+110000).toISOString()}})});
  await page.route('**/api/club/auth/message-confirmation/poll',r=>{polls++;return r.fulfill({json:{ok:true,status:'PENDING'}})});
  await page.route('**/api/club/auth/message-confirmation/cancel',r=>{cancels++;return r.fulfill({json:{ok:true}})});
  await page.route('**/api/club/auth/start',r=>{otpStarts++;return r.fulfill({json:{ok:true,resendAfterSec:60}})});
  await page.goto('/club');await page.locator('#cutclub-phone').fill('01001234567');
  await expect(page.getByRole('button',{name:'إرسال كود OTP'})).toBeInViewport({ratio:1});
  await expect(page.getByRole('button',{name:'رسالة واتساب'})).toBeInViewport({ratio:1});
  await page.getByRole('button',{name:'رسالة واتساب'}).click();
  await expect(page.getByRole('heading',{name:'تأكيد برسالة واتساب'})).toBeVisible();
  await expect(page.getByRole('link',{name:'فتح واتساب وإرسال الرسالة'})).toHaveAttribute('href',validLink);
  // Do not open WhatsApp or send any real message.
  await expect.poll(()=>polls).toBeGreaterThan(0);expect(starts).toBe(1);expect(otpStarts).toBe(0);
  await expect(page.getByRole('status').filter({hasText:'في انتظار الرسالة'})).toBeVisible();
  await page.getByRole('button',{name:'استخدم OTP أو عدّل الرقم'}).click();
  await expect(page.locator('#cutclub-phone')).toBeVisible();expect(cancels).toBe(1);
  await page.getByRole('button',{name:'إرسال كود OTP'}).click();await expect(page.locator('#cutclub-otp')).toBeVisible();expect(otpStarts).toBe(1);
 });
}
test('actual production build hard-off cannot enable by env and direct endpoints unavailable',async({page,request,baseURL})=>{
 await page.goto('/club');
 await expect(page.getByRole('button',{name:'استمرار عبر واتساب'})).toBeVisible();
 await expect(page.getByRole('button',{name:'رسالة واتساب'})).toHaveCount(0);
 const mode=await request.get('/api/club/auth/mode');
 expect(await mode.json()).toEqual({ok:true,otpRequired:true,messageConfirmationAvailable:false});
 for(const p of ['start','poll','cancel']){
  const r=await request.post('/api/club/auth/message-confirmation/'+p,{headers:{origin:baseURL!},data:{}});expect(r.status()).toBe(503);
 }
});
test('paused OTP mode hides alternate even with false upstream fixture and preserves direct sign-in label',async({page})=>{
 await page.route('**/api/club/auth/mode',r=>r.fulfill({json:{ok:true,otpRequired:false,messageConfirmationAvailable:true,resumePending:true}}));
 await page.goto('/club');
 await expect(page.getByRole('button',{name:'دخول',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'رسالة واتساب'})).toHaveCount(0);
});
test('English pending copy, expiry and explicit cancellation; no session inferred',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('cut-salon-lang','en'));
 await page.route('**/api/club/auth/mode',r=>r.fulfill({json:{ok:true,otpRequired:true,messageConfirmationAvailable:true}}));
 await page.route('**/api/club/auth/message-confirmation/start',r=>r.fulfill({json:{ok:true,whatsappLink:validLink,expiresAtUtc:new Date(Date.now()+3000).toISOString()}}));
 await page.route('**/api/club/auth/message-confirmation/poll',r=>r.fulfill({status:410,json:{ok:false,code:'MESSAGE_CONFIRMATION_EXPIRED_OR_USED'}}));
 await page.route('**/api/club/auth/message-confirmation/cancel',r=>r.fulfill({json:{ok:true}}));
 await page.goto('/club');await page.locator('#cutclub-phone').fill('01001234567');
 await page.getByRole('button',{name:'WhatsApp message'}).click();
 await expect(page.getByRole('heading',{name:'Confirm by WhatsApp message'})).toBeVisible();
 await expect(page.getByTestId('cut-club-auth-error')).toContainText('expired');
 await expect(page.getByRole('link',{name:'Open WhatsApp and send the message'})).toHaveCount(0);
 await page.getByRole('button',{name:'Use OTP or edit number'}).click();
 await expect(page.getByRole('button',{name:'Send OTP code'})).toBeVisible();
});

test('reload in synthetic pending state resumes signed polling without link, OTP, secret or new send',async({page})=>{
 let starts=0,polls=0,cancels=0,otpStarts=0,resume=false;
 await page.setViewportSize({width:390,height:844});
 await page.route('**/api/club/auth/mode',r=>r.fulfill({json:{ok:true,otpRequired:true,messageConfirmationAvailable:true,...(resume?{resumePending:true}:{})}}));
 await page.route('**/api/club/auth/message-confirmation/start',r=>{starts++;resume=true;return r.fulfill({json:{ok:true,whatsappLink:validLink,expiresAtUtc:new Date(Date.now()+110000).toISOString()}})});
 await page.route('**/api/club/auth/message-confirmation/poll',r=>{polls++;return r.fulfill({json:{ok:true,status:"PENDING"}})});
 await page.route('**/api/club/auth/message-confirmation/cancel',r=>{cancels++;resume=false;return r.fulfill({json:{ok:true}})});
 await page.route('**/api/club/auth/start',r=>{otpStarts++;return r.fulfill({json:{ok:true,resendAfterSec:60}})});
 await page.goto('/club');await page.locator('#cutclub-phone').fill('01001234567');
 await page.getByRole('button',{name:'رسالة واتساب'}).click();
 await expect(page.getByRole('heading',{name:'تأكيد برسالة واتساب'})).toBeVisible();
 // Mobile browser discarded and loaded the page anew. Mock signed mode supplies only a resume boolean.
 const pollsBeforeReload=polls;
 await page.reload();
 await expect(page.getByRole('heading',{name:'متابعة تأكيد الرسالة'})).toBeVisible();
 await expect(page.getByRole('link',{name:'فتح واتساب وإرسال الرسالة'})).toHaveCount(0);
 await expect(page.getByRole('status').filter({hasText:'جاري التحقق من التأكيد'})).toBeVisible();
 await expect.poll(()=>polls).toBeGreaterThan(pollsBeforeReload);
 expect(starts).toBe(1);expect(otpStarts).toBe(0);
 await page.getByRole('button',{name:'استخدم OTP أو عدّل الرقم'}).click();
 await expect(page.locator('#cutclub-phone')).toBeVisible();expect(cancels).toBe(1);expect(starts).toBe(1);
});
