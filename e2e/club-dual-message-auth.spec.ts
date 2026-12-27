import {expect,test} from "@playwright/test";
for(const viewport of [{width:320,height:568},{width:390,height:844}]){
 test(`dual method message or OTP ${viewport.width}x${viewport.height}`,async({page})=>{
   await page.setViewportSize(viewport);
   let polls=0,cancels=0,starts=0,otpStarts=0;
   const message="CUT CLUB: أؤكد تسجيل الدخول. طلب: "+"A".repeat(32);
   await page.route("**/api/club/auth/message-confirmation/start",route=>{starts++;return route.fulfill({json:{ok:true,whatsappLink:"https://wa.me/201012345678?text="+encodeURIComponent(message),expiresAtUtc:new Date(Date.now()+115000).toISOString()}});});
   await page.route("**/api/club/auth/message-confirmation/poll",route=>{polls++;return route.fulfill({json:{ok:true,status:"PENDING"}});});
   await page.route("**/api/club/auth/message-confirmation/cancel",route=>{cancels++;return route.fulfill({json:{ok:true}});});
   await page.route("**/api/club/auth/start",route=>{otpStarts++;return route.fulfill({json:{ok:true,resendAfterSec:60}});});
   await page.goto("/club");await page.locator("#cutclub-phone").fill("01001234567");
   await expect(page.getByRole("button",{name:"إرسال كود OTP"})).toBeInViewport({ratio:1});
   await expect(page.getByRole("button",{name:"رسالة واتساب"})).toBeInViewport({ratio:1});
   await page.getByRole("button",{name:"رسالة واتساب"}).click();
   await expect(page.getByRole("heading",{name:"تأكيد برسالة واتساب"})).toBeVisible();
   const link=page.getByRole("link",{name:"فتح واتساب وإرسال الرسالة"});
   await expect(link).toHaveAttribute("href",/^https:\/\/wa\.me\/201012345678\?text=/);
   // Never open the external link or send a real message.
   await expect.poll(()=>polls).toBeGreaterThan(0);
   expect(starts).toBe(1);expect(otpStarts).toBe(0);
   await expect(page.getByRole("status").filter({hasText:"في انتظار الرسالة"})).toContainText("في انتظار الرسالة");
   await page.getByRole("button",{name:"استخدم OTP أو عدّل الرقم"}).click();
   await expect(page.locator("#cutclub-phone")).toBeVisible();
   expect(cancels).toBe(1);
   await page.getByRole("button",{name:"إرسال كود OTP"}).click();
   await expect(page.locator("#cutclub-otp")).toBeVisible();
   expect(otpStarts).toBe(1);
 });
}
