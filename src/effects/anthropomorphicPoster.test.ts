import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import { createRNG } from '../core/rng';
import {
  ANTHROPOMORPHIC_POSTER_DEFAULTS,
  ANTHROPOMORPHIC_POSTER_PRESETS,
  ANTHROPOMORPHIC_POSTER_SCHEMA,
  computeSerpentineRibbonPath,
  computeVerticalTypePositions,
  generateMotifPlacements,
} from './anthropomorphicPoster';

describe('Anthropomorphic schema, defaults, and presets', () => {
  it('validates ANTHROPOMORPHIC_POSTER_DEFAULTS against schema', () => {
    const validated = validateParamDefaults(
      ANTHROPOMORPHIC_POSTER_SCHEMA,
      ANTHROPOMORPHIC_POSTER_DEFAULTS,
    );
    expect(validated).toEqual(ANTHROPOMORPHIC_POSTER_DEFAULTS);
  });

  it('includes all 6 presets and validates each cleanly without em dashes', () => {
    expect(ANTHROPOMORPHIC_POSTER_PRESETS.map((p) => p.id)).toEqual([
      'disco-mood',
      'serpentine-festival',
      'walking-photo',
      'riso-mascot',
      'midnight-starburst',
      'terracotta-folk',
    ]);

    for (const preset of ANTHROPOMORPHIC_POSTER_PRESETS) {
      expect(preset.label).not.toContain('—');
      expect(preset.subtitle).not.toContain('—');
      const merged = { ...ANTHROPOMORPHIC_POSTER_DEFAULTS, ...preset.params };
      const sanitized = sanitizeParams(
        ANTHROPOMORPHIC_POSTER_SCHEMA,
        ANTHROPOMORPHIC_POSTER_DEFAULTS,
        merged,
      );
      expect(sanitized).toEqual(merged);
    }
  });

  it('enforces visibleWhen predicates for conditional controls', () => {
    expect(ANTHROPOMORPHIC_POSTER_SCHEMA.paperColor?.visibleWhen?.({ surfaceMode: 'poster' })).toBe(
      true,
    );
    expect(
      ANTHROPOMORPHIC_POSTER_SCHEMA.paperColor?.visibleWhen?.({ surfaceMode: 'overlay' }),
    ).toBe(false);

    expect(
      ANTHROPOMORPHIC_POSTER_SCHEMA.stripeCount?.visibleWhen?.({ patternStyle: 'tiger-stripes' }),
    ).toBe(true);
    expect(
      ANTHROPOMORPHIC_POSTER_SCHEMA.stripeCount?.visibleWhen?.({ patternStyle: 'solid' }),
    ).toBe(false);

    expect(ANTHROPOMORPHIC_POSTER_SCHEMA.headline?.visibleWhen?.({ showHeadline: true })).toBe(
      true,
    );
    expect(ANTHROPOMORPHIC_POSTER_SCHEMA.headline?.visibleWhen?.({ showHeadline: false })).toBe(
      false,
    );

    expect(ANTHROPOMORPHIC_POSTER_SCHEMA.colophonLeft?.visibleWhen?.({ showColophon: true })).toBe(
      true,
    );
    expect(
      ANTHROPOMORPHIC_POSTER_SCHEMA.colophonLeft?.visibleWhen?.({ showColophon: false }),
    ).toBe(false);
  });
});

describe('Anthropomorphic layout helpers', () => {
  it('computes serpentine ribbon spine points within poster bounds', () => {
    const pts = computeSerpentineRibbonPath(900, 1200, 28, 100);
    expect(pts).toHaveLength(7);
    for (const pt of pts) {
      expect(pt.x).toBeGreaterThanOrEqual(28);
      expect(pt.x).toBeLessThanOrEqual(900 - 28);
      expect(pt.y).toBeGreaterThanOrEqual(28);
      expect(pt.y).toBeLessThanOrEqual(1200 - 28);
      expect(pt.w).toBeGreaterThan(0);
    }
  });

  it('computes evenly spaced vertical edge glyphs', () => {
    const glyphs = computeVerticalTypePositions('MOOD', 820, 300, 600, 88);
    expect(glyphs.map((g) => g.char)).toEqual(['M', 'O', 'O', 'D']);
    expect(glyphs[0].y).toBe(300);
    expect(glyphs[3].y).toBe(600);
    expect(glyphs[1].y).toBe(400);
  });

  it('generates deterministic motif placements within margins', () => {
    const a = generateMotifPlacements(900, 1200, 28, 6, createRNG(4091));
    const b = generateMotifPlacements(900, 1200, 28, 6, createRNG(4091));
    expect(a).toEqual(b);
    expect(a).toHaveLength(6);
    for (const m of a) {
      expect(m.x).toBeGreaterThanOrEqual(28);
      expect(m.x).toBeLessThanOrEqual(900 - 28);
      expect(m.y).toBeGreaterThanOrEqual(28);
      expect(m.y).toBeLessThanOrEqual(1200 - 28);
    }
  });
});
