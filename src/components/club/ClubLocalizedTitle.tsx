'use client';
import {useEffect} from 'react';
import {useClubLanguage} from './clubLanguage';
/** This private route uses the selected language stored in the site provider, not a localized URL. */
export default function ClubLocalizedTitle(){
 const {lang}=useClubLanguage();
 useEffect(()=>{
  document.title=lang==='en'?'My wallet | CUT CLUB | CUT Salon':'محفظتي | CUT CLUB | CUT Salon';
 },[lang]);
 return null;
}
