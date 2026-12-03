import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import { createRNG } from '../core/rng';
import {
  computeGridTracks,
  generatePolyominoModules,
  pickContrastInk,
  SWISS_GRID_DEFAULTS,
  SWISS_GRID_PRESETS,
  SWISS_GRID_SCHEMA,
  wrapTextLines,
  type SwissGridRhythm,
} from './swissGrid';

describe('Swiss Grid schema, defaults, and presets', () => {
  it('validates SWISS_GRID_DEFAULTS against SWISS_GRID_SCHEMA without drift', () => {
    const validated = validateParamDefaults(SWISS_GRID_SCHEMA, SWISS_GRID_DEFAULTS);
    expect(validated).toEqual(SWISS_GRID_DEFAULTS);
  });

  it('includes all 6 curated presets and validates each cleanly without em dashes', () => {
    expect(SWISS_GRID_PRESETS.map((p) => p.id)).toEqual([
      'helvetica-zurich',
      'windowed-editorial',
      'bauhaus-dessau',
      'zurich-night',
      'photo-overlay-red',
      'clean-blueprint',
    ]);

    for (const preset of SWISS_GRID_PRESETS) {
      expect(preset.label).not.toContain('—');
      expect(preset.subtitle).not.toContain('—');
      const merged = { ...SWISS_GRID_DEFAULTS, ...preset.params };
      const sanitized = sanitizeParams(SWISS_GRID_SCHEMA, SWISS_GRID_DEFAULTS, merged);
      expect(sanitized).toEqual(merged);
    }
  });

  it('enforces visibleWhen predicates for conditional Swiss Grid controls', () => {
    expect(SWISS_GRID_SCHEMA.paperColor?.visibleWhen?.({ surfaceMode: 'poster' })).toBe(true);
    expect(SWISS_GRID_SCHEMA.paperColor?.visibleWhen?.({ surfaceMode: 'overlay' })).toBe(false);

    expect(SWISS_GRID_SCHEMA.imageTintOpacity?.visibleWhen?.({ surfaceMode: 'tinted' })).toBe(true);
    expect(SWISS_GRID_SCHEMA.imageTintOpacity?.visibleWhen?.({ surfaceMode: 'windowed' })).toBe(false);

    expect(SWISS_GRID_SCHEMA.photoCells?.visibleWhen?.({ surfaceMode: 'windowed' })).toBe(true);
    expect(SWISS_GRID_SCHEMA.photoCells?.visibleWhen?.({ surfaceMode: 'poster' })).toBe(false);

    expect(SWISS_GRID_SCHEMA.blockShape?.visibleWhen?.({ blocks: 3 })).toBe(true);
    expect(SWISS_GRID_SCHEMA.blockShape?.visibleWhen?.({ blocks: 0 })).toBe(false);

    expect(
      SWISS_GRID_SCHEMA.secondaryColor?.visibleWhen?.({ blocks: 3, useSecondaryAccent: true }),
    ).toBe(true);
    expect(
      SWISS_GRID_SCHEMA.secondaryColor?.visibleWhen?.({ blocks: 3, useSecondaryAccent: false }),
    ).toBe(false);

    expect(SWISS_GRID_SCHEMA.headline?.visibleWhen?.({ showHeadline: true })).toBe(true);
    expect(SWISS_GRID_SCHEMA.headline?.visibleWhen?.({ showHeadline: false })).toBe(false);

    expect(SWISS_GRID_SCHEMA.bodyCopy?.visibleWhen?.({ showBodyCopy: true })).toBe(true);
    expect(SWISS_GRID_SCHEMA.bodyCopy?.visibleWhen?.({ showBodyCopy: false })).toBe(false);

    expect(SWISS_GRID_SCHEMA.guideColor?.visibleWhen?.({ guideStyle: 'hairline' })).toBe(true);
    expect(SWISS_GRID_SCHEMA.guideColor?.visibleWhen?.({ guideStyle: 'none' })).toBe(false);
  });
});

describe('computeGridTracks', () => {
  const rhythms: SwissGridRhythm[] = ['uniform', 'asymmetric', 'golden', 'subdivided'];

  it.each(rhythms)('produces contiguous tracks summing to totalSize for %s', (rhythm) => {
    const tracks = computeGridTracks(5, 840, rhythm);
    expect(tracks).toHaveLength(5);
    const total = tracks.reduce((sum, t) => sum + t.size, 0);
    expect(total).toBeCloseTo(840, 5);
    expect(tracks[0].pos).toBe(0);
    expect(tracks[4].pos + tracks[4].size).toBeCloseTo(840, 5);
  });

  it('produces distinct unequal widths in asymmetric rhythm', () => {
    const tracks = computeGridTracks(5, 1000, 'asymmetric');
    expect(tracks[0].size).toBeGreaterThan(tracks[4].size);
  });
});

describe('generatePolyominoModules', () => {
  it('is deterministic for identical seeds and avoids overlaps and headline rows', () => {
    const a = generatePolyominoModules(5, 7, 5, 'polyomino', 2, 'zurich', false, createRNG(4091));
    const b = generatePolyominoModules(5, 7, 5, 'polyomino', 2, 'zurich', false, createRNG(4091));
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);

    const seen = new Set<string>();
    for (const mod of a) {
      for (const cell of mod.cells) {
        expect(cell.row).toBeGreaterThanOrEqual(2);
        const key = `${cell.col},${cell.row}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
    }
  });
});

describe('pickContrastInk and wrapTextLines', () => {
  it('picks light chalk ink on Swiss red/carbon and dark ink on archival white/ochre', () => {
    expect(pickContrastInk('#C92420')).toBe('#F7F6F2');
    expect(pickContrastInk('#161618')).toBe('#F7F6F2');
    expect(pickContrastInk('#F7F6F2')).toBe('#161618');
    expect(pickContrastInk('#EAB308')).toBe('#161618');
  });

  it('wraps words cleanly to maxWidth and caps at maxLines', () => {
    const lines = wrapTextLines(
      'Objective clarity emerges from strict mathematical proportion and balance.',
      18,
      (s) => s.length,
      3,
    );
    expect(lines.length).toBeLessThanOrEqual(3);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(18);
    }
  });
});
