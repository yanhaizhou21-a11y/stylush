import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import { createRNG } from '../core/rng';
import {
  CONSTRUCTIVIST_DEFAULTS,
  CONSTRUCTIVIST_PRESETS,
  CONSTRUCTIVIST_SCHEMA,
  generateConstructivistShapes,
  generateSunburstRays,
} from './constructivist';

describe('Constructivist schema, defaults, and presets', () => {
  it('validates CONSTRUCTIVIST_DEFAULTS against CONSTRUCTIVIST_SCHEMA', () => {
    expect(validateParamDefaults(CONSTRUCTIVIST_SCHEMA, CONSTRUCTIVIST_DEFAULTS)).toEqual(
      CONSTRUCTIVIST_DEFAULTS,
    );
  });

  it('includes all 6 presets and validates each cleanly without em dashes', () => {
    expect(CONSTRUCTIVIST_PRESETS.map((p) => p.id)).toEqual([
      'rodchenko-wedge',
      'lissitzky-circle',
      'megaphone-rays',
      'bauhaus-tower',
      'ochre-manifesto',
      'red-overlay',
    ]);

    for (const preset of CONSTRUCTIVIST_PRESETS) {
      expect(preset.label).not.toContain('—');
      expect(preset.subtitle).not.toContain('—');
      const merged = { ...CONSTRUCTIVIST_DEFAULTS, ...preset.params };
      expect(sanitizeParams(CONSTRUCTIVIST_SCHEMA, CONSTRUCTIVIST_DEFAULTS, merged)).toEqual(
        merged,
      );
    }
  });

  it('enforces visibleWhen predicates', () => {
    expect(CONSTRUCTIVIST_SCHEMA.paperColor?.visibleWhen?.({ surfaceMode: 'poster' })).toBe(true);
    expect(CONSTRUCTIVIST_SCHEMA.paperColor?.visibleWhen?.({ surfaceMode: 'overlay' })).toBe(
      false,
    );

    expect(
      CONSTRUCTIVIST_SCHEMA.photoMaskShape?.visibleWhen?.({ surfaceMode: 'photomontage' }),
    ).toBe(true);
    expect(CONSTRUCTIVIST_SCHEMA.photoMaskShape?.visibleWhen?.({ surfaceMode: 'poster' })).toBe(
      false,
    );

    expect(CONSTRUCTIVIST_SCHEMA.rayCount?.visibleWhen?.({ showSunburst: true })).toBe(true);
    expect(CONSTRUCTIVIST_SCHEMA.rayCount?.visibleWhen?.({ showSunburst: false })).toBe(false);

    expect(CONSTRUCTIVIST_SCHEMA.accentColor?.visibleWhen?.({ useThirdInk: true })).toBe(true);
    expect(CONSTRUCTIVIST_SCHEMA.accentColor?.visibleWhen?.({ useThirdInk: false })).toBe(false);
  });
});

describe('Constructivist geometry helpers', () => {
  it('generates alternating sunburst rays at fixed radius', () => {
    const rays = generateSunburstRays(450, 600, 1000, 12, 0);
    expect(rays).toHaveLength(6);
    for (const r of rays) {
      expect(Math.hypot(r.x1 - 450, r.y1 - 600)).toBeCloseTo(1000, 4);
      expect(Math.hypot(r.x2 - 450, r.y2 - 600)).toBeCloseTo(1000, 4);
    }
  });

  it('generates deterministic constructivist collage shapes within poster bounds', () => {
    const a = generateConstructivistShapes(900, 1200, 32, 4, 'diagonal-wedge', createRNG(4091));
    const b = generateConstructivistShapes(900, 1200, 32, 4, 'diagonal-wedge', createRNG(4091));
    expect(a).toEqual(b);
    expect(a).toHaveLength(4);
    for (const s of a) {
      expect(s.x).toBeGreaterThanOrEqual(32);
      expect(s.x).toBeLessThanOrEqual(900 - 32);
    }
  });
});
