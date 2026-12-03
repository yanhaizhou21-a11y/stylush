import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  buildDepthCutoutUniforms,
  computeDepthHeadlineLayout,
  computeSubjectAlphaMask,
  DEPTH_HEADLINE_DEFAULTS,
  DEPTH_HEADLINE_PRESETS,
  DEPTH_HEADLINE_SCHEMA,
} from './depthHeadline';

describe('depthHeadline', () => {
  it('validates default params against schema without drift', () => {
    const validated = validateParamDefaults(DEPTH_HEADLINE_SCHEMA, DEPTH_HEADLINE_DEFAULTS);
    expect(validated).toEqual(DEPTH_HEADLINE_DEFAULTS);
  });

  it('includes all 6 presets and sanitizes their params cleanly', () => {
    expect(DEPTH_HEADLINE_PRESETS.map((p) => p.id)).toEqual([
      'vogue-paper',
      'outline-over-subject',
      'acid-cover',
      'signal-split',
      'difference-editorial',
      'ghost-overlay',
    ]);

    for (const preset of DEPTH_HEADLINE_PRESETS) {
      const merged = sanitizeParams(DEPTH_HEADLINE_SCHEMA, DEPTH_HEADLINE_DEFAULTS, preset.params);
      for (const [key, value] of Object.entries(preset.params)) {
        expect(merged[key as keyof typeof merged]).toEqual(value);
      }
    }
  });

  it('gates frontOutlineColor visibility on frontOutline > 0', () => {
    const visibleWhen = DEPTH_HEADLINE_SCHEMA.frontOutlineColor?.visibleWhen;
    expect(visibleWhen).toBeTypeOf('function');
    expect(visibleWhen?.({ ...DEPTH_HEADLINE_DEFAULTS, frontOutline: 0 })).toBe(false);
    expect(visibleWhen?.({ ...DEPTH_HEADLINE_DEFAULTS, frontOutline: 1.5 })).toBe(true);
  });

  it('maps cutout uniforms accurately and clamps edge bounds', () => {
    expect(
      buildDepthCutoutUniforms({
        threshold: 0.22,
        edgeSoftness: 0.14,
        centerPrior: 50,
        previewMask: false,
      }),
    ).toEqual({
      u_threshold: 0.22,
      u_softness: 0.14,
      u_centerPrior: 0.5,
      u_previewMask: 0,
    });

    expect(
      buildDepthCutoutUniforms({
        threshold: 0.35,
        edgeSoftness: 0,
        centerPrior: 140,
        previewMask: true,
      }),
    ).toEqual({
      u_threshold: 0.35,
      u_softness: 0.01,
      u_centerPrior: 1,
      u_previewMask: 1,
    });
  });

  it('computes layout coordinates and top/bottom kicker positions', () => {
    const topLayout = computeDepthHeadlineLayout(900, 1200, {
      ...DEPTH_HEADLINE_DEFAULTS,
      text: 'ARCHIVE\nISSUE 09',
      fontSize: 150,
      lineHeight: 1.0,
      xPos: 40,
      yPos: 50,
      kickerPos: 'top',
    });

    expect(topLayout.scale).toBe(1);
    expect(topLayout.pxSize).toBe(150);
    expect(topLayout.lineH).toBe(150);
    expect(topLayout.lines).toEqual(['ARCHIVE', 'ISSUE 09']);
    expect(topLayout.centerX).toBe(360);
    expect(topLayout.centerY).toBe(600);
    expect(topLayout.startY).toBe(525);
    expect(topLayout.endY).toBe(675);
    expect(topLayout.kickerY).toBeLessThan(topLayout.startY);
    expect(topLayout.kickerY).toBeCloseTo(525 - 150 * 0.68, 5);

    const bottomLayout = computeDepthHeadlineLayout(900, 1200, {
      ...DEPTH_HEADLINE_DEFAULTS,
      text: 'ARCHIVE\nISSUE 09',
      fontSize: 150,
      lineHeight: 1.0,
      xPos: 40,
      yPos: 50,
      kickerPos: 'bottom',
    });

    expect(bottomLayout.kickerY).toBeGreaterThan(bottomLayout.endY);
    expect(bottomLayout.kickerY).toBeCloseTo(675 + 150 * 0.68, 5);
  });
});

describe('computeSubjectAlphaMask', () => {
  it('separates a centered foreground block from uniform perimeter background in auto-subject mode', () => {
    const w = 24;
    const h = 24;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const isSubject = x >= 8 && x <= 16 && y >= 6 && y <= 18;
        rgba[i] = isSubject ? 220 : 24;
        rgba[i + 1] = isSubject ? 60 : 32;
        rgba[i + 2] = isSubject ? 48 : 44;
        rgba[i + 3] = 255;
      }
    }

    const mask = computeSubjectAlphaMask(rgba, w, h, {
      mode: 'auto-subject',
      threshold: 0.28,
      edgeSoftness: 0.12,
      centerPrior: 55,
      invertMask: false,
    });

    expect(mask[12 * w + 12]).toBeGreaterThan(200);
    expect(mask[0]).toBeLessThan(40);
    expect(mask[w - 1]).toBeLessThan(40);
  });

  it('keys silhouettes in luma-dark and flips symmetrically when invertMask is true', () => {
    const w = 12;
    const h = 12;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const val = x < 6 ? 20 : 240;
        rgba[i] = val;
        rgba[i + 1] = val;
        rgba[i + 2] = val;
        rgba[i + 3] = 255;
      }
    }

    const normal = computeSubjectAlphaMask(rgba, w, h, {
      mode: 'luma-dark',
      threshold: 0.4,
      edgeSoftness: 0.08,
      centerPrior: 0,
      invertMask: false,
    });
    const inverted = computeSubjectAlphaMask(rgba, w, h, {
      mode: 'luma-dark',
      threshold: 0.4,
      edgeSoftness: 0.08,
      centerPrior: 0,
      invertMask: true,
    });

    expect(normal[6 * w + 1]).toBeGreaterThan(220);
    expect(normal[6 * w + 10]).toBeLessThan(30);
    expect(normal[6 * w + 1] + inverted[6 * w + 1]).toBe(255);
  });

  it('creates clean vertical foreground split in horizon-split mode', () => {
    const w = 10;
    const h = 20;
    const rgba = new Uint8ClampedArray(w * h * 4).fill(128);
    const mask = computeSubjectAlphaMask(rgba, w, h, {
      mode: 'horizon-split',
      threshold: 0.4,
      edgeSoftness: 0.04,
      centerPrior: 0,
      invertMask: false,
    });

    expect(mask[1 * w + 5]).toBe(0);
    expect(mask[18 * w + 5]).toBe(255);
  });
});
