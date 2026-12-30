'use client';
import {useEffect} from 'react';
import {useClubLanguage} from './clubLanguage';
/** This private route uses the selected language stored in the site provider, not a localized URL. */
export default function ClubLocalizedTitle(){
 const {lang}=useClubLanguage();
 useEffect(()=>{
  const title=lang==='en'?'My wallet | CUT CLUB | CUT Salon':'محفظتي | CUT CLUB | CUT Salon';
  // Next's streamed metadata can arrive after the client language has hydrated.
  // Keep only this private route's title in sync; never overwrite a new page.
  const sync=()=>{
   if(window.location.pathname.replace(/\/$/,'')==='/club'&&document.title!==title)document.title=title;
  };
  sync();
  const observer=new MutationObserver(sync);
  observer.observe(document.documentElement,{childList:true,subtree:true,characterData:true});
  return ()=>observer.disconnect();
 },[lang]);
 return null;
}
