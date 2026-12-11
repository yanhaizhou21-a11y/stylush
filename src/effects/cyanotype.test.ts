import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  buildCyanotypeUniforms,
  CYANOTYPE_DEFAULTS,
  CYANOTYPE_PRESETS,
  CYANOTYPE_SCHEMA,
  type CyanotypeBorderShape,
  type CyanotypeMode,
  type CyanotypeParams,
} from './cyanotype';

describe('cyanotype effect', () => {
  it('passes validateParamDefaults with step-aligned defaults', () => {
    const validated = validateParamDefaults(CYANOTYPE_SCHEMA, CYANOTYPE_DEFAULTS);
    expect(validated).toEqual(CYANOTYPE_DEFAULTS);
  });

  it('maps defaults to expected WebGL2 uniforms', () => {
    const uniforms = buildCyanotypeUniforms(CYANOTYPE_DEFAULTS, {
      seed: 42,
      useMask: false,
      renderPass: 0,
    });

    expect(uniforms.uUseMask).toBe(0);
    expect(uniforms.uMode).toBe(1); // photogram
    expect(uniforms.uExposure).toBeCloseTo(0.1);
    expect(uniforms.uContrast).toBeCloseTo(1.2);
    expect(uniforms.uBleach).toBeCloseTo(0.15);
    expect(uniforms.uUvBloom).toBeCloseTo(0.2);
    expect(uniforms.uGrainIntensity).toBeCloseTo(0.35);
    expect(uniforms.uGrainScale).toBeCloseTo(1.25);
    expect(uniforms.uPooling).toBeCloseTo(0.45);
    expect(uniforms.uBorderEnabled).toBe(1);
    expect(uniforms.uBorderShape).toBe(0); // rect
    expect(uniforms.uBorderMargin).toBeCloseTo(0.06);
    expect(uniforms.uBorderRoughness).toBeCloseTo(0.55);
    expect(uniforms.uSeed).toBe(42);
    expect(uniforms.uRenderPass).toBe(0);
  });

  it('maps mode and borderShape options to expected shader indices', () => {
    const modeIndices: Record<CyanotypeMode, number> = {
      positive: 0,
      photogram: 1,
      segmented: 2,
    };

    for (const [mode, expected] of Object.entries(modeIndices)) {
      const uniforms = buildCyanotypeUniforms({
        ...CYANOTYPE_DEFAULTS,
        mode: mode as CyanotypeMode,
      });
      expect(uniforms.uMode).toBe(expected);
    }

    const shapeIndices: Record<CyanotypeBorderShape, number> = {
      rect: 0,
      oval: 1,
    };

    for (const [borderShape, expected] of Object.entries(shapeIndices)) {
      const uniforms = buildCyanotypeUniforms({
        ...CYANOTYPE_DEFAULTS,
        borderShape: borderShape as CyanotypeBorderShape,
      });
      expect(uniforms.uBorderShape).toBe(expected);
    }
  });

  it('activates mask and supports renderPass 0, 1, and 2', () => {
    for (const renderPass of [0, 1, 2] as const) {
      const uniforms = buildCyanotypeUniforms(CYANOTYPE_DEFAULTS, {
        useMask: true,
        renderPass,
      });
      expect(uniforms.uUseMask).toBe(1);
      expect(uniforms.uRenderPass).toBe(renderPass);
    }
  });

  it('clamps out-of-range and non-finite uniform values safely', () => {
    const low = buildCyanotypeUniforms(
      {
        ...CYANOTYPE_DEFAULTS,
        exposure: -10,
        contrast: 10,
        bleach: -50,
        uvBloom: -10,
        grainIntensity: -5,
        grainScale: 0.05,
        pooling: -20,
        borderEnabled: false,
        borderMargin: -2,
        borderRoughness: -15,
      },
      { seed: Number.NaN },
    );

    expect(low.uExposure).toBe(-1.5);
    expect(low.uContrast).toBe(0.5);
    expect(low.uBleach).toBe(0);
    expect(low.uUvBloom).toBe(0);
    expect(low.uGrainIntensity).toBe(0);
    expect(low.uGrainScale).toBe(0.5);
    expect(low.uPooling).toBe(0);
    expect(low.uBorderEnabled).toBe(0);
    expect(low.uBorderMargin).toBe(0.02);
    expect(low.uBorderRoughness).toBe(0);
    expect(low.uSeed).toBe(0);

    const high = buildCyanotypeUniforms({
      ...CYANOTYPE_DEFAULTS,
      exposure: 8,
      contrast: 500,
      bleach: 250,
      uvBloom: 200,
      grainIntensity: 300,
      grainScale: 12,
      pooling: 150,
      borderMargin: 90,
      borderRoughness: 400,
    });

    expect(high.uExposure).toBe(1.5);
    expect(high.uContrast).toBe(2.0);
    expect(high.uBleach).toBe(1);
    expect(high.uUvBloom).toBe(1);
    expect(high.uGrainIntensity).toBe(1);
    expect(high.uGrainScale).toBe(3.0);
    expect(high.uPooling).toBe(1);
    expect(high.uBorderMargin).toBe(0.25);
    expect(high.uBorderRoughness).toBe(1);
  });

  it('exposes all 5 presets with valid sanitized parameters', () => {
    expect(CYANOTYPE_PRESETS.map((p) => p.id)).toEqual([
      'botanicalPhotogram',
      'prussianPositive',
      'subjectCutout',
      'sunBleachedRag',
      'deepPrussianWash',
    ]);

    for (const preset of CYANOTYPE_PRESETS) {
      const merged = sanitizeParams<CyanotypeParams>(
        CYANOTYPE_SCHEMA,
        CYANOTYPE_DEFAULTS,
        preset.params,
      );
      for (const [key, value] of Object.entries(preset.params)) {
        expect(merged[key as keyof CyanotypeParams]).toEqual(value);
      }
    }
  });

  it('applies visibleWhen conditions for border controls and backgroundStrip', () => {
    expect(CYANOTYPE_SCHEMA.borderShape?.visibleWhen?.({ borderEnabled: false })).toBe(false);
    expect(CYANOTYPE_SCHEMA.borderShape?.visibleWhen?.({ borderEnabled: true })).toBe(true);
    expect(CYANOTYPE_SCHEMA.borderMargin?.visibleWhen?.({ borderEnabled: false })).toBe(false);
    expect(CYANOTYPE_SCHEMA.borderMargin?.visibleWhen?.({ borderEnabled: true })).toBe(true);
    expect(CYANOTYPE_SCHEMA.borderRoughness?.visibleWhen?.({ borderEnabled: false })).toBe(false);
    expect(CYANOTYPE_SCHEMA.borderRoughness?.visibleWhen?.({ borderEnabled: true })).toBe(true);

    expect(CYANOTYPE_SCHEMA.backgroundStrip?.visibleWhen?.({ mode: 'segmented' })).toBe(false);
    expect(CYANOTYPE_SCHEMA.backgroundStrip?.visibleWhen?.({ mode: 'positive' })).toBe(true);
    expect(CYANOTYPE_SCHEMA.backgroundStrip?.visibleWhen?.({ mode: 'photogram' })).toBe(true);
  });
});
