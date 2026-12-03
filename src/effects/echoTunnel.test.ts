import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  ECHO_TUNNEL_DEFAULTS,
  ECHO_TUNNEL_PRESETS,
  ECHO_TUNNEL_SCHEMA,
  computeEchoStep,
  type EchoStepInput,
} from './echoTunnel';

const BASE_INPUT: EchoStepInput = {
  index: 0,
  copies: 5,
  scaleStep: 80,
  offsetX: 10,
  offsetY: 20,
  rotationStep: 4,
  easing: 'linear',
  fadeStrength: 80,
  colorMode: 'solid',
  inkColor: '#ff0000',
  accentColor: '#0000ff',
  scaleFactor: 1,
};

describe('echoTunnel', () => {
  it('validates ECHO_TUNNEL_DEFAULTS against ECHO_TUNNEL_SCHEMA', () => {
    const validated = validateParamDefaults(ECHO_TUNNEL_SCHEMA, ECHO_TUNNEL_DEFAULTS);
    expect(validated).toEqual(ECHO_TUNNEL_DEFAULTS);
  });

  it('includes all 6 required presets with valid sanitized params', () => {
    const ids = ECHO_TUNNEL_PRESETS.map((p) => p.id);
    expect(ids).toEqual([
      'depthVortex',
      'brutalistStack',
      'neonGradientTunnel',
      'diagonalCascade',
      'wireframeTunnel',
      'editorialEcho',
    ]);

    for (const preset of ECHO_TUNNEL_PRESETS) {
      const merged = { ...ECHO_TUNNEL_DEFAULTS, ...preset.params };
      const sanitized = sanitizeParams(ECHO_TUNNEL_SCHEMA, ECHO_TUNNEL_DEFAULTS, preset.params);
      expect(sanitized).toEqual(merged);
    }
  });

  it('computes linear, easeIn, and easeOut curves accurately', () => {
    const midLinear = computeEchoStep({ ...BASE_INPUT, index: 2, easing: 'linear' });
    const midEaseIn = computeEchoStep({ ...BASE_INPUT, index: 2, easing: 'easeIn' });
    const midEaseOut = computeEchoStep({ ...BASE_INPUT, index: 2, easing: 'easeOut' });

    expect(midLinear.rawT).toBeCloseTo(0.5, 6);
    expect(midLinear.easedT).toBeCloseTo(0.5, 6);

    expect(midEaseIn.easedT).toBeCloseTo(0.25, 6);
    expect(midEaseOut.easedT).toBeCloseTo(0.75, 6);

    // easeIn lags behind linear; easeOut leads ahead of linear
    expect(midEaseIn.dx).toBeLessThan(midLinear.dx);
    expect(midLinear.dx).toBeLessThan(midEaseOut.dx);
    expect(midEaseIn.scale).toBeGreaterThan(midLinear.scale);
    expect(midLinear.scale).toBeGreaterThan(midEaseOut.scale);

    // Endpoints always match 0 and 1 across all easings
    for (const easing of ['linear', 'easeIn', 'easeOut'] as const) {
      const start = computeEchoStep({ ...BASE_INPUT, index: 0, easing });
      const end = computeEchoStep({ ...BASE_INPUT, index: 4, easing });
      expect(start.easedT).toBe(0);
      expect(start.dx).toBe(0);
      expect(start.scale).toBe(1);
      expect(end.easedT).toBe(1);
    }
  });

  it('keeps fade alpha within [0, 1] bounds', () => {
    // Hero layer is always opaque
    const hero = computeEchoStep({ ...BASE_INPUT, index: 0, fadeStrength: 100 });
    expect(hero.alpha).toBe(1);

    // Zero fade keeps all echo layers at alpha 1
    const noFadeEnd = computeEchoStep({ ...BASE_INPUT, index: 4, fadeStrength: 0 });
    expect(noFadeEnd.alpha).toBe(1);

    // Full fade reaches 0 at the last layer
    const fullFadeEnd = computeEchoStep({ ...BASE_INPUT, index: 4, fadeStrength: 100 });
    expect(fullFadeEnd.alpha).toBe(0);

    // Out-of-range fadeStrength is clamped
    const overFade = computeEchoStep({ ...BASE_INPUT, index: 4, fadeStrength: 150 });
    const underFade = computeEchoStep({ ...BASE_INPUT, index: 4, fadeStrength: -50 });
    expect(overFade.alpha).toBeGreaterThanOrEqual(0);
    expect(overFade.alpha).toBeLessThanOrEqual(1);
    expect(underFade.alpha).toBe(1);
  });

  it('interpolates RGB colors in gradient mode and alternates in alternate mode', () => {
    // Solid mode
    expect(computeEchoStep({ ...BASE_INPUT, index: 0, colorMode: 'solid' }).color).toBe('#ff0000');
    expect(computeEchoStep({ ...BASE_INPUT, index: 2, colorMode: 'solid' }).color).toBe('#0000ff');

    // Gradient mode: #ff0000 -> #0000ff at t = 0.5 => rgb(128, 0, 128)
    const gradMid = computeEchoStep({ ...BASE_INPUT, index: 2, colorMode: 'gradient' });
    const gradEnd = computeEchoStep({ ...BASE_INPUT, index: 4, colorMode: 'gradient' });
    expect(gradMid.color).toBe('rgb(128, 0, 128)');
    expect(gradEnd.color).toBe('rgb(0, 0, 255)');

    // Alternate mode
    expect(computeEchoStep({ ...BASE_INPUT, index: 0, colorMode: 'alternate' }).color).toBe('#ff0000');
    expect(computeEchoStep({ ...BASE_INPUT, index: 1, colorMode: 'alternate' }).color).toBe('#0000ff');
    expect(computeEchoStep({ ...BASE_INPUT, index: 2, colorMode: 'alternate' }).color).toBe('#ff0000');
    expect(computeEchoStep({ ...BASE_INPUT, index: 3, colorMode: 'alternate' }).color).toBe('#0000ff');
  });
});
