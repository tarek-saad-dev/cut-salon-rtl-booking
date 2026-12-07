import {afterEach, describe, expect, it, vi} from 'vitest';
import Home from './page';

vi.mock('@/lib/december/rates', () => ({readDecemberRates: vi.fn()}));
import {readDecemberRates} from '@/lib/december/rates';

const flags = ['DECEMBER_EXAM_PUBLIC_LAUNCH_ENABLED', 'DECEMBER_EXAM_HOME_PREVIEW_ENABLED', 'DECEMBER_EXAM_PREVIEW', 'DECEMBER_EXAM_INTERNAL_REGISTRATION_ENABLED'];

afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe('homepage campaign gates', () => {
 it.each(flags)('suppresses the campaign when %s is disabled', flag => {
  flags.forEach(name => vi.stubEnv(name, 'true'));
  vi.stubEnv(flag, 'false');
  expect(Home().props.children[1].props.campaignPromo).toBeUndefined();
  expect(readDecemberRates).not.toHaveBeenCalled();
 });
 it('renders the campaign boundary when all gates pass', () => {
  flags.forEach(name => vi.stubEnv(name, 'true'));
  expect(Home().props.children[1].props.campaignPromo).toBeDefined();
 });
});
