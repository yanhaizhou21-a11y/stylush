import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  evaluateOpField,
  OP_ART_DEFAULTS,
  OP_ART_PRESETS,
  OP_ART_SCHEMA,
  sampleRadialWarp,
  type OpPatternType,
} from './opArt';

describe('Op Art schema, defaults, and presets', () => {
  it('validates OP_ART_DEFAULTS against OP_ART_SCHEMA without drift', () => {
    expect(validateParamDefaults(OP_ART_SCHEMA, OP_ART_DEFAULTS)).toEqual(OP_ART_DEFAULTS);
  });

  it('includes all 6 presets and validates each cleanly without em dashes', () => {
    expect(OP_ART_PRESETS.map((p) => p.id)).toEqual([
      'riley-wave',
      'vasarely-sphere',
      'moire-interference',
      'checker-warp',
      'kinetic-tunnel',
      'photo-op-matrix',
    ]);

    for (const preset of OP_ART_PRESETS) {
      expect(preset.label).not.toContain('—');
      expect(preset.subtitle).not.toContain('—');
      const merged = { ...OP_ART_DEFAULTS, ...preset.params };
      expect(sanitizeParams(OP_ART_SCHEMA, OP_ART_DEFAULTS, merged)).toEqual(merged);
    }
  });

  it('enforces visibleWhen predicates', () => {
    expect(OP_ART_SCHEMA.imageInfluence?.visibleWhen?.({ surfaceMode: 'image-driven' })).toBe(true);
    expect(OP_ART_SCHEMA.imageInfluence?.visibleWhen?.({ surfaceMode: 'poster' })).toBe(false);

    expect(OP_ART_SCHEMA.moireOffset?.visibleWhen?.({ patternType: 'moire-rings' })).toBe(true);
    expect(OP_ART_SCHEMA.moireOffset?.visibleWhen?.({ patternType: 'riley-wave' })).toBe(false);

    expect(OP_ART_SCHEMA.sphereRadius?.visibleWhen?.({ patternType: 'vasarely-sphere' })).toBe(
      true,
    );
    expect(OP_ART_SCHEMA.sphereRadius?.visibleWhen?.({ patternType: 'vortex-tunnel' })).toBe(true);
    expect(OP_ART_SCHEMA.sphereRadius?.visibleWhen?.({ patternType: 'checker-warp' })).toBe(false);

    expect(OP_ART_SCHEMA.accentColor?.visibleWhen?.({ useAccent: true })).toBe(true);
    expect(OP_ART_SCHEMA.accentColor?.visibleWhen?.({ useAccent: false })).toBe(false);
  });
});

describe('Op Art math helpers', () => {
  const patterns: OpPatternType[] = [
    'riley-wave',
    'vasarely-sphere',
    'moire-rings',
    'checker-warp',
    'vortex-tunnel',
  ];

  it.each(patterns)('evaluates optical field within [0, 1] for %s', (pattern) => {
    const val = evaluateOpField(0.35, 0.42, pattern, 18, 45, 0, 0.08, 0.36, 0.5);
    expect(val).toBeGreaterThanOrEqual(0);
    expect(val).toBeLessThanOrEqual(1);
  });

  it('displaces points inside sphere radius and leaves outer points untouched', () => {
    const [ix, iy] = sampleRadialWarp(0.1, 0.1, 0.4, 0.8);
    expect(Math.hypot(ix, iy)).toBeLessThan(Math.hypot(0.1, 0.1));

    const [ox, oy] = sampleRadialWarp(0.45, 0.2, 0.4, 0.8);
    expect(ox).toBe(0.45);
    expect(oy).toBe(0.2);
  });
});
