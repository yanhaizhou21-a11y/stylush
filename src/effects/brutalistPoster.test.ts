import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import { createRNG } from '../core/rng';
import {
  BRUTALIST_POSTER_DEFAULTS,
  BRUTALIST_POSTER_PRESETS,
  BRUTALIST_POSTER_SCHEMA,
  generateBarcodeBars,
  generateBrutalistCards,
  generateStarburstPoints,
} from './brutalistPoster';

describe('Neo-Brutalism schema, defaults, and presets', () => {
  it('validates BRUTALIST_POSTER_DEFAULTS against BRUTALIST_POSTER_SCHEMA', () => {
    const validated = validateParamDefaults(
      BRUTALIST_POSTER_SCHEMA,
      BRUTALIST_POSTER_DEFAULTS,
    );
    expect(validated).toEqual(BRUTALIST_POSTER_DEFAULTS);
  });

  it('includes all 6 presets and validates them cleanly without em dashes', () => {
    expect(BRUTALIST_POSTER_PRESETS.map((p) => p.id)).toEqual([
      'raw-zine',
      'acid-rave',
      'concrete-spec',
      'warning-label',
      'mono-manifesto',
      'neo-web99',
    ]);

    for (const preset of BRUTALIST_POSTER_PRESETS) {
      expect(preset.label).not.toContain('—');
      expect(preset.subtitle).not.toContain('—');
      const merged = { ...BRUTALIST_POSTER_DEFAULTS, ...preset.params };
      const sanitized = sanitizeParams(
        BRUTALIST_POSTER_SCHEMA,
        BRUTALIST_POSTER_DEFAULTS,
        merged,
      );
      expect(sanitized).toEqual(merged);
    }
  });

  it('enforces visibleWhen predicates for conditional controls', () => {
    expect(BRUTALIST_POSTER_SCHEMA.paperColor?.visibleWhen?.({ surfaceMode: 'framed' })).toBe(true);
    expect(BRUTALIST_POSTER_SCHEMA.paperColor?.visibleWhen?.({ surfaceMode: 'overlay' })).toBe(
      false,
    );

    expect(BRUTALIST_POSTER_SCHEMA.photoTreatment?.visibleWhen?.({ surfaceMode: 'framed' })).toBe(
      true,
    );
    expect(BRUTALIST_POSTER_SCHEMA.photoTreatment?.visibleWhen?.({ surfaceMode: 'poster' })).toBe(
      false,
    );

    expect(BRUTALIST_POSTER_SCHEMA.headline?.visibleWhen?.({ showHeadline: true })).toBe(true);
    expect(BRUTALIST_POSTER_SCHEMA.headline?.visibleWhen?.({ showHeadline: false })).toBe(false);

    expect(BRUTALIST_POSTER_SCHEMA.tapeStyle?.visibleWhen?.({ showHazardTape: true })).toBe(true);
    expect(BRUTALIST_POSTER_SCHEMA.tapeStyle?.visibleWhen?.({ showHazardTape: false })).toBe(false);

    expect(BRUTALIST_POSTER_SCHEMA.stampText?.visibleWhen?.({ showStamps: true })).toBe(true);
    expect(BRUTALIST_POSTER_SCHEMA.stampText?.visibleWhen?.({ showStamps: false })).toBe(false);

    expect(BRUTALIST_POSTER_SCHEMA.gridDensity?.visibleWhen?.({ showGrid: true })).toBe(true);
    expect(BRUTALIST_POSTER_SCHEMA.gridDensity?.visibleWhen?.({ showGrid: false })).toBe(false);
  });
});

describe('Neo-Brutalism geometry helpers', () => {
  it('generates deterministic bounded brutalist card rects', () => {
    const a = generateBrutalistCards(900, 1200, 28, 3, 'web99', createRNG(4091));
    const b = generateBrutalistCards(900, 1200, 28, 3, 'web99', createRNG(4091));
    expect(a).toEqual(b);
    expect(a).toHaveLength(3);
    expect(a[0].hasWindowBar).toBe(true);
    for (const card of a) {
      expect(card.x).toBeGreaterThanOrEqual(28);
      expect(card.x + card.w).toBeLessThanOrEqual(900 - 28);
      expect(card.y + card.h).toBeLessThanOrEqual(1200 - 28);
    }
  });

  it('generates deterministic barcode bars and starburst polygon vertices', () => {
    const barsA = generateBarcodeBars('RAW // 01', 28, createRNG(1234));
    const barsB = generateBarcodeBars('RAW // 01', 28, createRNG(1234));
    expect(barsA).toEqual(barsB);
    expect(barsA).toHaveLength(28);

    const pts = generateStarburstPoints(100, 100, 50, 30, 12);
    expect(pts).toHaveLength(24);
  });
});
