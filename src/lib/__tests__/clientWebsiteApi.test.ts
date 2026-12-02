import { afterEach, describe, expect, it, vi } from 'vitest';
import { lookupClientByMobile } from '../clientWebsiteApi';

vi.mock('../casherPublicApiUrl', () => ({ buildCasherPublicApiUrl: (path: string) => path }));
afterEach(() => vi.unstubAllGlobals());
describe('client lookup response', () => {
  it('rejects HTTP errors even when the body claims a missing client', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ok:true,found:false}), {status:429})));
    await expect(lookupClientByMobile('01000000000')).rejects.toMatchObject({ status: 429 });
  });
});
