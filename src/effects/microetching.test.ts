import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  buildMicroetchingUniforms,
  getMicroetchingTraceCacheKey,
  MICROETCHING_DEFAULTS,
  MICROETCHING_PRESETS,
  MICROETCHING_SCHEMA,
  microetchingEffect,
} from './microetching';

describe('microetching', () => {
  it('validates defaults strictly against schema', () => {
    expect(validateParamDefaults(MICROETCHING_SCHEMA, MICROETCHING_DEFAULTS)).toEqual(
      MICROETCHING_DEFAULTS,
    );
    expect(microetchingEffect.scanAlgorithm).toBe('structure');
  });

  it('keeps trace cache key stable across lighting-only changes', () => {
    const baseKey = getMicroetchingTraceCacheKey(
      900,
      1200,
      900,
      1200,
      'procedural',
      MICROETCHING_DEFAULTS,
      'seed1',
    );
    const rotatedLightKey = getMicroetchingTraceCacheKey(
      900,
      1200,
      900,
      1200,
      'procedural',
      { ...MICROETCHING_DEFAULTS, lightAngle: 185, metallicFinish: 'goldLeaf', glow: 80 },
      'seed1',
    );
    const densityChangedKey = getMicroetchingTraceCacheKey(
      900,
      1200,
      900,
      1200,
      'procedural',
      { ...MICROETCHING_DEFAULTS, fiberDensity: 7000 },
      'seed1',
    );

    expect(rotatedLightKey).toBe(baseKey);
    expect(densityChangedKey).not.toBe(baseKey);
  });

  it('clamps uniforms and converts lightAngle to radians', () => {
    const u = buildMicroetchingUniforms({
      ...MICROETCHING_DEFAULTS,
      lightAngle: 180,
      specularSheen: 140,
      metallicFinish: 'silverpoint',
      plateGrid: -10,
      glow: 50,
      mix: 90,
    });

    expect(u.u_lightRad).toBeCloseTo(Math.PI, 5);
    expect(u.u_sheen).toBe(1);
    expect(u.u_finish).toBe(2);
    expect(u.u_plateGrid).toBe(0);
    expect(u.u_glow).toBe(0.5);
    expect(u.u_mix).toBe(0.9);
  });

  it('validates all 5 presets against schema', () => {
    expect(MICROETCHING_PRESETS).toHaveLength(5);
    for (const preset of MICROETCHING_PRESETS) {
      const sanitized = sanitizeParams(MICROETCHING_SCHEMA, MICROETCHING_DEFAULTS, preset.params);
      for (const [k, v] of Object.entries(preset.params)) {
        expect(sanitized[k as keyof typeof sanitized]).toEqual(v);
      }
    }
  });
});
