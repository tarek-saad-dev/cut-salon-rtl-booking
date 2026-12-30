import {defineConfig} from "@playwright/test";
export default defineConfig({
 testDir:"./e2e",testMatch:"**/club-dual-message-auth.spec.ts",workers:1,retries:0,timeout:45000,reporter:"list",
 use:{baseURL:"http://127.0.0.1:3117",browserName:"chromium",headless:true,serviceWorkers:"block"},
 webServer:{command:"npm run start -- --hostname 127.0.0.1 -p 3117",url:"http://127.0.0.1:3117",timeout:120000,reuseExistingServer:false,
 env:{NODE_ENV:"production",CUT_CLUB_WEBSITE_AUTH_ENABLED:"true",CUT_CLUB_STORY_ENABLED:"true",CUT_CLUB_PUBLIC_ORIGIN:"http://127.0.0.1:3117",CUT_CLUB_MESSAGE_CONFIRMATION_ENABLED:"true",CUT_CLUB_MESSAGE_CONFIRMATION_DESTINATION_PHONE:"201012345678",NEXT_PUBLIC_BOOKING_API_BASE_URL:"https://seo-fixture.invalid"}}
});
