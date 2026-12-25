import { describe, expect, it } from 'vitest';
import { readMarketingTouch, updateAttribution } from './utm';

const now = Date.UTC(2026, 11, 25);
const gleem = '?utm_source=google&utm_medium=organic&utm_campaign=gbp_gleem&utm_content=booking_button';
const camp = '?utm_source=google&utm_medium=organic&utm_campaign=gbp_camp_caesar';

describe('booking marketing attribution v1', () => {
  it('records both approved GBP campaigns without persisting full URLs or unrelated data', () => {
    const first = readMarketingTouch(gleem + '&extra=private', '/branches/gleem', now);
    expect(first).toEqual({ source: 'google', medium: 'organic', campaign: 'gbp_gleem', content: 'booking_button', landingPath: '/branches/gleem', capturedAt: now });
    const original = updateAttribution(null, first, now);
    const next = readMarketingTouch(camp, '/branches/camp-caesar', now + 1);
    expect(updateAttribution(JSON.stringify(original), next, now + 1)).toEqual({version: 1, firstTouch: first, lastTouch: next});
  });

  it('preserves a valid touch on an untagged navigation and expires it after 30 days', () => {
    const first = readMarketingTouch(gleem, '/branches/gleem', now);
    const original = updateAttribution(null, first, now);
    expect(updateAttribution(JSON.stringify(original), null, now + 1)).toEqual(original);
    expect(updateAttribution(JSON.stringify(original), null, now + 30 * 86400000 + 1)).toBeNull();
  });

  it('drops arbitrary campaign/content and ignores duplicate parameters and nonpublic paths', () => {
    expect(readMarketingTouch('?utm_source=google&utm_medium=organic&utm_campaign=free-text&utm_content=free-text', '/', now))
      .toEqual({source:'google',medium:'organic',landingPath:'/',capturedAt:now});
    expect(readMarketingTouch(gleem+'&utm_source=facebook', '/', now)).toBeNull();
    expect(readMarketingTouch(gleem, '/account', now)).toBeNull();
  });
});
