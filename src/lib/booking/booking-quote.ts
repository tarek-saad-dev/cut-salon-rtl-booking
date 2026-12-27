import type {BookingPlan,BookingPlanItem} from "@/lib/booking-api/types";
export function validQuoteMoney(n:unknown):n is number{return typeof n==="number"&&Number.isFinite(n)&&n>=0;}
export function validQuoteDuration(n:unknown):n is number{return typeof n==="number"&&Number.isSafeInteger(n)&&n>0;}
export function confirmedBookingTotal(create:unknown,reviewed:unknown):number|null{return validQuoteMoney(create)?create:validQuoteMoney(reviewed)?reviewed:null;}
export function confirmedBookingDuration(create:unknown,reviewed:unknown):number|null{return validQuoteDuration(create)?create:validQuoteDuration(reviewed)?reviewed:null;}
export function quotedServiceLine(plan:BookingPlan,id:number):BookingPlanItem|null{
 const matches=plan.plan.filter(item=>item.serviceId===id);
 return matches.length===1&&validQuoteMoney(matches[0].price)&&validQuoteDuration(matches[0].durationMinutes)?matches[0]:null;
}
export function bookingQuoteChanged(plan:BookingPlan,price:number,duration:number,services:ReadonlyArray<{id:number;price:number;durationMinutes:number}>,isPackage:boolean):boolean{
 if(!validQuoteMoney(plan.totalPrice)||!validQuoteDuration(plan.totalDurationMinutes)||Math.abs(plan.totalPrice-price)>.005||plan.totalDurationMinutes!==duration)return true;
 if(isPackage)return false;
 return services.some(s=>{const quoted=quotedServiceLine(plan,s.id);return !quoted||Math.abs(quoted.price-s.price)>.005||quoted.durationMinutes!==s.durationMinutes;});
}
