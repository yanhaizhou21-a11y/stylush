import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  buildGildedNocturneUniforms,
  GILDED_NOCTURNE_DEFAULTS,
  GILDED_NOCTURNE_PRESETS,
  GILDED_NOCTURNE_SCHEMA,
  gildedNocturneEffect,
} from './gildedNocturne';

describe('gildedNocturne', () => {
  it('validates defaults strictly against schema', () => {
    expect(validateParamDefaults(GILDED_NOCTURNE_SCHEMA, GILDED_NOCTURNE_DEFAULTS)).toEqual(
      GILDED_NOCTURNE_DEFAULTS,
    );
    expect(gildedNocturneEffect.scanAlgorithm).toBe('structure');
  });

  it('clamps shader uniforms and maps palettes/vortex modes', () => {
    const u = buildGildedNocturneUniforms(
      {
        ...GILDED_NOCTURNE_DEFAULTS,
        palette: 'vermilionMyth',
        painterlySimplify: 9,
        goldLineDensity: 120,
        goldLineWidth: 0.1,
        vortexFrame: 'eclipse',
        gouacheGrain: -10,
        mix: 75,
      },
      4091,
    );

    expect(u.u_palette).toBe(2);
    expect(u.u_kuwaharaRadius).toBe(6);
    expect(u.u_goldDensity).toBe(1);
    expect(u.u_lineWidth).toBe(0.5);
    expect(u.u_vortexMode).toBe(2);
    expect(u.u_grain).toBe(0);
    expect(u.u_mix).toBe(0.75);
  });

  it('validates all 5 presets cleanly against schema', () => {
    expect(GILDED_NOCTURNE_PRESETS).toHaveLength(5);
    for (const preset of GILDED_NOCTURNE_PRESETS) {
      const sanitized = sanitizeParams(
        GILDED_NOCTURNE_SCHEMA,
        GILDED_NOCTURNE_DEFAULTS,
        preset.params,
      );
      for (const [k, v] of Object.entries(preset.params)) {
        expect(sanitized[k as keyof typeof sanitized]).toEqual(v);
      }
    }
  });
});
