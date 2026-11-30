import { describe, expect, it } from 'vitest';
import { hexToRgb01 } from './webgl2';

describe('hexToRgb01', () => {
  it('parses valid 6-digit hex colors into [0,1] RGB tuples', () => {
    expect(hexToRgb01('#ffffff')).toEqual([1, 1, 1]);
    expect(hexToRgb01('#000000')).toEqual([0, 0, 0]);
    expect(hexToRgb01('FF0000')).toEqual([1, 0, 0]);
    const [r, g, b] = hexToRgb01('#18181b');
    expect(r).toBeCloseTo(24 / 255, 5);
    expect(g).toBeCloseTo(24 / 255, 5);
    expect(b).toBeCloseTo(27 / 255, 5);
  });

  it('falls back to black on invalid hex strings', () => {
    expect(hexToRgb01('')).toEqual([0, 0, 0]);
    expect(hexToRgb01('#xyz')).toEqual([0, 0, 0]);
  });
});
