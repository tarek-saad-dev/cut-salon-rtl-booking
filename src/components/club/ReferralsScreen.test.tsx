import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import ReferralsScreen from './ReferralsScreen';
const code='CUT-'+'A'.repeat(24);
const summary={successfulReferrals:2,availableRewards:1,usedRewards:3};
const response=(referral:unknown)=>({ok:true,json:async()=>({ok:true,referral})});
describe('member referrals',()=>{
 beforeEach(()=>vi.restoreAllMocks());
 it('does not advertise referral terms or request referrals for a guest',()=>{const fetcher=vi.spyOn(globalThis,'fetch');render(<ReferralsScreen linked={false}/>);expect(fetcher).not.toHaveBeenCalled();expect(screen.queryByText(/خصم 50%/)).not.toBeInTheDocument()});
 it('does not advertise referral terms when referrals are disabled',async()=>{vi.spyOn(globalThis,'fetch').mockResolvedValueOnce({ok:false,json:async()=>({ok:false,code:'REFERRALS_DISABLED'})} as Response);render(<ReferralsScreen linked/>);expect(await screen.findByRole('alert')).toHaveTextContent('الإحالات غير مفعّلة');expect(screen.queryByText(/خصم 50%/)).not.toBeInTheDocument()});
 it('removes referral terms when activation reports the program disabled',async()=>{vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(response({status:'NOT_ACTIVATED',code:null,canActivate:true,summary}) as Response).mockResolvedValueOnce({ok:false,json:async()=>({ok:false,code:'REFERRALS_DISABLED'})} as Response);render(<ReferralsScreen linked/>);fireEvent.click(await screen.findByRole('button',{name:'تفعيل كود الإحالة'}));expect(await screen.findByRole('alert')).toHaveTextContent('الإحالات غير مفعّلة');expect(screen.queryByText(/خصم 50%/)).not.toBeInTheDocument()});
 it('activates only on request, then displays and shares the real code and counts',async()=>{
  const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValueOnce(response({status:'NOT_ACTIVATED',code:null,canActivate:true,summary}) as Response).mockResolvedValueOnce(response({status:'ACTIVE',code,canActivate:false,summary}) as Response);
  const copy=vi.fn().mockResolvedValue(undefined);Object.defineProperty(navigator,'clipboard',{value:{writeText:copy},configurable:true});
  render(<ReferralsScreen linked/>);fireEvent.click(await screen.findByRole('button',{name:'تفعيل كود الإحالة'}));
  expect(await screen.findByText(code)).toBeInTheDocument();expect(screen.getByText(/خصم 50%/)).toBeInTheDocument();expect(fetcher).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole('button',{name:'نسخ الكود'}));await waitFor(()=>expect(copy).toHaveBeenCalledWith(code));
  expect(decodeURIComponent(screen.getByRole('link',{name:'مشاركة واتساب'}).getAttribute('href')!)).toContain(code);
  expect(screen.getByText('الإحالات الناجحة').nextSibling).toHaveTextContent('2');
 });
 it('offers retry after denial',async()=>{vi.spyOn(globalThis,'fetch').mockResolvedValueOnce({ok:false,json:async()=>({ok:false,code:'PAID_VISIT_REQUIRED'})} as Response).mockResolvedValueOnce(response({status:'NOT_ACTIVATED',code:null,canActivate:true,summary}) as Response);render(<ReferralsScreen linked/>);expect(await screen.findByRole('alert')).toHaveTextContent('زيارة مدفوعة');fireEvent.click(screen.getByRole('button',{name:'إعادة المحاولة'}));expect(await screen.findByRole('button',{name:'تفعيل كود الإحالة'})).toBeInTheDocument()});
});
