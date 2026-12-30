import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {it,expect} from 'vitest';
import {LanguageProvider,useLanguage} from '@/context/LanguageContext';
import ClubLocalizedTitle from './ClubLocalizedTitle';
import {localizedClubTierName} from './clubLanguage';
function Probe(){
 const {lang,setLang}=useLanguage();
 return <><ClubLocalizedTitle/><span>{localizedClubTierName(lang,'SILVER','Silver')}</span><button onClick={()=>setLang('en')}>English</button><button onClick={()=>setLang('ar')}>Arabic</button></>;
}
it('updates the private club tab title and fixed tier in both language directions',async()=>{
 localStorage.setItem('cut-salon-lang','ar');
 render(<LanguageProvider><Probe/></LanguageProvider>);
 await waitFor(()=>expect(document.title).toBe('محفظتي | CUT CLUB | CUT Salon'));
 expect(screen.getByText('فضي')).toBeInTheDocument();
 fireEvent.click(screen.getByText('English'));
 await waitFor(()=>expect(document.title).toBe('My wallet | CUT CLUB | CUT Salon'));
 expect(screen.getByText('Silver')).toBeInTheDocument();
 fireEvent.click(screen.getByText('Arabic'));
 await waitFor(()=>expect(document.title).toBe('محفظتي | CUT CLUB | CUT Salon'));
 expect(screen.getByText('فضي')).toBeInTheDocument();
});
