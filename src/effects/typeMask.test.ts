import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  TYPE_MASK_DEFAULTS,
  TYPE_MASK_PRESETS,
  TYPE_MASK_SCHEMA,
  computeTypeMaskLayout,
  typeMaskEffect,
  type TypeMaskParams,
} from './typeMask';

describe('typeMask', () => {
  it('validates TYPE_MASK_DEFAULTS against TYPE_MASK_SCHEMA', () => {
    const validated = validateParamDefaults(TYPE_MASK_SCHEMA, TYPE_MASK_DEFAULTS);
    expect(validated).toEqual(TYPE_MASK_DEFAULTS);
  });

  it('preserves backward-compatible param keys and exposes all 6 presets', () => {
    const legacyKeys: Array<keyof TypeMaskParams> = [
      'text',
      'fontSize',
      'lineHeight',
      'fontFamily',
      'bgColor',
      'strokeWidth',
      'strokeColor',
      'imageZoom',
    ];
    for (const key of legacyKeys) {
      expect(key in TYPE_MASK_DEFAULTS).toBe(true);
      expect(key in TYPE_MASK_SCHEMA).toBe(true);
    }

    expect(TYPE_MASK_PRESETS.map((p) => p.id)).toEqual([
      'swissPoster',
      'warmCutout',
      'invertedStencil',
      'monoSpecimen',
      'outlinedFill',
      'ghostPhoto',
    ]);

    for (const preset of TYPE_MASK_PRESETS) {
      const merged = sanitizeParams(TYPE_MASK_SCHEMA, TYPE_MASK_DEFAULTS, preset.params);
      for (const [k, v] of Object.entries(preset.params)) {
        expect(merged[k as keyof TypeMaskParams]).toBe(v);
      }
    }

    expect(typeMaskEffect.id).toBe('imageInText');
  });

  it('computes horizontal alignment and text offsets in computeTypeMaskLayout', () => {
    const W = 900;
    const H = 1200;

    const centered = computeTypeMaskLayout(
      { ...TYPE_MASK_DEFAULTS, align: 'center', offsetX: 0, offsetY: 0 },
      W,
      H,
    );
    const left = computeTypeMaskLayout(
      { ...TYPE_MASK_DEFAULTS, align: 'left', offsetX: 0, offsetY: 0 },
      W,
      H,
    );
    const right = computeTypeMaskLayout(
      { ...TYPE_MASK_DEFAULTS, align: 'right', offsetX: 0, offsetY: 0 },
      W,
      H,
    );

    expect(centered.anchorX).toBe(450);
    expect(left.anchorX).toBeLessThan(centered.anchorX);
    expect(right.anchorX).toBeGreaterThan(centered.anchorX);

    const shifted = computeTypeMaskLayout(
      { ...TYPE_MASK_DEFAULTS, align: 'center', offsetX: 10, offsetY: -15 },
      W,
      H,
    );
    expect(shifted.anchorX).toBeCloseTo(450 + W * 0.1, 6);
    expect(shifted.startY).toBeCloseTo(centered.startY - H * 0.15, 6);
    expect(shifted.lineYs.length).toBe(3);
  });

  it('applies uppercase, fontWeight, and scaled letterSpacing', () => {
    const layout = computeTypeMaskLayout(
      {
        ...TYPE_MASK_DEFAULTS,
        text: 'hello\nworld',
        uppercase: true,
        fontWeight: '900',
        letterSpacing: 12,
      },
      1800,
      1800,
    );

    expect(layout.lines).toEqual(['HELLO', 'WORLD']);
    expect(layout.scaleFactor).toBe(2);
    expect(layout.fontSpec).toContain('900 ');
    expect(layout.letterSpacingPx).toBe(24);
  });

  it('computes image zoom and pan offsets accurately', () => {
    const W = 1000;
    const H = 800;

    const base = computeTypeMaskLayout(
      { ...TYPE_MASK_DEFAULTS, imageZoom: 120, imageOffsetX: 0, imageOffsetY: 0 },
      W,
      H,
    );
    expect(base.imageRect).toEqual({
      x: -100,
      y: -80,
      width: 1200,
      height: 960,
    });

    const panned = computeTypeMaskLayout(
      { ...TYPE_MASK_DEFAULTS, imageZoom: 120, imageOffsetX: 25, imageOffsetY: -10 },
      W,
      H,
    );
    expect(panned.imageRect).toEqual({
      x: -100 + 250,
      y: -80 - 80,
      width: 1200,
      height: 960,
    });
  });
});
