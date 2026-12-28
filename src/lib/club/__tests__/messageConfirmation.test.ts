import { describe, expect, it } from "vitest";
import { configuredMessageConfirmationPhone, makeMessageConfirmationLink } from "../messageConfirmation";
const env={CUT_CLUB_MESSAGE_CONFIRMATION_ENABLED:"true",CUT_CLUB_MESSAGE_CONFIRMATION_DESTINATION_PHONE:"201012345678"};
const message="CUT CLUB: أؤكد تسجيل الدخول. طلب: "+"A".repeat(32);
describe("message confirmation browser contract",()=>{
 it("requires explicit server enable and exact pinned numeric destination",()=>{
   expect(configuredMessageConfirmationPhone({})).toBeNull();
   expect(configuredMessageConfirmationPhone({...env,CUT_CLUB_MESSAGE_CONFIRMATION_DESTINATION_PHONE:"https://bad.invalid"})).toBeNull();
   expect(configuredMessageConfirmationPhone(env)).toBe("201012345678");
 });
 it("constructs only the fixed WhatsApp origin and explicit single request intent",()=>{
   const url=new URL(makeMessageConfirmationLink("201012345678",message,"201012345678")!);
   expect(url.origin).toBe("https://wa.me");
   expect(url.pathname).toBe("/201012345678");
   expect(url.searchParams.get("text")).toBe(message);
   expect(makeMessageConfirmationLink("201199999999",message,"201012345678")).toBeNull();
   expect(makeMessageConfirmationLink("201012345678","unexpected text","201012345678")).toBeNull();
 });
});
