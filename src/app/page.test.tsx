import {afterEach, describe, expect, it, vi} from 'vitest';
import Home from './page';

afterEach(() => { vi.unstubAllEnvs(); });

describe('homepage', () => {
 it('shows no December exam promo, even with the old campaign flags on', () => {
  ['DECEMBER_EXAM_PUBLIC_LAUNCH_ENABLED', 'DECEMBER_EXAM_HOME_PREVIEW_ENABLED', 'DECEMBER_EXAM_PREVIEW', 'DECEMBER_EXAM_INTERNAL_REGISTRATION_ENABLED'].forEach(name => vi.stubEnv(name, 'true'));
  expect(Home().props.children[1].props.campaignPromo).toBeUndefined();
 });
});
