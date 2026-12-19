import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import {afterEach,describe,expect,it,vi} from 'vitest';
import ReferralRewardsPanel from './ReferralRewardsPanel';
const data={ok:true,status:'ACTIVE',rewards:{coins:null,promoCreditMinor:4500,creditEarnedMinor:7500,creditSpentMinor:3000,vouchers:[{voucherId:8,discountBps:2500,source:'PROGRAM',redemptionEnabled:false}],financiallyEnabled:false}};
describe('referral rewards wallet panel',()=>{
 afterEach(()=>vi.restoreAllMocks());
 it('loads explicitly and does not show unavailable coins as zero',async()=>{
  const fetcher=vi.spyOn(globalThis,'fetch').mockResolvedValue({ok:true,json:async()=>data} as Response);
  render(<ReferralRewardsPanel/>);expect(fetcher).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'عرض مكافآت الإحالات'}));
  expect(await screen.findByText('غير متاح')).toBeInTheDocument();
  expect(screen.getByText(new Intl.NumberFormat('ar-EG').format(45)+' ج.م')).toBeInTheDocument();
  expect(screen.getByText(new Intl.NumberFormat('ar-EG').format(25)+'%')).toBeInTheDocument();
  expect(fetcher).toHaveBeenCalledTimes(1);
 });
 it('does not display invalid rewards',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue({ok:true,json:async()=>({...data,rewards:{...data.rewards,financiallyEnabled:true}})} as Response);
  render(<ReferralRewardsPanel/>);fireEvent.click(screen.getByRole('button',{name:'عرض مكافآت الإحالات'}));
  expect(await screen.findByRole('alert')).toBeInTheDocument();expect(screen.queryByText('قسائم خصم الإحالات')).toBeNull();
 });
 it('aborts the pending request when unmounted',async()=>{
  const fetcher=vi.spyOn(globalThis,'fetch').mockReturnValue(new Promise(()=>{}));
  const view=render(<ReferralRewardsPanel/>);fireEvent.click(screen.getByRole('button',{name:'عرض مكافآت الإحالات'}));
  await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(1));
  const signal=fetcher.mock.calls[0][1]?.signal;view.unmount();expect(signal?.aborted).toBe(true);
 });
});
