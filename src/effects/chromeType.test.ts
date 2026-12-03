import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  buildChromeUniforms,
  CHROME_TYPE_DEFAULTS,
  CHROME_TYPE_PRESETS,
  CHROME_TYPE_SCHEMA,
  type ChromeTypeParams,
} from './chromeType';

describe('chromeType', () => {
  it('validates CHROME_TYPE_DEFAULTS strictly against CHROME_TYPE_SCHEMA', () => {
    const validated = validateParamDefaults(CHROME_TYPE_SCHEMA, CHROME_TYPE_DEFAULTS);
    expect(validated).toEqual(CHROME_TYPE_DEFAULTS);
  });

  it('maps envMap modes to shader indices', () => {
    const expected: Array<[ChromeTypeParams['envMap'], number]> = [
      ['studio', 0],
      ['zebra', 1],
      ['photo', 2],
      ['sunset', 3],
    ];

    for (const [envMap, idx] of expected) {
      const uniforms = buildChromeUniforms({ ...CHROME_TYPE_DEFAULTS, envMap });
      expect(uniforms.u_envMap).toBe(idx);
    }
  });

  it('maps chromeTint finishes to shader indices', () => {
    const expected: Array<[ChromeTypeParams['chromeTint'], number]> = [
      ['silver', 0],
      ['cyan', 1],
      ['gold', 2],
      ['iridescent', 3],
      ['rose', 4],
      ['obsidian', 5],
    ];

    for (const [chromeTint, idx] of expected) {
      const uniforms = buildChromeUniforms({ ...CHROME_TYPE_DEFAULTS, chromeTint });
      expect(uniforms.u_tint).toBe(idx);
    }
  });

  it('converts lightAngle in degrees to radians', () => {
    expect(buildChromeUniforms({ ...CHROME_TYPE_DEFAULTS, lightAngle: 0 }).u_lightAngleRad).toBe(0);
    expect(
      buildChromeUniforms({ ...CHROME_TYPE_DEFAULTS, lightAngle: 90 }).u_lightAngleRad,
    ).toBeCloseTo(Math.PI / 2);
    expect(
      buildChromeUniforms({ ...CHROME_TYPE_DEFAULTS, lightAngle: 180 }).u_lightAngleRad,
    ).toBeCloseTo(Math.PI);
    expect(
      buildChromeUniforms({ ...CHROME_TYPE_DEFAULTS, lightAngle: 315 }).u_lightAngleRad,
    ).toBeCloseTo((315 * Math.PI) / 180);
    expect(
      buildChromeUniforms({ ...CHROME_TYPE_DEFAULTS, lightAngle: 360 }).u_lightAngleRad,
    ).toBeCloseTo(Math.PI * 2);
  });

  it('clamps contrast and roughness uniforms to valid shader bounds', () => {
    const low = buildChromeUniforms({
      ...CHROME_TYPE_DEFAULTS,
      metallicContrast: 10,
      roughness: -25,
    });
    expect(low.u_contrast).toBe(0.5);
    expect(low.u_roughness).toBe(0);

    const mid = buildChromeUniforms({
      ...CHROME_TYPE_DEFAULTS,
      metallicContrast: 120,
      roughness: 20,
    });
    expect(mid.u_contrast).toBe(1.2);
    expect(mid.u_roughness).toBe(0.2);

    const high = buildChromeUniforms({
      ...CHROME_TYPE_DEFAULTS,
      metallicContrast: 350,
      roughness: 180,
    });
    expect(high.u_contrast).toBe(2);
    expect(high.u_roughness).toBe(1);
  });

  it('converts bgColor hex to normalized RGB and gates visibility by bgOpacity', () => {
    const uniforms = buildChromeUniforms({
      ...CHROME_TYPE_DEFAULTS,
      bgColor: '#ff8000',
    });
    expect(uniforms.u_bgColor[0]).toBeCloseTo(1);
    expect(uniforms.u_bgColor[1]).toBeCloseTo(128 / 255);
    expect(uniforms.u_bgColor[2]).toBeCloseTo(0);

    const visibleWhen = CHROME_TYPE_SCHEMA.bgColor?.visibleWhen;
    expect(visibleWhen).toBeDefined();
    expect(visibleWhen?.({ bgOpacity: 100 })).toBe(false);
    expect(visibleWhen?.({ bgOpacity: 99 })).toBe(true);
    expect(visibleWhen?.({ bgOpacity: 0 })).toBe(true);
  });

  it('defines all 6 presets with schema-valid params', () => {
    expect(CHROME_TYPE_PRESETS.map((p) => p.id)).toEqual([
      'liquidSilver',
      'cyberIridescent',
      'photoMirrorChrome',
      'y2kZebraMercury',
      'liquidGold',
      'obsidianGlow',
    ]);

    for (const preset of CHROME_TYPE_PRESETS) {
      const merged = { ...CHROME_TYPE_DEFAULTS, ...preset.params };
      const sanitized = sanitizeParams(CHROME_TYPE_SCHEMA, CHROME_TYPE_DEFAULTS, merged);
      expect(sanitized).toEqual(merged);
    }
  });
});
