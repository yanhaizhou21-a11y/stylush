import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  computeExtrudeSlices,
  EXTRUDE_TYPE_DEFAULTS,
  EXTRUDE_TYPE_PRESETS,
  EXTRUDE_TYPE_SCHEMA,
} from './extrudeType';

describe('extrudeType', () => {
  it('validates schema defaults without drift', () => {
    const validated = validateParamDefaults(EXTRUDE_TYPE_SCHEMA, EXTRUDE_TYPE_DEFAULTS);
    expect(validated).toEqual(EXTRUDE_TYPE_DEFAULTS);
  });

  it('includes all 6 expected presets with valid step-aligned params', () => {
    expect(EXTRUDE_TYPE_PRESETS.map((p) => p.id)).toEqual([
      'cobalt-block',
      'perspective-monolith',
      'acid-isometric',
      'ribbed-brutalist',
      'crimson-monolith',
      'wireframe-3d',
    ]);

    for (const preset of EXTRUDE_TYPE_PRESETS) {
      const sanitized = sanitizeParams(EXTRUDE_TYPE_SCHEMA, EXTRUDE_TYPE_DEFAULTS, preset.params);
      for (const [key, value] of Object.entries(preset.params)) {
        expect(sanitized[key]).toEqual(value);
      }
    }
  });

  it('keeps scale = 1 across all slices in parallel and isometric modes', () => {
    const parallel = computeExtrudeSlices({
      steps: 10,
      dx: 1,
      dy: 0,
      extrudeMode: 'parallel',
      taper: 70,
      sideColor: '#0284c7',
      sideEndColor: '#1e1b4b',
      useSideGradient: false,
      sideStyle: 'smooth',
    });
    expect(parallel).toHaveLength(10);
    expect(parallel.every((s) => s.scale === 1)).toBe(true);

    const isometric = computeExtrudeSlices({
      steps: 8,
      dx: 0.5,
      dy: 0.5,
      extrudeMode: 'isometric',
      taper: 60,
      sideColor: '#0284c7',
      sideEndColor: '#1e1b4b',
      useSideGradient: false,
      sideStyle: 'smooth',
    });
    expect(isometric).toHaveLength(8);
    expect(isometric.every((s) => s.scale === 1)).toBe(true);
  });

  it('progresses slice scale smoothly from taper/100 at back toward 1.0 in perspective mode', () => {
    const slices = computeExtrudeSlices({
      steps: 10,
      dx: 0,
      dy: 1,
      extrudeMode: 'perspective',
      taper: 60,
      sideColor: '#38bdf8',
      sideEndColor: '#1e1b4b',
      useSideGradient: false,
      sideStyle: 'smooth',
    });

    expect(slices).toHaveLength(10);
    expect(slices[0].t).toBeCloseTo(0, 6);
    expect(slices[0].scale).toBeCloseTo(0.6, 6);
    expect(slices[slices.length - 1].scale).toBeCloseTo(0.96, 6);

    for (let i = 1; i < slices.length; i++) {
      expect(slices[i].scale).toBeGreaterThan(slices[i - 1].scale);
    }
  });

  it('interpolates RGB from sideEndColor (back) to sideColor (front) multiplied by depth shade', () => {
    const slices = computeExtrudeSlices({
      steps: 5,
      dx: 1,
      dy: 0,
      extrudeMode: 'parallel',
      taper: 80,
      sideColor: '#ff0000',
      sideEndColor: '#0000ff',
      useSideGradient: true,
      sideStyle: 'smooth',
    });

    // Back slice (t = 0): pure sideEndColor (#0000ff) * shade(0.28) => b ≈ 71, r = 0
    expect(slices[0].r).toBe(0);
    expect(slices[0].g).toBe(0);
    expect(slices[0].b).toBe(Math.round(0.28 * 255));

    // Front-most slice (s = 1, t = 0.8): 0.8 red, 0.2 blue, shade = 0.28 + 0.72 * 0.8 = 0.856
    const last = slices[slices.length - 1];
    const expectedShade = 0.28 + 0.72 * 0.8;
    expect(last.r).toBe(Math.round(0.8 * expectedShade * 255));
    expect(last.g).toBe(0);
    expect(last.b).toBe(Math.round(0.2 * expectedShade * 255));
  });

  it('modulates luminance in ribbed sideStyle', () => {
    const smooth = computeExtrudeSlices({
      steps: 20,
      dx: 1,
      dy: 0,
      extrudeMode: 'parallel',
      taper: 80,
      sideColor: '#ffffff',
      sideEndColor: '#000000',
      useSideGradient: false,
      sideStyle: 'smooth',
    });
    const ribbed = computeExtrudeSlices({
      steps: 20,
      dx: 1,
      dy: 0,
      extrudeMode: 'parallel',
      taper: 80,
      sideColor: '#ffffff',
      sideEndColor: '#000000',
      useSideGradient: false,
      sideStyle: 'ribbed',
    });

    const hasDarkerBand = ribbed.some((slice, idx) => slice.r < smooth[idx].r * 0.6);
    expect(hasDarkerBand).toBe(true);
  });

  it('evaluates conditional visibility predicates accurately', () => {
    expect(EXTRUDE_TYPE_SCHEMA.taper?.visibleWhen?.({ extrudeMode: 'parallel' })).toBe(false);
    expect(EXTRUDE_TYPE_SCHEMA.taper?.visibleWhen?.({ extrudeMode: 'perspective' })).toBe(true);

    expect(EXTRUDE_TYPE_SCHEMA.sideEndColor?.visibleWhen?.({ useSideGradient: false })).toBe(false);
    expect(EXTRUDE_TYPE_SCHEMA.sideEndColor?.visibleWhen?.({ useSideGradient: true })).toBe(true);

    expect(EXTRUDE_TYPE_SCHEMA.outlineColor?.visibleWhen?.({ faceOutline: 0 })).toBe(false);
    expect(EXTRUDE_TYPE_SCHEMA.outlineColor?.visibleWhen?.({ faceOutline: 1.5 })).toBe(true);

    expect(EXTRUDE_TYPE_SCHEMA.bgColor?.visibleWhen?.({ bgOpacity: 1 })).toBe(false);
    expect(EXTRUDE_TYPE_SCHEMA.bgColor?.visibleWhen?.({ bgOpacity: 0.65 })).toBe(true);
  });
});
