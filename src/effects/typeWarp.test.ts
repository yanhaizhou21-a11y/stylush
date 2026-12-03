import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  buildTypeWarpUniforms,
  TYPE_WARP_DEFAULTS,
  TYPE_WARP_PRESETS,
  TYPE_WARP_SCHEMA,
  type TypeWarpMode,
  type TypeWarpParams,
} from './typeWarp';

describe('typeWarp effect', () => {
  it('validates TYPE_WARP_DEFAULTS against TYPE_WARP_SCHEMA', () => {
    const validated = validateParamDefaults(TYPE_WARP_SCHEMA, TYPE_WARP_DEFAULTS);
    expect(validated).toEqual(TYPE_WARP_DEFAULTS);
  });

  it('maps all 7 warp modes to expected WebGL2 mode indices', () => {
    const expected: Record<TypeWarpMode, number> = {
      bulge: 0,
      pinch: 1,
      wave: 2,
      stretch: 3,
      swirl: 4,
      arc: 5,
      perspective: 6,
    };

    for (const [mode, index] of Object.entries(expected) as Array<[TypeWarpMode, number]>) {
      const uniforms = buildTypeWarpUniforms({ ...TYPE_WARP_DEFAULTS, mode });
      expect(uniforms.u_mode).toBe(index);
    }
  });

  it('converts phase and angle degrees into radians', () => {
    const at90 = buildTypeWarpUniforms({
      ...TYPE_WARP_DEFAULTS,
      phase: 90,
      angle: 180,
    });
    expect(at90.u_phaseRad).toBeCloseTo(Math.PI / 2, 6);
    expect(at90.u_angleRad).toBeCloseTo(Math.PI, 6);

    const at360 = buildTypeWarpUniforms({
      ...TYPE_WARP_DEFAULTS,
      phase: 360,
      angle: 45,
    });
    expect(at360.u_phaseRad).toBeCloseTo(Math.PI * 2, 6);
    expect(at360.u_angleRad).toBeCloseTo(Math.PI / 4, 6);
  });

  it('enforces uniform bounds and normalizes colors and centers', () => {
    const clampedHigh = buildTypeWarpUniforms({
      ...TYPE_WARP_DEFAULTS,
      strength: 180,
      frequency: 25,
      centerX: 100,
      centerY: 99,
      chromaticOffset: 40,
      bgOpacity: 150,
      inkColor: '#ffffff',
      bgColor: '#000000',
    });

    expect(clampedHigh.u_strength).toBe(1);
    expect(clampedHigh.u_freq).toBe(10);
    expect(clampedHigh.u_centerX).toBe(0.85);
    expect(clampedHigh.u_centerY).toBe(0.85);
    expect(clampedHigh.u_chromatic).toBe(12);
    expect(clampedHigh.u_bgOpacity).toBe(1);
    expect(clampedHigh.u_inkColor).toEqual([1, 1, 1]);
    expect(clampedHigh.u_bgColor).toEqual([0, 0, 0]);

    const clampedLow = buildTypeWarpUniforms({
      ...TYPE_WARP_DEFAULTS,
      strength: -20,
      frequency: 0,
      centerX: 0,
      centerY: 5,
      chromaticOffset: -4,
      bgOpacity: -10,
      inkColor: '#38bdf8',
      bgColor: '#09090b',
    });

    expect(clampedLow.u_strength).toBe(0);
    expect(clampedLow.u_freq).toBe(1);
    expect(clampedLow.u_centerX).toBe(0.15);
    expect(clampedLow.u_centerY).toBe(0.15);
    expect(clampedLow.u_chromatic).toBe(0);
    expect(clampedLow.u_bgOpacity).toBe(0);
    expect(clampedLow.u_inkColor[0]).toBeCloseTo(0x38 / 255, 5);
    expect(clampedLow.u_bgColor[2]).toBeCloseTo(0x0b / 255, 5);
  });

  it('sanitizes and clamps schema parameters and evaluates visibleWhen predicates', () => {
    const sanitized = sanitizeParams<TypeWarpParams>(TYPE_WARP_SCHEMA, TYPE_WARP_DEFAULTS, {
      fontFamily: 'JetBrains Mono',
      lineHeight: 1.9,
      letterSpacing: -20,
      mode: 'perspective',
      phase: 363,
      angle: 17,
      centerX: 10,
      centerY: 92,
      strokeOnly: 'true',
      strokeWidth: 9,
      chromaticOffset: 4.3,
      bgColor: '#1e1b4b',
    });

    expect(sanitized.fontFamily).toBe('JetBrains Mono');
    expect(sanitized.lineHeight).toBe(1.4);
    expect(sanitized.letterSpacing).toBe(-8);
    expect(sanitized.mode).toBe('perspective');
    expect(sanitized.phase).toBe(360);
    expect(sanitized.angle).toBe(15);
    expect(sanitized.centerX).toBe(15);
    expect(sanitized.centerY).toBe(85);
    expect(sanitized.strokeOnly).toBe(true);
    expect(sanitized.strokeWidth).toBe(6);
    expect(sanitized.chromaticOffset).toBe(4.5);
    expect(sanitized.bgColor).toBe('#1e1b4b');

    expect(TYPE_WARP_SCHEMA.phase?.visibleWhen?.({ mode: 'wave' })).toBe(true);
    expect(TYPE_WARP_SCHEMA.phase?.visibleWhen?.({ mode: 'stretch' })).toBe(true);
    expect(TYPE_WARP_SCHEMA.phase?.visibleWhen?.({ mode: 'arc' })).toBe(true);
    expect(TYPE_WARP_SCHEMA.phase?.visibleWhen?.({ mode: 'perspective' })).toBe(false);

    expect(TYPE_WARP_SCHEMA.angle?.visibleWhen?.({ mode: 'perspective' })).toBe(true);
    expect(TYPE_WARP_SCHEMA.angle?.visibleWhen?.({ mode: 'bulge' })).toBe(false);

    expect(TYPE_WARP_SCHEMA.centerX?.visibleWhen?.({ mode: 'swirl' })).toBe(true);
    expect(TYPE_WARP_SCHEMA.centerX?.visibleWhen?.({ mode: 'arc' })).toBe(false);
    expect(TYPE_WARP_SCHEMA.centerY?.visibleWhen?.({ mode: 'pinch' })).toBe(true);

    expect(TYPE_WARP_SCHEMA.strokeWidth?.visibleWhen?.({ strokeOnly: true })).toBe(true);
    expect(TYPE_WARP_SCHEMA.strokeWidth?.visibleWhen?.({ strokeOnly: false })).toBe(false);

    expect(TYPE_WARP_SCHEMA.bgColor?.visibleWhen?.({ bgOpacity: 99 })).toBe(true);
    expect(TYPE_WARP_SCHEMA.bgColor?.visibleWhen?.({ bgOpacity: 100 })).toBe(false);
  });

  it('defines all 6 presets and keeps them valid against the schema', () => {
    expect(TYPE_WARP_PRESETS.map((p) => p.id)).toEqual([
      'opticalBulge',
      'vortexSwirl',
      'kineticArc',
      'perspectiveTilt',
      'flagWave',
      'variableStretch',
    ]);

    for (const preset of TYPE_WARP_PRESETS) {
      const merged = sanitizeParams(TYPE_WARP_SCHEMA, TYPE_WARP_DEFAULTS, preset.params);
      expect(merged.mode).toBe(preset.params.mode);
    }
  });
});
