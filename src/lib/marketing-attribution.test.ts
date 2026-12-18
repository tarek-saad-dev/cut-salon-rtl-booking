import { describe, expect, it } from 'vitest';
import { captureAttribution, parseTouch, snapshotAttribution, type StorageLike } from './marketing-attribution';

const now = 1_800_000_000_000;
const tagged = 'utm_source=google&utm_medium=cpc&utm_campaign=gbp_gleem&utm_content=booking_button&branch=gleem';
function memory(): StorageLike & { values: Map<string, string> } {
  const values = new Map<string, string>();
  return { values, getItem: k => values.get(k) ?? null, setItem: (k, v) => { values.set(k, v); }, removeItem: k => { values.delete(k); } };
}
const capture = (storage: StorageLike, query: string, time = now, consent: 'granted' | 'denied' | 'unknown' = 'granted') => captureAttribution({ storage, query, path: '/book', now: time, consent });

describe('isolated attribution', () => {
  it('parses only approved fields and rejects ambiguous or invalid tags', () => {
    expect(parseTouch(tagged, '/book', now)).toEqual({ kind: 'touch', touch: { source: 'google', medium: 'cpc', campaign: 'gbp_gleem', content: 'booking_button', landingPath: '/book', capturedAt: now } });
    for (const q of ['utm_source=google&utm_source=bing&utm_medium=cpc', 'utm_source=google', 'utm_source=direct&utm_medium=cpc', 'utm_source=google&utm_medium=cpc&utm_campaign=secret', 'utm_source=google&utm_medium=cpc&utm_term=private']) expect(parseTouch(q, '/book', now).kind).toBe('invalid');
    expect(parseTouch('branch=gleem&service=hair', '/book', now).kind).toBe('direct');
    expect(parseTouch(tagged, '/book?token=secret', now).kind).toBe('invalid');
    expect(parseTouch('x='.padEnd(5000, 'x'), '/book', now).kind).toBe('invalid');
  });
  it('keeps first touch and last non-direct touch and promotes an unexpired last', () => {
    const s = memory();
    capture(s, tagged);
    const second = capture(s, 'utm_source=bing&utm_medium=organic', now + 1000)!;
    expect(capture(s, 'branch=gleem', now + 2000)).toEqual(second);
    const promoted = capture(s, '', now + 30 * 86400000 + 1)!;
    expect(promoted.firstTouch).toEqual(second.lastTouch);
    expect(promoted.lastTouch).toEqual(second.lastTouch);
    expect(capture(s, '', now + 31 * 86400000)?.firstTouch.source).toBe('direct');
  });
  it('fails closed for unknown or denied consent and handles blocked and corrupt storage', () => {
    const s = memory(); s.values.set('unrelated', 'keep');
    expect(capture(s, tagged, now, 'unknown')).toBeNull();
    capture(s, tagged); expect(capture(s, tagged, now, 'denied')).toBeNull();
    expect([...s.values.keys()]).toEqual(['unrelated']);
    const blocked: StorageLike = { getItem() { throw Error(); }, setItem() { throw Error(); }, removeItem() { throw Error(); } };
    expect(capture(blocked, tagged)?.firstTouch.source).toBe('google');
    expect(capture(blocked, tagged, now, 'denied')).toBeNull();
    s.values.set('cut.marketing-attribution.v1', 'x'.repeat(2000));
    expect(capture(s, tagged)?.firstTouch.source).toBe('google');
    s.values.set('cut.marketing-attribution.v1', '{bad');
    expect(capture(s, tagged)?.firstTouch.source).toBe('google');
  });
  it('snapshots one attempt without retaining identities or changing payload on retry', () => {
    const s = memory(); const first = capture(s, tagged)!;
    const attempt = snapshotAttribution(first, now);
    capture(s, 'utm_source=bing&utm_medium=organic', now + 1);
    expect(attempt()).toEqual(first);
    const copy = attempt()!; copy.firstTouch.source = 'other';
    expect(attempt()).toEqual(first);
    expect(JSON.stringify(attempt()).length).toBeLessThanOrEqual(1024);
  });
  it('rejects unsafe or invalid runtime snapshots without throwing', () => {
    const first = capture(memory(), tagged)!;
    const invalid = [
      { ...first, token: 'secret' },
      { ...first, firstTouch: { ...first.firstTouch, query: 'x'.repeat(5000) } },
      { ...first, firstTouch: { ...first.firstTouch, source: 'invalid' } },
      { ...first, lastTouch: { ...first.lastTouch, source: 'direct', medium: 'none' } },
      { ...first, lastTouch: { ...first.lastTouch, capturedAt: now - 1 } },
      { ...first, firstTouch: { ...first.firstTouch, capturedAt: now - 31 * 86400000 } },
      { ...first, lastTouch: { ...first.lastTouch, capturedAt: now + 300001 } },
      null, [], 'invalid',
      Object.defineProperty({}, 'version', { enumerable: true, get() { throw Error('bad input'); } }),
    ];
    for (const value of invalid) expect(snapshotAttribution(value, now)()).toBeNull();
    expect(snapshotAttribution(first, NaN)()).toBeNull();
  });
  it('preserves the latest non-direct touch when the clock moves backwards', () => {
    const s = memory();
    capture(s, tagged);
    const latest = capture(s, 'utm_source=bing&utm_medium=organic', now + 2000);
    expect(capture(s, 'utm_source=email&utm_medium=email', now + 1000)).toEqual(latest);
    expect(capture(s, '', now + 2000)).toEqual(latest);
  });

  it('does not overwrite valid storage when the clock moves backwards beyond the skew', () => {
    const s = memory();
    capture(s, tagged);
    capture(s, 'utm_source=bing&utm_medium=organic', now + 600000);
    const before = s.values.get('cut.marketing-attribution.v1');
    expect(capture(s, 'utm_source=email&utm_medium=email', now)).toBeNull();
    expect(s.values.get('cut.marketing-attribution.v1')).toBe(before);
  });

  it('rejects inherited properties, accessors and hidden or symbol extras in snapshots', () => {
    const first = capture(memory(), tagged)!;
    const inherited = Object.assign(Object.create({ source: 'google' }), first.firstTouch);
    delete inherited.source;
    const accessor = { ...first.firstTouch };
    Object.defineProperty(accessor, 'source', { enumerable: true, get: () => 'google' });
    const hidden = Object.defineProperty({ ...first }, 'secret', { value: 'private' });
    const symbol = { ...first, [Symbol('secret')]: 'private' };
    const rootAccessor = { ...first };
    Object.defineProperty(rootAccessor, 'version', { enumerable: true, get: () => 1 });
    for (const value of [{ ...first, firstTouch: inherited }, { ...first, firstTouch: accessor }, hidden, symbol, rootAccessor]) {
      expect(snapshotAttribution(value, now)()).toBeNull();
    }
  });

});
