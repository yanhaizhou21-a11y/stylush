import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import { createRNG } from '../core/rng';
import {
  ACID_GRAPHICS_DEFAULTS,
  ACID_GRAPHICS_PRESETS,
  ACID_GRAPHICS_SCHEMA,
  generateAcidSigils,
  generateWireframeMeridians,
} from './acidGraphics';

describe('Acid Graphics schema, defaults, and presets', () => {
  it('validates ACID_GRAPHICS_DEFAULTS against ACID_GRAPHICS_SCHEMA', () => {
    expect(validateParamDefaults(ACID_GRAPHICS_SCHEMA, ACID_GRAPHICS_DEFAULTS)).toEqual(
      ACID_GRAPHICS_DEFAULTS,
    );
  });

  it('includes all 6 presets and validates each cleanly without em dashes', () => {
    expect(ACID_GRAPHICS_PRESETS.map((p) => p.id)).toEqual([
      'toxic-rave',
      'ultraviolet-club',
      'cyber-chrome',
      'infrared-flyer',
      'wireframe-void',
      'overlay-acid',
    ]);

    for (const preset of ACID_GRAPHICS_PRESETS) {
      expect(preset.label).not.toContain('—');
      expect(preset.subtitle).not.toContain('—');
      const merged = { ...ACID_GRAPHICS_DEFAULTS, ...preset.params };
      expect(sanitizeParams(ACID_GRAPHICS_SCHEMA, ACID_GRAPHICS_DEFAULTS, merged)).toEqual(merged);
    }
  });

  it('enforces visibleWhen predicates', () => {
    expect(ACID_GRAPHICS_SCHEMA.photoInvert?.visibleWhen?.({ surfaceMode: 'windowed' })).toBe(
      true,
    );
    expect(ACID_GRAPHICS_SCHEMA.photoInvert?.visibleWhen?.({ surfaceMode: 'rave-poster' })).toBe(
      false,
    );

    expect(ACID_GRAPHICS_SCHEMA.sigilCount?.visibleWhen?.({ sigilStyle: 'spiky-star' })).toBe(true);
    expect(ACID_GRAPHICS_SCHEMA.sigilCount?.visibleWhen?.({ sigilStyle: 'none' })).toBe(false);

    expect(ACID_GRAPHICS_SCHEMA.globeScale?.visibleWhen?.({ showWireframeGlobe: true })).toBe(true);
    expect(ACID_GRAPHICS_SCHEMA.globeScale?.visibleWhen?.({ showWireframeGlobe: false })).toBe(
      false,
    );
  });
});

describe('Acid Graphics geometry helpers', () => {
  it('generates deterministic sigils within poster margins', () => {
    const a = generateAcidSigils(900, 1200, 28, 5, createRNG(4091));
    const b = generateAcidSigils(900, 1200, 28, 5, createRNG(4091));
    expect(a).toEqual(b);
    expect(a).toHaveLength(5);
    for (const s of a) {
      expect(s.x).toBeGreaterThanOrEqual(28);
      expect(s.x).toBeLessThanOrEqual(900 - 28);
      expect(s.spikes).toBeGreaterThanOrEqual(8);
    }
  });

  it('generates meridian ellipses and latitude chords for wireframe globe', () => {
    const specs = generateWireframeMeridians(450, 400, 120, 4, 5);
    expect(specs).toHaveLength(9);
    expect(specs.slice(0, 4).every((s) => s.latY === null && s.rx > 0)).toBe(true);
    expect(specs.slice(4).every((s) => s.latY !== null && s.latRx > 0)).toBe(true);
  });
});
