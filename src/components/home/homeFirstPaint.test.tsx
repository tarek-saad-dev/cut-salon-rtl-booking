import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import HeroPicture from '../HeroPicture';

describe('homepage first paint', () => {
  it('uses a single responsive picture with a fallback', () => {
    const html = renderToStaticMarkup(<HeroPicture />);
    expect(html.match(/<img/g)).toHaveLength(1);
    expect(html).toContain('/hero_vertical-480.webp');
    expect(html).toContain('/hero-1280.webp');
    expect(html).toContain('/hero_vertical.png');
  });
});
