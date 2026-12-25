import { describe, expect, it } from 'vitest';
import { clampZoom } from './usePinchZoom';

describe('timeline zoom', () => {
  it('stays between 1× and 4×', () => {
    expect(clampZoom(0.5)).toBe(1);
    expect(clampZoom(2.345)).toBe(2.35);
    expect(clampZoom(9)).toBe(4);
  });
});
