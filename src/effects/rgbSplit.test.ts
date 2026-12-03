import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  buildRgbSplitUniforms,
  computeSpectralTapWeights,
  RGB_SPLIT_DEFAULTS,
  RGB_SPLIT_PRESETS,
  RGB_SPLIT_SCHEMA,
  type RgbSplitParams,
} from './rgbSplit';

describe('rgbSplit effect', () => {
  it('validates RGB_SPLIT_DEFAULTS against RGB_SPLIT_SCHEMA', () => {
    const validated = validateParamDefaults(RGB_SPLIT_SCHEMA, RGB_SPLIT_DEFAULTS);
    expect(validated).toEqual(RGB_SPLIT_DEFAULTS);
  });

  it('sanitizes and clamps out-of-range parameters', () => {
    const sanitized = sanitizeParams(RGB_SPLIT_SCHEMA, RGB_SPLIT_DEFAULTS, {
      mode: 'scanline',
      amount: 120,
      samples: 6,
      curvature: -99,
      scanlineDensity: 5,
      scanlineJitter: 63,
      channels: 'cmy',
      gateMode: 'edges',
      gateThreshold: 150,
      previewGate: 'true',
      edgeMode: 'wrap',
      mix: -10,
    });

    expect(sanitized.mode).toBe('scanline');
    expect(sanitized.amount).toBe(80);
    expect(sanitized.samples).toBe(7);
    expect(sanitized.curvature).toBe(-50);
    expect(sanitized.scanlineDensity).toBe(6);
    expect(sanitized.scanlineJitter).toBe(65);
    expect(sanitized.channels).toBe('cmy');
    expect(sanitized.gateMode).toBe('edges');
    expect(sanitized.gateThreshold).toBe(100);
    expect(sanitized.previewGate).toBe(true);
    expect(sanitized.edgeMode).toBe('wrap');
    expect(sanitized.mix).toBe(0);
  });

  it('applies visibleWhen predicates per mode and gateMode', () => {
    expect(RGB_SPLIT_SCHEMA.angle?.visibleWhen?.({ mode: 'linear' })).toBe(true);
    expect(RGB_SPLIT_SCHEMA.angle?.visibleWhen?.({ mode: 'prism' })).toBe(true);
    expect(RGB_SPLIT_SCHEMA.angle?.visibleWhen?.({ mode: 'radial' })).toBe(false);
    expect(RGB_SPLIT_SCHEMA.angle?.visibleWhen?.({ mode: 'scanline' })).toBe(false);

    expect(RGB_SPLIT_SCHEMA.falloff?.visibleWhen?.({ mode: 'radial' })).toBe(true);
    expect(RGB_SPLIT_SCHEMA.centerX?.visibleWhen?.({ mode: 'radial' })).toBe(true);
    expect(RGB_SPLIT_SCHEMA.centerY?.visibleWhen?.({ mode: 'radial' })).toBe(true);
    expect(RGB_SPLIT_SCHEMA.curvature?.visibleWhen?.({ mode: 'radial' })).toBe(true);
    expect(RGB_SPLIT_SCHEMA.curvature?.visibleWhen?.({ mode: 'linear' })).toBe(false);

    expect(RGB_SPLIT_SCHEMA.scanlineDensity?.visibleWhen?.({ mode: 'scanline' })).toBe(true);
    expect(RGB_SPLIT_SCHEMA.scanlineJitter?.visibleWhen?.({ mode: 'scanline' })).toBe(true);
    expect(RGB_SPLIT_SCHEMA.scanlineDensity?.visibleWhen?.({ mode: 'radial' })).toBe(false);

    expect(RGB_SPLIT_SCHEMA.gateThreshold?.visibleWhen?.({ gateMode: 'none' })).toBe(false);
    expect(RGB_SPLIT_SCHEMA.gateThreshold?.visibleWhen?.({ gateMode: 'edges' })).toBe(true);
    expect(RGB_SPLIT_SCHEMA.previewGate?.visibleWhen?.({ gateMode: 'highlights' })).toBe(true);
  });

  it('maps params and seed into WebGL2 uniforms accurately', () => {
    const params: RgbSplitParams = {
      mode: 'scanline',
      amount: 32,
      samples: 7,
      angle: 90,
      falloff: 50,
      centerX: 25,
      centerY: 75,
      curvature: -20,
      scanlineDensity: 40,
      scanlineJitter: 80,
      channels: 'cmy',
      gateMode: 'highlights',
      gateThreshold: 45,
      previewGate: true,
      edgeMode: 'wrap',
      mix: 85,
    };

    const uniforms = buildRgbSplitUniforms(params, 0.42);

    expect(uniforms.u_mode).toBe(3);
    expect(uniforms.u_amount).toBe(32);
    expect(uniforms.u_samples).toBe(7);
    expect(uniforms.u_angleRad).toBeCloseTo(Math.PI / 2, 6);
    expect(uniforms.u_falloff).toBeCloseTo(0.5, 6);
    expect(uniforms.u_centerX).toBeCloseTo(0.25, 6);
    expect(uniforms.u_centerY).toBeCloseTo(0.75, 6);
    expect(uniforms.u_curvature).toBeCloseTo(-0.2, 6);
    expect(uniforms.u_scanlineDensity).toBe(40);
    expect(uniforms.u_scanlineJitter).toBeCloseTo(0.8, 6);
    expect(uniforms.u_channels).toBe(3);
    expect(uniforms.u_gateMode).toBe(2);
    expect(uniforms.u_gateThreshold).toBeCloseTo(0.45, 6);
    expect(uniforms.u_previewGate).toBe(1);
    expect(uniforms.u_edgeMode).toBe(2);
    expect(uniforms.u_mix).toBeCloseTo(0.85, 6);
    expect(uniforms.u_seed).toBeCloseTo(0.42, 6);

    expect(buildRgbSplitUniforms({ ...params, mode: 'linear', channels: 'rb', gateMode: 'none', edgeMode: 'clamp', previewGate: false })).toMatchObject({
      u_mode: 0,
      u_channels: 0,
      u_gateMode: 0,
      u_edgeMode: 0,
      u_previewGate: 0,
    });
    expect(buildRgbSplitUniforms({ ...params, mode: 'radial', channels: 'rg', gateMode: 'edges', edgeMode: 'mirror' })).toMatchObject({
      u_mode: 1,
      u_channels: 1,
      u_gateMode: 1,
      u_edgeMode: 1,
    });
    expect(buildRgbSplitUniforms({ ...params, mode: 'prism', channels: 'gb' })).toMatchObject({
      u_mode: 2,
      u_channels: 2,
    });
  });

  it('normalizes spectral tap weights so each channel sums to 1', () => {
    for (const samples of [1, 3, 5, 7, 9]) {
      const weights = computeSpectralTapWeights(samples);
      expect(weights).toHaveLength(samples);

      const sumR = weights.reduce((acc, w) => acc + w.r, 0);
      const sumG = weights.reduce((acc, w) => acc + w.g, 0);
      const sumB = weights.reduce((acc, w) => acc + w.b, 0);

      expect(sumR).toBeCloseTo(1, 6);
      expect(sumG).toBeCloseTo(1, 6);
      expect(sumB).toBeCloseTo(1, 6);

      if (samples > 1) {
        expect(weights[0].t).toBeCloseTo(-1, 6);
        expect(weights[weights.length - 1].t).toBeCloseTo(1, 6);
      }
    }
  });

  it('provides all 6 curated presets with valid schema params', () => {
    expect(RGB_SPLIT_PRESETS.map((p) => p.id)).toEqual([
      'radialLens',
      'anamorphicEdge',
      'prismSpectral',
      'scanlineTear',
      'cmyPressDrift',
      'glitchShift',
    ]);

    for (const preset of RGB_SPLIT_PRESETS) {
      const merged = sanitizeParams(RGB_SPLIT_SCHEMA, RGB_SPLIT_DEFAULTS, preset.params);
      for (const [key, value] of Object.entries(preset.params)) {
        expect(merged[key as keyof RgbSplitParams]).toEqual(value);
      }
    }
  });
});
