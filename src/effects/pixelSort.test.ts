import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  PIXEL_SORT_DEFAULTS,
  PIXEL_SORT_PRESETS,
  PIXEL_SORT_SCHEMA,
  computeKeyByte,
  computeSobelEdgeMask,
  countingSortSpan,
} from './pixelSort';

describe('Pixel Sort schema & presets', () => {
  it('validates PIXEL_SORT_DEFAULTS against PIXEL_SORT_SCHEMA', () => {
    const validated = validateParamDefaults(PIXEL_SORT_SCHEMA, PIXEL_SORT_DEFAULTS);
    expect(validated).toEqual(PIXEL_SORT_DEFAULTS);
  });

  it('contains all 6 curated presets and sanitizes each cleanly', () => {
    expect(PIXEL_SORT_PRESETS.map((p) => p.id)).toEqual([
      'verticalMelt',
      'aeEdgeMelt',
      'diagonalDrift',
      'hueCascade',
      'mirrorPrism',
      'horizontalStreak',
    ]);

    for (const preset of PIXEL_SORT_PRESETS) {
      const merged = sanitizeParams(PIXEL_SORT_SCHEMA, PIXEL_SORT_DEFAULTS, preset.params);
      for (const [k, v] of Object.entries(preset.params)) {
        expect(merged[k as keyof typeof merged]).toEqual(v);
      }
    }
  });
});

describe('computeKeyByte', () => {
  it('computes channel, luminance, intensity, saturation, and hue bytes in 0..255', () => {
    expect(computeKeyByte(120, 45, 200, 'red')).toBe(120);
    expect(computeKeyByte(120, 45, 200, 'green')).toBe(45);
    expect(computeKeyByte(120, 45, 200, 'blue')).toBe(200);

    expect(computeKeyByte(0, 0, 0, 'luminance')).toBe(0);
    expect(computeKeyByte(255, 255, 255, 'luminance')).toBe(255);
    expect(computeKeyByte(255, 255, 255, 'intensity')).toBe(255);
    expect(computeKeyByte(100, 150, 200, 'intensity')).toBe(150);

    // Grayscale has 0 saturation and 0 hue
    expect(computeKeyByte(128, 128, 128, 'saturation')).toBe(0);
    expect(computeKeyByte(128, 128, 128, 'hue')).toBe(0);

    // Pure red: sat = 255, hue = 0; pure green: hue ~= 85; pure blue: hue ~= 170
    expect(computeKeyByte(255, 0, 0, 'saturation')).toBe(255);
    expect(computeKeyByte(255, 0, 0, 'hue')).toBe(0);
    expect(computeKeyByte(0, 255, 0, 'hue')).toBe(85);
    expect(computeKeyByte(0, 0, 255, 'hue')).toBe(170);
  });
});

describe('countingSortSpan', () => {
  it('sorts ascending stably and leaves elements outside [start, end) untouched', () => {
    // Pixels encode (key << 8) | originalIndex so we can verify stability
    const pixels = new Uint32Array([
      999, // index 0 (untouched)
      (50 << 8) | 1,
      (10 << 8) | 2,
      (50 << 8) | 3,
      (30 << 8) | 4,
      888, // index 5 (untouched)
    ]);
    const keys = new Uint8Array([255, 50, 10, 50, 30, 0]);

    countingSortSpan(pixels, keys, 1, 5, 'asc');

    expect(Array.from(pixels)).toEqual([
      999,
      (10 << 8) | 2,
      (30 << 8) | 4,
      (50 << 8) | 1, // original index 1 stays before original index 3
      (50 << 8) | 3,
      888,
    ]);
  });

  it('sorts descending stably', () => {
    const pixels = new Uint32Array([
      (10 << 8) | 0,
      (50 << 8) | 1,
      (30 << 8) | 2,
      (50 << 8) | 3,
    ]);
    const keys = new Uint8Array([10, 50, 30, 50]);

    countingSortSpan(pixels, keys, 0, 4, 'desc');

    expect(Array.from(pixels)).toEqual([
      (50 << 8) | 1,
      (50 << 8) | 3,
      (30 << 8) | 2,
      (10 << 8) | 0,
    ]);
  });

  it('sorts mirror order by interleaving ascending values from ends toward center', () => {
    const pixels = new Uint32Array([5, 1, 4, 2, 3]);
    const keys = new Uint8Array([50, 10, 40, 20, 30]);

    countingSortSpan(pixels, keys, 0, 5, 'mirror');

    // Sorted asc: [1, 2, 3, 4, 5] -> interleaved ends-in: [1, 3, 5, 4, 2]
    expect(Array.from(pixels)).toEqual([1, 3, 5, 4, 2]);
  });
});

describe('computeSobelEdgeMask', () => {
  function makeRgba(width: number, height: number, fillFn: (x: number, y: number) => [number, number, number]): Uint8ClampedArray {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const [r, g, b] = fillFn(x, y);
        const off = (y * width + x) * 4;
        data[off] = r;
        data[off + 1] = g;
        data[off + 2] = b;
        data[off + 3] = 255;
      }
    }
    return data;
  }

  it('marks uniform images as sortable (1) unless inverted (0)', () => {
    const rgba = makeRgba(5, 5, () => [100, 100, 100]);
    const normal = computeSobelEdgeMask(rgba, 5, 5, 28, false);
    const inverted = computeSobelEdgeMask(rgba, 5, 5, 28, true);

    expect(Array.from(normal).every((v) => v === 1)).toBe(true);
    expect(Array.from(inverted).every((v) => v === 0)).toBe(true);
  });

  it('detects sharp step edge boundaries and flips with invertMask', () => {
    // 6x5 image: x < 3 is black (0), x >= 3 is white (255)
    const rgba = makeRgba(6, 5, (x) => (x < 3 ? [0, 0, 0] : [255, 255, 255]));
    const mask = computeSobelEdgeMask(rgba, 6, 5, 28, false);
    const inverted = computeSobelEdgeMask(rgba, 6, 5, 28, true);

    // Row 2 interior: x=1 is smooth (1), x=2 & x=3 are on the step edge (0), x=4 is smooth (1)
    expect(mask[2 * 6 + 1]).toBe(1);
    expect(mask[2 * 6 + 2]).toBe(0);
    expect(mask[2 * 6 + 3]).toBe(0);
    expect(mask[2 * 6 + 4]).toBe(1);

    // Inverted flips edge/non-edge
    expect(inverted[2 * 6 + 1]).toBe(0);
    expect(inverted[2 * 6 + 2]).toBe(1);
    expect(inverted[2 * 6 + 3]).toBe(1);
    expect(inverted[2 * 6 + 4]).toBe(0);
  });
});
