import { describe, expect, it } from 'vitest';
import { pageWidthFor, phoneLayout, zoomFor } from './uiScale';

describe('screen size', () => {
  it('desktop browsers: automatic zooms big screens out', () => {
    expect(zoomFor('auto', 1920)).toBe(0.6);
    expect(zoomFor('auto', 1280)).toBe(1);
    expect(zoomFor('0.9', 1920)).toBe(0.9);
  });
  it('a big touch screen with dense pixels gets the wall layout at 60% by default', () => {
    const big = { short: 480, long: 853, landscape: true };
    expect(phoneLayout('auto', big.short)).toBe(false);
    expect(pageWidthFor('auto', false, big)).toBe(Math.round(853 / 0.6));
    expect(pageWidthFor('0.5', false, big)).toBe(1706);
    expect(pageWidthFor('1', false, big)).toBeUndefined();
  });
  it('phones keep their own width and the Day list', () => {
    const phone = { short: 412, long: 915, landscape: true };
    expect(phoneLayout('auto', phone.short)).toBe(true);
    expect(pageWidthFor('auto', true, phone)).toBeUndefined();
    expect(phoneLayout('wall', phone.short)).toBe(false);
  });
});
