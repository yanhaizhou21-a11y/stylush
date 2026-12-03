import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  STROKE_REPEAT_DEFAULTS,
  STROKE_REPEAT_PRESETS,
  STROKE_REPEAT_SCHEMA,
  computeStrokeRepeatSteps,
} from './strokeRepeat';

describe('StrokeRepeat schema, defaults, and presets', () => {
  it('validates STROKE_REPEAT_DEFAULTS against STROKE_REPEAT_SCHEMA', () => {
    const validated = validateParamDefaults(STROKE_REPEAT_SCHEMA, STROKE_REPEAT_DEFAULTS);
    expect(validated).toEqual(STROKE_REPEAT_DEFAULTS);
  });

  it('includes all 6 curated presets and validates them against STROKE_REPEAT_SCHEMA', () => {
    const ids = STROKE_REPEAT_PRESETS.map((p) => p.id);
    expect(ids).toEqual([
      'posterStack',
      'staircase',
      'taperedRibs',
      'acidSignal',
      'duotoneDrop',
      'minimalGhost',
    ]);

    for (const preset of STROKE_REPEAT_PRESETS) {
      const merged = { ...STROKE_REPEAT_DEFAULTS, ...preset.params };
      const sanitized = sanitizeParams(STROKE_REPEAT_SCHEMA, STROKE_REPEAT_DEFAULTS, merged);
      expect(sanitized).toEqual(merged);
    }
  });

  it('enforces visibleWhen rules for accentColor and bgColor', () => {
    const accentVis = STROKE_REPEAT_SCHEMA.accentColor?.visibleWhen;
    const bgColorVis = STROKE_REPEAT_SCHEMA.bgColor?.visibleWhen;

    expect(accentVis?.({ useAccent: false })).toBe(false);
    expect(accentVis?.({ useAccent: true })).toBe(true);

    expect(bgColorVis?.({ bgOpacity: 100 })).toBe(false);
    expect(bgColorVis?.({ bgOpacity: 99 })).toBe(true);
    expect(bgColorVis?.({ bgOpacity: 0 })).toBe(true);
  });
});

describe('computeStrokeRepeatSteps', () => {
  const baseParams = {
    repeats: 4,
    stepX: 10,
    stepY: 30,
    direction: 'both' as const,
    scaleStep: 100,
    easing: 'linear' as const,
    fadeStrength: 85,
  };

  it('emits symmetric up and down steps for direction="both"', () => {
    const steps = computeStrokeRepeatSteps(baseParams);
    expect(steps).toHaveLength(8);

    const upSteps = steps.filter((s) => s.direction === -1);
    const downSteps = steps.filter((s) => s.direction === 1);
    expect(upSteps).toHaveLength(4);
    expect(downSteps).toHaveLength(4);

    for (let i = 0; i < 4; i++) {
      expect(upSteps[i].dx).toBe(-downSteps[i].dx);
      expect(upSteps[i].dy).toBe(-downSteps[i].dy);
      expect(upSteps[i].dy).toBeLessThan(0);
      expect(downSteps[i].dy).toBeGreaterThan(0);
    }
  });

  it('emits only downward steps for direction="down"', () => {
    const steps = computeStrokeRepeatSteps({ ...baseParams, direction: 'down' });
    expect(steps).toHaveLength(4);
    expect(steps.every((s) => s.direction === 1 && s.dy > 0 && s.dx > 0)).toBe(true);
    // Ordered back-to-front (index 4 -> 1)
    expect(steps.map((s) => s.index)).toEqual([4, 3, 2, 1]);
  });

  it('emits only upward steps for direction="up"', () => {
    const steps = computeStrokeRepeatSteps({ ...baseParams, direction: 'up' });
    expect(steps).toHaveLength(4);
    expect(steps.every((s) => s.direction === -1 && s.dy < 0 && s.dx < 0)).toBe(true);
    expect(steps.map((s) => s.index)).toEqual([4, 3, 2, 1]);
  });

  it('applies scaleStep taper (<100 shrinks, >100 grows, 100 stays 1)', () => {
    const flat = computeStrokeRepeatSteps({ ...baseParams, direction: 'down', scaleStep: 100 });
    expect(flat.every((s) => s.scale === 1)).toBe(true);

    const shrunk = computeStrokeRepeatSteps({ ...baseParams, direction: 'down', scaleStep: 90 });
    // Sorted by index descending (4, 3, 2, 1), so scale increases toward index 1
    expect(shrunk[0].scale).toBeCloseTo(0.9 ** 4, 6);
    expect(shrunk[3].scale).toBeCloseTo(0.9, 6);
    expect(shrunk[0].scale).toBeLessThan(shrunk[1].scale);
    expect(shrunk[2].scale).toBeLessThan(shrunk[3].scale);

    const grown = computeStrokeRepeatSteps({ ...baseParams, direction: 'down', scaleStep: 108 });
    expect(grown[0].scale).toBeCloseTo(1.08 ** 4, 6);
    expect(grown[0].scale).toBeGreaterThan(grown[3].scale);
  });

  it('keeps fade alpha bounded within [0, 1] across fadeStrength 0..100', () => {
    const noFade = computeStrokeRepeatSteps({
      ...baseParams,
      direction: 'down',
      fadeStrength: 0,
    });
    expect(noFade.every((s) => s.alpha === 1)).toBe(true);

    const fullFade = computeStrokeRepeatSteps({
      ...baseParams,
      repeats: 10,
      direction: 'down',
      fadeStrength: 100,
    });
    for (const s of fullFade) {
      expect(s.alpha).toBeGreaterThan(0);
      expect(s.alpha).toBeLessThanOrEqual(1);
    }
    // Outer rib (index 10) is fainter than inner rib (index 1)
    expect(fullFade[0].alpha).toBeLessThan(fullFade[fullFade.length - 1].alpha);
  });

  it('applies easeOut curve and scaleFactor', () => {
    const linear = computeStrokeRepeatSteps(
      { ...baseParams, direction: 'down', easing: 'linear' },
      0.5,
    );
    const eased = computeStrokeRepeatSteps(
      { ...baseParams, direction: 'down', easing: 'easeOut' },
      0.5,
    );

    // Endpoint (index 4) matches linear span
    expect(eased[0].dy).toBeCloseTo(linear[0].dy, 6);
    // Intermediate rib (index 1) steps further out under easeOut
    expect(eased[3].dy).toBeGreaterThan(linear[3].dy);
    // scaleFactor 0.5 halves linear stepY=30 at index 1 to 15
    expect(linear[3].dy).toBeCloseTo(15, 6);
  });
});
