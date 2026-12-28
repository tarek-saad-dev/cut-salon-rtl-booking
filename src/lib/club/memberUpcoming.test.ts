import { describe, expect, it } from "vitest";
import { memberUpcomingResponse, sortMemberBookings, bookingCalendarLabel, memberActionAvailable } from "./memberUpcoming";
const booking = {
  code:"BK-ABCD",status:"confirmed",statusLabel:"Confirmed",statusLabelAr:"مؤكد",
  branch:{branchCode:"GLEEM",branchName:"جليم",address:null,phone:null},
  barber:{empId:7,nameAr:"عمر",nameEn:"Omar",imageUrl:null},
  workDate:"2027-01-01",calendarDate:"2027-01-02",time:"00:30",dayOffset:1,
  startDateTime:"2027-01-01T22:30:00.000Z",endDateTime:"2027-01-01T23:00:00.000Z",
  dateSource:"canonical",services:[{serviceId:1,nameAr:"حلاقة شعر",nameEn:"Hair Cut",price:237,durationMinutes:30,snapshotSource:"booking_detail"}],
  totalDurationMinutes:30,serviceSubtotal:237,currency:"EGP",priceBasis:"BOOKING_SERVICE_SNAPSHOT",
  canCancel:false,canReschedule:false,actionAvailability:{cancel:"CONTACT_RECEPTION",reschedule:"CONTACT_RECEPTION"}
};
const response = (bookings:unknown[]) => ({ok:true,bookings,meta:{count:bookings.length,hasMore:false}});
describe("member upcoming response",()=>{
  it("rejects unsafe or unexpected payloads, flags, identities and count",()=>{
    expect(memberUpcomingResponse.safeParse(response([booking])).success).toBe(true);
    for(const bad of [{...booking,phone:"01000000000"},{...booking,canCancel:"true"},{...booking,canReschedule:"true"},{...booking,calendarDate:"2027-02-30"},{...booking,code:"42"}]){
      expect(memberUpcomingResponse.safeParse(response([bad])).success).toBe(false);
    }
    expect(memberUpcomingResponse.safeParse({...response([booking]),meta:{count:2,hasMore:false}}).success).toBe(false);
    expect(memberUpcomingResponse.safeParse(response([booking,booking])).success).toBe(false);
  });
  it("requires both authoritative flag and AVAILABLE reason, independently each action",()=>{
    for(const canCancel of [false,true])for(const reason of ["CONTACT_RECEPTION","AVAILABLE"] as const){
      const b=memberUpcomingResponse.parse(response([{...booking,canCancel,actionAvailability:{...booking.actionAvailability,cancel:reason}}])).bookings[0];
      expect(memberActionAvailable(b,"cancel")).toBe(canCancel&&reason==="AVAILABLE");
      expect(memberActionAvailable(b,"reschedule")).toBe(false);
    }
  });
  it("sorts on actual Cairo calendar date including after midnight and retains unknown dates last",()=>{
    const items=memberUpcomingResponse.parse(response([booking,{...booking,code:"BK-EFGH",calendarDate:"2027-01-01",time:"23:00",dayOffset:0,startDateTime:"2027-01-01T21:00:00.000Z"},{...booking,code:"BK-JKLM",dateSource:"ambiguous",calendarDate:null,time:null,startDateTime:null}])).bookings;
    expect(sortMemberBookings(items).map(x=>x.code)).toEqual(["BK-EFGH","BK-ABCD","BK-JKLM"]);
    expect(bookingCalendarLabel(items[0],"en")).toContain("2 January");
    expect(bookingCalendarLabel(items[0],"ar")).toContain("2");
    expect(bookingCalendarLabel(items[2],"en")).toContain("Confirm");
  });
});