import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  buildDuotoneUniforms,
  DUOTONE_DEFAULTS,
  DUOTONE_PRESETS,
  DUOTONE_SCHEMA,
  type DuotoneChannelFilter,
  type DuotoneCurveMode,
  type DuotoneParams,
} from './duotone';

describe('duotone effect', () => {
  it('passes validateParamDefaults with step-aligned defaults', () => {
    const validated = validateParamDefaults(DUOTONE_SCHEMA, DUOTONE_DEFAULTS);
    expect(validated).toEqual(DUOTONE_DEFAULTS);
  });

  it('maps defaults to expected WebGL2 uniforms', () => {
    const uniforms = buildDuotoneUniforms(DUOTONE_DEFAULTS);

    expect(uniforms.u_useMid).toBe(0);
    expect(uniforms.u_midPos).toBeCloseTo(0.5);
    expect(uniforms.u_channelFilter).toBe(0);
    expect(uniforms.u_curveMode).toBe(1);
    expect(uniforms.u_gamma).toBe(1);
    expect(uniforms.u_contrast).toBeCloseTo(1.15);
    expect(uniforms.u_posterize).toBe(0);
    expect(uniforms.u_dither).toBeCloseTo(0.15);
    expect(uniforms.u_invert).toBe(0);
    expect(uniforms.u_mix).toBeCloseTo(1);
    expect(uniforms.u_shadow).toEqual([30 / 255, 27 / 255, 75 / 255]);
    expect(uniforms.u_mid).toEqual([2 / 255, 132 / 255, 199 / 255]);
    expect(uniforms.u_highlight).toEqual([254 / 255, 243 / 255, 199 / 255]);
  });

  it('maps channelFilter options to expected shader indices', () => {
    const expected: Record<DuotoneChannelFilter, number> = {
      luma: 0,
      red: 1,
      green: 2,
      blue: 3,
    };

    for (const [channelFilter, index] of Object.entries(expected)) {
      const uniforms = buildDuotoneUniforms({
        ...DUOTONE_DEFAULTS,
        channelFilter: channelFilter as DuotoneChannelFilter,
      });
      expect(uniforms.u_channelFilter).toBe(index);
    }
  });

  it('maps curveMode options to expected shader indices', () => {
    const expected: Record<DuotoneCurveMode, number> = {
      linear: 0,
      smooth: 1,
      solarize: 2,
    };

    for (const [curveMode, index] of Object.entries(expected)) {
      const uniforms = buildDuotoneUniforms({
        ...DUOTONE_DEFAULTS,
        curveMode: curveMode as DuotoneCurveMode,
      });
      expect(uniforms.u_curveMode).toBe(index);
    }
  });

  it('clamps midPosition, gamma, and dither uniforms safely', () => {
    const low = buildDuotoneUniforms({
      ...DUOTONE_DEFAULTS,
      useMidtone: true,
      midPosition: 5,
      gamma: 0,
      dither: -10,
      invert: true,
      posterize: 6,
      mix: 50,
    });

    expect(low.u_useMid).toBe(1);
    expect(low.u_midPos).toBe(0.2);
    expect(low.u_gamma).toBe(0.1);
    expect(low.u_dither).toBe(0);
    expect(low.u_invert).toBe(1);
    expect(low.u_posterize).toBe(6);
    expect(low.u_mix).toBeCloseTo(0.5);

    const high = buildDuotoneUniforms({
      ...DUOTONE_DEFAULTS,
      midPosition: 95,
      dither: 150,
    });

    expect(high.u_midPos).toBe(0.8);
    expect(high.u_dither).toBe(1);
  });

  it('exposes all 6 presets with valid sanitized parameters', () => {
    expect(DUOTONE_PRESETS.map((p) => p.id)).toEqual([
      'cobaltCream',
      'vermilionNight',
      'solarizeChrome',
      'acidEditorial',
      'redFilterNoir',
      'blueprint',
    ]);

    for (const preset of DUOTONE_PRESETS) {
      const merged = sanitizeParams<DuotoneParams>(
        DUOTONE_SCHEMA,
        DUOTONE_DEFAULTS,
        preset.params,
      );
      for (const [key, value] of Object.entries(preset.params)) {
        expect(merged[key as keyof DuotoneParams]).toEqual(value);
      }
    }
  });

  it('shows midColor and midPosition only when useMidtone is enabled', () => {
    expect(DUOTONE_SCHEMA.midColor?.visibleWhen?.({ useMidtone: false })).toBe(false);
    expect(DUOTONE_SCHEMA.midColor?.visibleWhen?.({ useMidtone: true })).toBe(true);
    expect(DUOTONE_SCHEMA.midPosition?.visibleWhen?.({ useMidtone: false })).toBe(false);
    expect(DUOTONE_SCHEMA.midPosition?.visibleWhen?.({ useMidtone: true })).toBe(true);
  });
});
