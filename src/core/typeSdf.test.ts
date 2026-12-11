import { describe, expect, it } from 'vitest';
import {
  computeEuclideanDistance2D,
  resolveStudioFontStack,
  STUDIO_FONT_OPTIONS,
} from './typeSdf';

describe('typeSdf', () => {
  it('exposes all 5 self-hosted studio font stacks cleanly', () => {
    expect(STUDIO_FONT_OPTIONS.map((f) => f.value)).toEqual([
      'Clash Grotesk',
      'Switzer',
      'IBM Plex Mono',
      'Inter',
      'JetBrains Mono',
    ]);

    for (const opt of STUDIO_FONT_OPTIONS) {
      const css = resolveStudioFontStack(opt.value, '700', 48);
      expect(css).toContain(opt.value);
      expect(css).toContain('48px');
    }
  });

  it('computes exact 2D Euclidean distance to target mask', () => {
    const w = 11;
    const h = 11;
    const mask = new Uint8Array(w * h);
    // Single target pixel at center (5, 5)
    mask[5 * w + 5] = 1;

    const dist = computeEuclideanDistance2D(mask, w, h);
    expect(dist[5 * w + 5]).toBe(0);
    expect(dist[5 * w + 6]).toBeCloseTo(1, 5);
    expect(dist[6 * w + 6]).toBeCloseTo(Math.SQRT2, 5);
    expect(dist[0]).toBeCloseTo(Math.hypot(5, 5), 5);
  });
});
