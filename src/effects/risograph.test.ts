import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  buildRisographUniforms,
  RISOGRAPH_DEFAULTS,
  RISOGRAPH_PRESETS,
  RISOGRAPH_SCHEMA,
  type RisographParams,
} from './risograph';

describe('risograph effect', () => {
  it('validates RISOGRAPH_DEFAULTS against RISOGRAPH_SCHEMA', () => {
    const validated = validateParamDefaults(RISOGRAPH_SCHEMA, RISOGRAPH_DEFAULTS);
    expect(validated).toEqual(RISOGRAPH_DEFAULTS);
  });

  it('sanitizes and clamps out-of-range parameters to slider steps', () => {
    const sanitized = sanitizeParams(RISOGRAPH_SCHEMA, RISOGRAPH_DEFAULTS, {
      useInk3: 'true',
      ink3: '#00a95c',
      screenType: 'halftone',
      screenScale: 4.3,
      separation: 'chroma',
      misregX: 40,
      misregY: -30,
      grain: 110,
      contrast: 123,
      inkBalance: 5,
      inkDensity: 117,
      paperTexture: 82,
    });

    expect(sanitized.useInk3).toBe(true);
    expect(sanitized.ink3).toBe('#00a95c');
    expect(sanitized.screenType).toBe('halftone');
    expect(sanitized.screenScale).toBe(4.5);
    expect(sanitized.separation).toBe('chroma');
    expect(sanitized.misregX).toBe(24);
    expect(sanitized.misregY).toBe(-24);
    expect(sanitized.grain).toBe(100);
    expect(sanitized.contrast).toBe(125);
    expect(sanitized.inkBalance).toBe(10);
    expect(sanitized.inkDensity).toBe(115);
    expect(sanitized.paperTexture).toBe(80);
  });

  it('applies visibleWhen predicates for ink3 and screenScale', () => {
    expect(RISOGRAPH_SCHEMA.ink3?.visibleWhen?.({ useInk3: false })).toBe(false);
    expect(RISOGRAPH_SCHEMA.ink3?.visibleWhen?.({ useInk3: true })).toBe(true);

    expect(RISOGRAPH_SCHEMA.screenScale?.visibleWhen?.({ screenType: 'grain' })).toBe(false);
    expect(RISOGRAPH_SCHEMA.screenScale?.visibleWhen?.({ screenType: 'halftone' })).toBe(true);
    expect(RISOGRAPH_SCHEMA.screenScale?.visibleWhen?.({ screenType: 'stochastic' })).toBe(true);
  });

  it('maps params and screen/separation indices into WebGL2 uniforms accurately', () => {
    const params: RisographParams = {
      ink1: '#ff0000',
      ink2: '#00ff00',
      useInk3: true,
      ink3: '#0000ff',
      paperColor: '#ffffff',
      separation: 'chroma',
      screenType: 'halftone',
      screenScale: 4.5,
      misregX: 8,
      misregY: -6,
      grain: 40,
      contrast: 140,
      inkBalance: 60,
      inkDensity: 110,
      paperTexture: 50,
    };

    const uniforms = buildRisographUniforms(params, 123.5);

    expect(uniforms.u_ink1).toEqual([1, 0, 0]);
    expect(uniforms.u_ink2).toEqual([0, 1, 0]);
    expect(uniforms.u_ink3).toEqual([0, 0, 1]);
    expect(uniforms.u_useInk3).toBe(1);
    expect(uniforms.u_paper).toEqual([1, 1, 1]);
    expect(uniforms.u_misreg).toEqual([8, -6]);
    expect(uniforms.u_grain).toBeCloseTo(0.4, 6);
    expect(uniforms.u_contrast).toBeCloseTo(1.4, 6);
    expect(uniforms.u_balance).toBeCloseTo(0.6, 6);
    expect(uniforms.u_screenType).toBe(1);
    expect(uniforms.u_screenScale).toBe(4.5);
    expect(uniforms.u_separation).toBe(1);
    expect(uniforms.u_inkDensity).toBeCloseTo(1.1, 6);
    expect(uniforms.u_paperTexture).toBeCloseTo(0.5, 6);
    expect(uniforms.u_seed).toBe(123.5);

    expect(
      buildRisographUniforms({
        ...params,
        useInk3: false,
        screenType: 'grain',
        separation: 'tonal',
      }),
    ).toMatchObject({
      u_useInk3: 0,
      u_screenType: 0,
      u_separation: 0,
    });

    expect(
      buildRisographUniforms({
        ...params,
        screenType: 'stochastic',
        separation: 'splitRgb',
      }),
    ).toMatchObject({
      u_screenType: 2,
      u_separation: 2,
    });
  });

  it('provides all 6 curated presets with valid schema params', () => {
    expect(RISOGRAPH_PRESETS.map((p) => p.id)).toEqual([
      'pinkBlue',
      'threeDrumZine',
      'halftoneRisograph',
      'redBlack',
      'tealSunflower',
      'greenOrange',
    ]);

    for (const preset of RISOGRAPH_PRESETS) {
      const merged = sanitizeParams(RISOGRAPH_SCHEMA, RISOGRAPH_DEFAULTS, preset.params);
      for (const [key, value] of Object.entries(preset.params)) {
        expect(merged[key as keyof RisographParams]).toEqual(value);
      }
    }
  });
});
