import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  AURA_GRADIENT_DEFAULTS,
  AURA_GRADIENT_PRESETS,
  AURA_GRADIENT_SCHEMA,
  buildAuraUniforms,
  type AuraBlendMode,
  type AuraLayout,
} from './auraGradient';

describe('auraGradient', () => {
  it('validates defaults strictly against schema steps', () => {
    const validated = validateParamDefaults(AURA_GRADIENT_SCHEMA, AURA_GRADIENT_DEFAULTS);
    expect(validated).toEqual(AURA_GRADIENT_DEFAULTS);
  });

  it('maps layout options to expected shader indices', () => {
    const expected: Record<AuraLayout, number> = {
      orbs: 0,
      mesh: 1,
      halo: 2,
      beam: 3,
    };

    for (const [layout, index] of Object.entries(expected) as Array<[AuraLayout, number]>) {
      const uniforms = buildAuraUniforms({ ...AURA_GRADIENT_DEFAULTS, layout });
      expect(uniforms.u_layout).toBe(index);
    }
  });

  it('maps blendMode options to expected shader indices', () => {
    const expected: Record<AuraBlendMode, number> = {
      screen: 0,
      overlay: 1,
      softLight: 2,
      normal: 3,
      multiply: 4,
    };

    for (const [blendMode, index] of Object.entries(expected) as Array<[AuraBlendMode, number]>) {
      const uniforms = buildAuraUniforms({ ...AURA_GRADIENT_DEFAULTS, blendMode });
      expect(uniforms.u_blendMode).toBe(index);
    }
  });

  it('converts angle in degrees to radians and normalizes percentage uniforms', () => {
    const u0 = buildAuraUniforms({ ...AURA_GRADIENT_DEFAULTS, angle: 0 });
    const u90 = buildAuraUniforms({ ...AURA_GRADIENT_DEFAULTS, angle: 90 });
    const u180 = buildAuraUniforms({ ...AURA_GRADIENT_DEFAULTS, angle: 180 });
    const u360 = buildAuraUniforms({ ...AURA_GRADIENT_DEFAULTS, angle: 360 });

    expect(u0.u_angleRad).toBeCloseTo(0, 6);
    expect(u90.u_angleRad).toBeCloseTo(Math.PI / 2, 6);
    expect(u180.u_angleRad).toBeCloseTo(Math.PI, 6);
    expect(u360.u_angleRad).toBeCloseTo(Math.PI * 2, 6);

    const custom = buildAuraUniforms(
      {
        ...AURA_GRADIENT_DEFAULTS,
        centerX: 25,
        centerY: 75,
        vibrance: 140,
        softness: 80,
      },
      [0.25, 0.75],
    );

    expect(custom.u_centerX).toBeCloseTo(0.25, 6);
    expect(custom.u_centerY).toBeCloseTo(0.75, 6);
    expect(custom.u_vibrance).toBeCloseTo(1.4, 6);
    expect(custom.u_softness).toBeCloseTo(0.8, 6);
    expect(custom.u_seedOffset).toEqual([0.25, 0.75]);
  });

  it('defines all 6 presets with step-aligned valid params', () => {
    expect(AURA_GRADIENT_PRESETS.map((p) => p.id)).toEqual([
      'vapor-aura',
      'subject-halo',
      'prism-beam',
      'acid-mesh',
      'thermal-mist',
      'noir-halo',
    ]);

    for (const preset of AURA_GRADIENT_PRESETS) {
      const merged = { ...AURA_GRADIENT_DEFAULTS, ...preset.params };
      const sanitized = sanitizeParams(AURA_GRADIENT_SCHEMA, AURA_GRADIENT_DEFAULTS, preset.params);
      expect(sanitized).toEqual(merged);
    }
  });
});
