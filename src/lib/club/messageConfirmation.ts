/** Server configuration is an explicit deployment gate. Browser input cannot choose the recipient. */
export function configuredMessageConfirmationPhone(env:Record<string,string|undefined>=process.env):string|null{
  const phone=env.CUT_CLUB_MESSAGE_CONFIRMATION_DESTINATION_PHONE?.trim();
  return env.CUT_CLUB_MESSAGE_CONFIRMATION_ENABLED==='true'&&phone&&/^[1-9]\d{7,14}$/.test(phone)?phone:null;
}
export function messageConfirmationCookieName():string{
  return process.env.NODE_ENV==='production'?'__Host-cutclub_message_pending':'cutclub_message_pending';
}
export function makeMessageConfirmationLink(destination:unknown,message:unknown,expected:string):string|null{
  if(typeof destination!=='string'||destination!==expected||!/^[1-9]\d{7,14}$/.test(destination)||
    typeof message!=='string'||!/^CUT CLUB: أؤكد تسجيل الدخول\. طلب: [A-Za-z0-9_-]{32}$/.test(message))return null;
  const url=new URL("https://wa.me/"+destination);
  url.searchParams.set("text",message);
  return url.href;
}
