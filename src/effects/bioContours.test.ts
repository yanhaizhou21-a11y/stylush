import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  BIO_CONTOURS_DEFAULTS,
  BIO_CONTOURS_PRESETS,
  BIO_CONTOURS_SCHEMA,
  bioContoursEffect,
  buildBioContoursUniforms,
} from './bioContours';

describe('bioContours', () => {
  it('validates defaults strictly against schema', () => {
    expect(validateParamDefaults(BIO_CONTOURS_SCHEMA, BIO_CONTOURS_DEFAULTS)).toEqual(
      BIO_CONTOURS_DEFAULTS,
    );
    expect(bioContoursEffect.scanAlgorithm).toBe('structure');
  });

  it('clamps shader uniforms and maps palettes deterministically', () => {
    const uniforms = buildBioContoursUniforms(
      {
        ...BIO_CONTOURS_DEFAULTS,
        contourLevels: 99,
        lineWidth: 10,
        rimGlow: 140,
        palette: 'agate',
        washDepth: -20,
        paperGrain: 50,
        mix: 80,
      },
      1234,
    );

    expect(uniforms.u_levels).toBe(40);
    expect(uniforms.u_lineWidth).toBe(3.5);
    expect(uniforms.u_rimGlow).toBe(1);
    expect(uniforms.u_palette).toBe(2);
    expect(uniforms.u_washDepth).toBe(0);
    expect(uniforms.u_grain).toBe(0.5);
    expect(uniforms.u_mix).toBe(0.8);
  });

  it('sanitizes all 5 presets cleanly against schema', () => {
    expect(BIO_CONTOURS_PRESETS).toHaveLength(5);
    for (const preset of BIO_CONTOURS_PRESETS) {
      const sanitized = sanitizeParams(BIO_CONTOURS_SCHEMA, BIO_CONTOURS_DEFAULTS, preset.params);
      for (const [k, v] of Object.entries(preset.params)) {
        expect(sanitized[k as keyof typeof sanitized]).toEqual(v);
      }
    }
  });
});
