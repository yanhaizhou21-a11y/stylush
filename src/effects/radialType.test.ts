import { describe, expect, it } from 'vitest';
import { validateParamDefaults } from '../core/paramSchema';
import {
  computeRadialGlyphTransform,
  computeSpiralRadius,
  RADIAL_TYPE_DEFAULTS,
  RADIAL_TYPE_PRESETS,
  RADIAL_TYPE_SCHEMA,
} from './radialType';

describe('radialType', () => {
  it('validates RADIAL_TYPE_DEFAULTS against RADIAL_TYPE_SCHEMA', () => {
    const validated = validateParamDefaults(RADIAL_TYPE_SCHEMA, RADIAL_TYPE_DEFAULTS);
    expect(validated).toEqual(RADIAL_TYPE_DEFAULTS);
  });

  it('includes all 6 expected presets', () => {
    const ids = RADIAL_TYPE_PRESETS.map((preset) => preset.id);
    expect(ids).toEqual([
      'orbitalStamp',
      'spiralVortex',
      'concentricHalo',
      'swissSeal',
      'ellipseBadge',
      'darkroomRing',
    ]);
  });

  it('computes concentric and spiral tangent angles accurately', () => {
    const angles = [0, Math.PI / 4, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
    for (const angle of angles) {
      const concentric = computeRadialGlyphTransform({
        layout: 'concentric',
        cx: 400,
        cy: 300,
        rx: 150,
        ry: 150,
        angle,
        orientation: 'outward',
      });
      expect(concentric.x).toBeCloseTo(400 + 150 * Math.cos(angle), 6);
      expect(concentric.y).toBeCloseTo(300 + 150 * Math.sin(angle), 6);
      expect(concentric.rotation).toBeCloseTo(angle + Math.PI * 0.5, 6);

      const spiral = computeRadialGlyphTransform({
        layout: 'spiral',
        cx: 400,
        cy: 300,
        rx: 150,
        ry: 150,
        angle,
        orientation: 'outward',
      });
      expect(spiral.rotation).toBeCloseTo(angle + Math.PI * 0.5, 6);
    }
  });

  it('computes true ellipse position and tangent angle atan2(ry * cos(a), -rx * sin(a))', () => {
    const cx = 500;
    const cy = 400;
    const rx = 200;
    const ry = 120;
    const angles = [0, Math.PI / 6, Math.PI / 3, Math.PI / 2, (5 * Math.PI) / 4];

    for (const angle of angles) {
      const transform = computeRadialGlyphTransform({
        layout: 'ellipse',
        cx,
        cy,
        rx,
        ry,
        angle,
        orientation: 'outward',
      });

      expect(transform.x).toBeCloseTo(cx + rx * Math.cos(angle), 6);
      expect(transform.y).toBeCloseTo(cy + ry * Math.sin(angle), 6);
      expect(transform.rotation).toBeCloseTo(
        Math.atan2(ry * Math.cos(angle), -rx * Math.sin(angle)),
        6,
      );
    }
  });

  it('flips rotation by PI when orientation is inward', () => {
    for (const layout of ['concentric', 'spiral', 'ellipse'] as const) {
      const outward = computeRadialGlyphTransform({
        layout,
        cx: 250,
        cy: 250,
        rx: 180,
        ry: 110,
        angle: Math.PI / 3,
        orientation: 'outward',
      });
      const inward = computeRadialGlyphTransform({
        layout,
        cx: 250,
        cy: 250,
        rx: 180,
        ry: 110,
        angle: Math.PI / 3,
        orientation: 'inward',
      });

      expect(inward.x).toBeCloseTo(outward.x, 6);
      expect(inward.y).toBeCloseTo(outward.y, 6);
      expect(inward.rotation - outward.rotation).toBeCloseTo(Math.PI, 6);
    }
  });

  it('progresses Archimedean spiral radius smoothly from outerRadius to innerRadius', () => {
    const outer = 300;
    const inner = 80;
    const samples = [0, 0.25, 0.5, 0.75, 1];
    const radii = samples.map((t) => computeSpiralRadius(t, outer, inner));

    expect(radii[0]).toBe(outer);
    expect(radii[2]).toBeCloseTo((outer + inner) / 2, 6);
    expect(radii[4]).toBe(inner);

    for (let i = 1; i < radii.length; i++) {
      expect(radii[i]).toBeLessThan(radii[i - 1]);
    }

    expect(computeSpiralRadius(-0.5, outer, inner)).toBe(outer);
    expect(computeSpiralRadius(1.5, outer, inner)).toBe(inner);
  });

  it('evaluates conditional visibility rules accurately', () => {
    expect(RADIAL_TYPE_SCHEMA.ellipseRatio?.visibleWhen?.({ layout: 'ellipse' })).toBe(true);
    expect(RADIAL_TYPE_SCHEMA.ellipseRatio?.visibleWhen?.({ layout: 'concentric' })).toBe(false);

    expect(RADIAL_TYPE_SCHEMA.strokeWidth?.visibleWhen?.({ strokeOnly: true })).toBe(true);
    expect(RADIAL_TYPE_SCHEMA.strokeWidth?.visibleWhen?.({ strokeOnly: false })).toBe(false);

    expect(RADIAL_TYPE_SCHEMA.accentColor?.visibleWhen?.({ useAccent: true })).toBe(true);
    expect(RADIAL_TYPE_SCHEMA.accentColor?.visibleWhen?.({ useAccent: false })).toBe(false);

    expect(RADIAL_TYPE_SCHEMA.bgColor?.visibleWhen?.({ bgOpacity: 80 })).toBe(true);
    expect(RADIAL_TYPE_SCHEMA.bgColor?.visibleWhen?.({ bgOpacity: 100 })).toBe(false);
  });
});
