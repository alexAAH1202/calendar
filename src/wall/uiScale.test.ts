import { describe, expect, it } from 'vitest';
import { zoomFor } from './uiScale';

describe('screen size', () => {
  it('automatic makes big screens smaller and leaves tablets and phones alone', () => {
    expect(zoomFor('auto', 1920)).toBe(0.75);
    expect(zoomFor('auto', 1280)).toBe(1);
    expect(zoomFor('auto', 400)).toBe(1);
  });
  it('a chosen size wins', () => expect(zoomFor('0.9', 1920)).toBe(0.9));
});
