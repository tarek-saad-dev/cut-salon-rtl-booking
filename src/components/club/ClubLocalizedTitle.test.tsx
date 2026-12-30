import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {it,expect} from 'vitest';
import {LanguageProvider,useLanguage} from '@/context/LanguageContext';
import ClubLocalizedTitle from './ClubLocalizedTitle';
import {localizedClubTierName,localizedRewardName} from './clubLanguage';
function Probe(){
 const {lang,setLang}=useLanguage();
 return <><ClubLocalizedTitle/><span>{localizedClubTierName(lang,'SILVER','Silver')}</span><button onClick={()=>setLang('en')}>English</button><button onClick={()=>setLang('ar')}>Arabic</button></>;
}
it('updates the private club tab title and fixed tier in both language directions',async()=>{
 window.history.replaceState(null,'','/club');
 localStorage.setItem('cut-salon-lang','ar');
 const {unmount}=render(<LanguageProvider><Probe/></LanguageProvider>);
 await waitFor(()=>expect(document.title).toBe('محفظتي | CUT CLUB | CUT Salon'));
 expect(screen.getByText('فضي')).toBeInTheDocument();
 fireEvent.click(screen.getByText('English'));
 await waitFor(()=>expect(document.title).toBe('My wallet | CUT CLUB | CUT Salon'));
 expect(screen.getByText('Silver')).toBeInTheDocument();
 // Simulate late server metadata after hydration.
 document.title='محفظتي | CUT CLUB | CUT Salon';
 await waitFor(()=>expect(document.title).toBe('My wallet | CUT CLUB | CUT Salon'));
 fireEvent.click(screen.getByText('Arabic'));
 await waitFor(()=>expect(document.title).toBe('محفظتي | CUT CLUB | CUT Salon'));
 expect(screen.getByText('فضي')).toBeInTheDocument();
 window.history.replaceState(null,'','/en');
 document.title='CUT Salon home';
 await Promise.resolve();
 expect(document.title).toBe('CUT Salon home');
 unmount();
 window.history.replaceState(null,'','/');
});

it('preserves explicit catalog names in synthetic receipts without a network or purchase',async()=>{
 const {buyReward,openBox}=await import('./fun/useClubData');
 const item={id:1,nameAr:'عرض مخصص',nameEn:'Custom offer',description:'',priceCoins:1,serviceId:null,stockState:'available' as const,expiresAfterDays:null,canAfford:true,serviceMappingReady:true,purchaseAvailable:true};
 const reward=await buyReward(item,'synthetic-key',{ok:true,balance:10,purchaseEnabled:true,items:[item]},true);
 expect(reward.ok&&localizedRewardName('en',reward.value)).toBe('Custom offer');
 expect(reward.ok&&localizedRewardName('ar',reward.value)).toBe('عرض مخصص');
 const box=await openBox({...item,nameAr:'صندوق مخصص',nameEn:'Custom box',prizes:[{nameAr:'جائزة خاصة',kind:'FREE_SERVICE',discountPercent:null,chancePercent:100}]},'synthetic-key',10,true);
 expect(box.ok&&localizedRewardName('en',{nameAr:box.value.boxNameAr,nameEn:box.value.boxNameEn})).toBe('Custom box');
 expect(box.ok&&localizedRewardName('ar',{nameAr:box.value.boxNameAr,nameEn:box.value.boxNameEn})).toBe('صندوق مخصص');
});
