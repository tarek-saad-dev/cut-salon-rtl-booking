"use client";
import {useEffect,useState} from "react";
type ClubAuthMode={otpRequired:boolean;messageConfirmationAvailable:boolean};
const initial:ClubAuthMode={otpRequired:true,messageConfirmationAvailable:false};
let cached:Promise<ClubAuthMode>|null=null;
export function readClubAuthMode():Promise<ClubAuthMode>{
 cached??=(async()=>{
  try{
   const r=await fetch("/api/club/auth/mode",{credentials:"same-origin",cache:"no-store"});
   const d=(await r.json()) as {ok?:unknown;otpRequired?:unknown;messageConfirmationAvailable?:unknown}|null;
   // Preserve paused-code behavior, but default alternate to OFF unless both
   // mode statements are explicit and came from a successful BFF response.
   return {otpRequired:d?.otpRequired!==false,
     messageConfirmationAvailable:r.ok===true&&d?.ok===true&&d.otpRequired===true&&d.messageConfirmationAvailable===true};
  }catch{return initial;}
 })();
 return cached;
}
export async function readClubOtpRequired():Promise<boolean>{return (await readClubAuthMode()).otpRequired;}
export function useClubAuthMode():ClubAuthMode{
 const [mode,setMode]=useState<ClubAuthMode>(initial);
 useEffect(()=>{let live=true;void readClubAuthMode().then(v=>{if(live)setMode(v);});return()=>{live=false;};},[]);
 return mode;
}
export function useClubOtpRequired():boolean{return useClubAuthMode().otpRequired;}
