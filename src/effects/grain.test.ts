import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  buildGrainUniforms,
  GRAIN_DEFAULTS,
  GRAIN_PRESETS,
  GRAIN_SCHEMA,
  grainEffect,
  stockToIndex,
} from './grain';

describe('grainEffect', () => {
  it('validates GRAIN_DEFAULTS against GRAIN_SCHEMA without snapping drift', () => {
    const validated = validateParamDefaults(GRAIN_SCHEMA, GRAIN_DEFAULTS);
    expect(validated).toEqual(GRAIN_DEFAULTS);
  });

  it('keeps backward-compatible param keys and includes new analog params', () => {
    const keys = Object.keys(GRAIN_DEFAULTS);
    expect(keys).toEqual(
      expect.arrayContaining([
        'intensity',
        'grainSize',
        'paperStrength',
        'monochrome',
        'vignette',
        'warmth',
        'stock',
        'fade',
        'halation',
        'shadowGrain',
        'dust',
      ]),
    );
    expect(grainEffect.id).toBe('grain');
  });

  it('maps paper stocks to expected shader indices', () => {
    expect(stockToIndex('cotton')).toBe(0);
    expect(stockToIndex('laid')).toBe(1);
    expect(stockToIndex('newsprint')).toBe(2);
    expect(stockToIndex('canvas')).toBe(3);
  });

  it('builds normalized uniforms from GrainParams and seed', () => {
    const uniforms = buildGrainUniforms(
      {
        intensity: 50,
        grainSize: 2.25,
        paperStrength: 40,
        monochrome: false,
        vignette: 30,
        warmth: -20,
        stock: 'canvas',
        fade: 16,
        halation: 75,
        shadowGrain: 85,
        dust: 25,
      },
      420.5,
    );

    expect(uniforms).toEqual({
      u_intensity: 0.5,
      u_grainSize: 2.25,
      u_paper: 0.4,
      u_mono: 0,
      u_vignette: 0.3,
      u_warmth: -0.2,
      u_stock: 3,
      u_fade: 0.16,
      u_halation: 0.75,
      u_shadowGrain: 0.85,
      u_dust: 0.25,
      u_seed: 420.5,
    });
  });

  it('provides all 6 presets with step-aligned valid parameters', () => {
    expect(GRAIN_PRESETS.map((p) => p.id)).toEqual([
      'film35mm',
      'cinestillHalation',
      'heavyCotton',
      'laidStationery',
      'warmEditorial',
      'highIso',
    ]);

    for (const preset of GRAIN_PRESETS) {
      const merged = { ...GRAIN_DEFAULTS, ...preset.params };
      const sanitized = sanitizeParams(GRAIN_SCHEMA, GRAIN_DEFAULTS, preset.params);
      expect(sanitized).toEqual(merged);
    }
  });
});
