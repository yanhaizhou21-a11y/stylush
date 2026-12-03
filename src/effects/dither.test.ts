import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  DITHER_DEFAULTS,
  DITHER_PRESETS,
  DITHER_SCHEMA,
  diffuseLuminanceBuffer,
  mapTonePaletteRgb,
  type ErrorDiffusionAlgorithm,
} from './dither';

describe('Dither schema, defaults, and presets', () => {
  it('validates DITHER_DEFAULTS against DITHER_SCHEMA', () => {
    const validated = validateParamDefaults(DITHER_SCHEMA, DITHER_DEFAULTS);
    expect(validated).toEqual(DITHER_DEFAULTS);
  });

  it('includes all 6 curated presets and validates them against DITHER_SCHEMA', () => {
    const ids = DITHER_PRESETS.map((p) => p.id);
    expect(ids).toEqual([
      'macClassic',
      'floydPrint',
      'risoBlueNoise',
      'sierraEditorial',
      'triTonePoster',
      'pocketOlive',
    ]);

    for (const preset of DITHER_PRESETS) {
      const merged = { ...DITHER_DEFAULTS, ...preset.params };
      const sanitized = sanitizeParams(DITHER_SCHEMA, DITHER_DEFAULTS, merged);
      expect(sanitized).toEqual(merged);
    }
  });

  it('enforces visibleWhen rules for error diffusion and palette colors', () => {
    const errVis = DITHER_SCHEMA.serpentine?.visibleWhen;
    const strVis = DITHER_SCHEMA.diffusionStrength?.visibleWhen;
    expect(errVis?.({ algorithm: 'atkinson' })).toBe(true);
    expect(errVis?.({ algorithm: 'floydSteinberg' })).toBe(true);
    expect(errVis?.({ algorithm: 'jarvis' })).toBe(true);
    expect(errVis?.({ algorithm: 'sierraLite' })).toBe(true);
    expect(errVis?.({ algorithm: 'blueNoise' })).toBe(false);
    expect(errVis?.({ algorithm: 'bayer8' })).toBe(false);
    expect(strVis?.({ algorithm: 'jarvis' })).toBe(true);
    expect(strVis?.({ algorithm: 'mac1bit' })).toBe(false);

    const inkVis = DITHER_SCHEMA.inkColor?.visibleWhen;
    const midVis = DITHER_SCHEMA.midColor?.visibleWhen;
    const paperVis = DITHER_SCHEMA.paperColor?.visibleWhen;
    expect(inkVis?.({ palette: 'mono' })).toBe(true);
    expect(inkVis?.({ palette: 'triTone' })).toBe(true);
    expect(inkVis?.({ palette: 'mac' })).toBe(false);
    expect(midVis?.({ palette: 'triTone' })).toBe(true);
    expect(midVis?.({ palette: 'mono' })).toBe(false);
    expect(paperVis?.({ palette: 'triTone' })).toBe(true);
    expect(paperVis?.({ palette: 'risoRed' })).toBe(false);
  });
});

describe('diffuseLuminanceBuffer', () => {
  const algorithms: ErrorDiffusionAlgorithm[] = [
    'atkinson',
    'floydSteinberg',
    'jarvis',
    'sierraLite',
  ];

  it.each(algorithms)('diffuses error across neighbors for %s', (algorithm) => {
    // 5x3 grid of 0.45: pixel (0,0) quantizes to 0, leaving +0.45 error
    // which pushes subsequent pixels over 0.5 so at least one neighbor becomes 1.
    const buf = new Float32Array(5 * 3).fill(0.45);
    diffuseLuminanceBuffer(buf, 5, 3, {
      algorithm,
      levels: 2,
      serpentine: false,
      diffusionStrength: 100,
    });

    expect(buf[0]).toBe(0);
    const sum = Array.from(buf).reduce((a, b) => a + b, 0);
    expect(sum).toBeGreaterThan(0);
    for (const v of buf) {
      expect(v === 0 || v === 1).toBe(true);
    }
  });

  it('produces different odd-row output for serpentine vs raster scan', () => {
    // 4x2 grid where row 0 pushes error into row 1
    const input = new Float32Array([
      0.4, 0.4, 0.4, 0.4,
      0.4, 0.4, 0.4, 0.4,
    ]);

    const raster = new Float32Array(input);
    diffuseLuminanceBuffer(raster, 4, 2, {
      algorithm: 'floydSteinberg',
      levels: 2,
      serpentine: false,
      diffusionStrength: 100,
    });

    const serp = new Float32Array(input);
    diffuseLuminanceBuffer(serp, 4, 2, {
      algorithm: 'floydSteinberg',
      levels: 2,
      serpentine: true,
      diffusionStrength: 100,
    });

    // Row 0 is identical (left-to-right)
    expect(Array.from(serp.slice(0, 4))).toEqual(Array.from(raster.slice(0, 4)));
    // Row 1 differs because serpentine scans right-to-left
    expect(Array.from(serp.slice(4, 8))).not.toEqual(Array.from(raster.slice(4, 8)));
  });

  it.each(algorithms)(
    'matches pure threshold quantization when diffusionStrength is 0 (%s)',
    (algorithm) => {
      const input = new Float32Array([0.1, 0.49, 0.51, 0.9, 0.3, 0.7]);
      const buf = new Float32Array(input);

      diffuseLuminanceBuffer(buf, 3, 2, {
        algorithm,
        levels: 2,
        serpentine: true,
        diffusionStrength: 0,
      });

      expect(Array.from(buf)).toEqual([0, 0, 1, 1, 0, 1]);
    },
  );
});

describe('mapTonePaletteRgb', () => {
  const ink: [number, number, number] = [0, 0, 0];
  const mid: [number, number, number] = [2 / 255, 132 / 255, 199 / 255];
  const paper: [number, number, number] = [1, 1, 1];

  it('maps triTone ink -> mid -> paper stops accurately', () => {
    expect(mapTonePaletteRgb(0, 'triTone', ink, mid, paper)).toEqual([0, 0, 0]);
    expect(mapTonePaletteRgb(0.5, 'triTone', ink, mid, paper)).toEqual([2, 132, 199]);
    expect(mapTonePaletteRgb(1, 'triTone', ink, mid, paper)).toEqual([255, 255, 255]);
  });

  it('maps invert-flipped tone stops (1 - t) symmetrically', () => {
    const normalLow = mapTonePaletteRgb(0, 'mono', ink, mid, paper);
    const invertedLow = mapTonePaletteRgb(1 - 0, 'mono', ink, mid, paper);
    expect(normalLow).toEqual([0, 0, 0]);
    expect(invertedLow).toEqual([255, 255, 255]);
  });

  it('maps risoRed and newspaper palettes', () => {
    expect(mapTonePaletteRgb(0, 'risoRed', ink, mid, paper)).toEqual([22, 22, 26]);
    expect(mapTonePaletteRgb(0.5, 'risoRed', ink, mid, paper)).toEqual([225, 29, 72]);
    expect(mapTonePaletteRgb(1, 'risoRed', ink, mid, paper)).toEqual([245, 240, 230]);

    expect(mapTonePaletteRgb(0, 'newspaper', ink, mid, paper)).toEqual([28, 30, 33]);
    expect(mapTonePaletteRgb(1, 'newspaper', ink, mid, paper)).toEqual([228, 226, 220]);
  });
});
