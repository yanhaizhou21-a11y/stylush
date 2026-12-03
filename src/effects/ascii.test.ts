import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  ASCII_DEFAULTS,
  ASCII_PRESETS,
  ASCII_SCHEMA,
  buildAsciiUniforms,
  resolveCharsetRamp,
} from './ascii';

describe('ASCII Mode schema, defaults, and presets', () => {
  it('validates ASCII_DEFAULTS against ASCII_SCHEMA without drift', () => {
    expect(validateParamDefaults(ASCII_SCHEMA, ASCII_DEFAULTS)).toEqual(ASCII_DEFAULTS);
  });

  it('includes all 11 presets and sanitizes each cleanly without em dashes', () => {
    expect(ASCII_PRESETS.map((p) => p.id)).toEqual([
      'noir',
      'asciiKnight',
      'memento',
      'cumulus',
      'blueprint',
      'retroCrt',
      'amberTerminal',
      'cyberKatakana',
      'bonsai',
      'brailleHd',
      'swissMono',
    ]);

    for (const preset of ASCII_PRESETS) {
      expect(preset.label).not.toContain('—');
      expect(preset.subtitle).not.toContain('—');
      const merged = { ...ASCII_DEFAULTS, ...preset.params };
      expect(sanitizeParams(ASCII_SCHEMA, ASCII_DEFAULTS, merged)).toEqual(merged);
    }
  });

  it('enforces visibleWhen predicates for conditional ASCII controls', () => {
    expect(ASCII_SCHEMA.customChars?.visibleWhen?.({ charset: 'custom' })).toBe(true);
    expect(ASCII_SCHEMA.customChars?.visibleWhen?.({ charset: 'ascii' })).toBe(false);

    expect(ASCII_SCHEMA.edgeThreshold?.visibleWhen?.({ edgeMode: 'sobel-glyphs' })).toBe(true);
    expect(ASCII_SCHEMA.edgeThreshold?.visibleWhen?.({ edgeMode: 'edges-only' })).toBe(true);
    expect(ASCII_SCHEMA.edgeThreshold?.visibleWhen?.({ edgeMode: 'off' })).toBe(false);

    expect(ASCII_SCHEMA.edgeBoost?.visibleWhen?.({ edgeMode: 'boost' })).toBe(true);
    expect(ASCII_SCHEMA.edgeBoost?.visibleWhen?.({ edgeMode: 'edges-only' })).toBe(false);

    expect(ASCII_SCHEMA.fgColor?.visibleWhen?.({ palette: 'duotone' })).toBe(true);
    expect(ASCII_SCHEMA.fgColor?.visibleWhen?.({ palette: 'amber' })).toBe(false);

    expect(ASCII_SCHEMA.bgColor?.visibleWhen?.({ palette: 'source' })).toBe(true);
    expect(ASCII_SCHEMA.bgColor?.visibleWhen?.({ palette: 'gameboy' })).toBe(false);

    expect(ASCII_SCHEMA.saturation?.visibleWhen?.({ palette: 'source' })).toBe(true);
    expect(ASCII_SCHEMA.saturation?.visibleWhen?.({ palette: 'mono' })).toBe(false);
  });
});

describe('resolveCharsetRamp and buildAsciiUniforms', () => {
  it('resolves dense70, katakana, custom ramps, and short custom fallback', () => {
    expect(resolveCharsetRamp('dense70', '').length).toBeGreaterThanOrEqual(60);
    expect(resolveCharsetRamp('katakana', '').length).toBeGreaterThan(20);
    expect(resolveCharsetRamp('custom', ' .:+*#')).toBe(' .:+*#');
    expect(resolveCharsetRamp('custom', 'x')).toBe(' .:-=+*#%@');
  });

  it('maps params accurately into WebGL2 uniforms including Sobel edge slots', () => {
    const uniforms = buildAsciiUniforms(
      {
        ...ASCII_DEFAULTS,
        edgeMode: 'edges-only',
        palette: 'amber',
        cellAspect: 0.7,
        gamma: 1.4,
      },
      20,
      42,
    );

    expect(uniforms.u_glyphCount).toBe(20);
    expect(uniforms.u_totalSlots).toBe(24);
    expect(uniforms.u_edgeMode).toBe(3);
    expect(uniforms.u_palette).toBe(7);
    expect(uniforms.u_cellAspect).toBe(0.7);
    expect(uniforms.u_gamma).toBe(1.4);
  });
});
