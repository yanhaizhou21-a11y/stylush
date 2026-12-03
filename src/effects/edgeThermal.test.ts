import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from '../core/paramSchema';
import {
  buildEdgeThermalUniforms,
  EDGE_THERMAL_DEFAULTS,
  EDGE_THERMAL_PRESETS,
  EDGE_THERMAL_SCHEMA,
  type EdgeThermalBlend,
  type EdgeThermalMode,
  type EdgeThermalPalette,
} from './edgeThermal';

describe('edgeThermal', () => {
  it('validates defaults strictly against schema steps and options', () => {
    const validated = validateParamDefaults(EDGE_THERMAL_SCHEMA, EDGE_THERMAL_DEFAULTS);
    expect(validated).toEqual(EDGE_THERMAL_DEFAULTS);
  });

  it('maps mode values to expected shader indices', () => {
    const expected: Record<EdgeThermalMode, number> = {
      edge: 0,
      thermal: 1,
      cyanotype: 2,
      contour: 3,
    };

    for (const [mode, idx] of Object.entries(expected) as [EdgeThermalMode, number][]) {
      const uniforms = buildEdgeThermalUniforms({ ...EDGE_THERMAL_DEFAULTS, mode });
      expect(uniforms.u_mode).toBe(idx);
    }
  });

  it('maps palette values to expected shader indices', () => {
    const expected: Record<EdgeThermalPalette, number> = {
      flir: 0,
      plasma: 1,
      nightVision: 2,
      xray: 3,
      acidHeat: 4,
    };

    for (const [palette, idx] of Object.entries(expected) as [EdgeThermalPalette, number][]) {
      const uniforms = buildEdgeThermalUniforms({ ...EDGE_THERMAL_DEFAULTS, palette });
      expect(uniforms.u_palette).toBe(idx);
    }
  });

  it('maps edgeBlend values to expected shader indices', () => {
    const expected: Record<EdgeThermalBlend, number> = {
      solid: 0,
      overlay: 1,
      screen: 2,
    };

    for (const [edgeBlend, idx] of Object.entries(expected) as [EdgeThermalBlend, number][]) {
      const uniforms = buildEdgeThermalUniforms({ ...EDGE_THERMAL_DEFAULTS, edgeBlend });
      expect(uniforms.u_edgeBlend).toBe(idx);
    }
  });

  it('converts colors, percentages, and booleans into shader uniforms', () => {
    const uniforms = buildEdgeThermalUniforms({
      ...EDGE_THERMAL_DEFAULTS,
      edgeRadius: 2.5,
      edgeColor: '#ff8000',
      bgColor: '#0000ff',
      contourSteps: 16,
      glow: 50,
      sensitivity: 140,
      contrast: 150,
      invert: true,
      mix: 75,
    });

    expect(uniforms.u_edgeRadius).toBe(2.5);
    expect(uniforms.u_contourSteps).toBe(16);
    expect(uniforms.u_glow).toBeCloseTo(0.5);
    expect(uniforms.u_sensitivity).toBeCloseTo(1.4);
    expect(uniforms.u_contrast).toBeCloseTo(1.5);
    expect(uniforms.u_invert).toBe(1);
    expect(uniforms.u_mix).toBeCloseTo(0.75);

    const edgeColor = uniforms.u_edgeColor as [number, number, number];
    expect(edgeColor[0]).toBeCloseTo(1);
    expect(edgeColor[1]).toBeCloseTo(128 / 255);
    expect(edgeColor[2]).toBeCloseTo(0);

    expect(uniforms.u_bgColor).toEqual([0, 0, 1]);
  });

  it('defines all 6 presets with schema-valid params', () => {
    const ids = EDGE_THERMAL_PRESETS.map((p) => p.id);
    expect(ids).toEqual([
      'flirThermal',
      'plasmaHeat',
      'topographicContour',
      'cyanotype',
      'sobelInk',
      'neonOverlay',
    ]);

    for (const preset of EDGE_THERMAL_PRESETS) {
      const merged = { ...EDGE_THERMAL_DEFAULTS, ...preset.params };
      const sanitized = sanitizeParams(EDGE_THERMAL_SCHEMA, EDGE_THERMAL_DEFAULTS, preset.params);
      expect(sanitized).toEqual(merged);
    }
  });

  it('enforces visibleWhen predicates for mode-specific controls', () => {
    expect(EDGE_THERMAL_SCHEMA.palette?.visibleWhen?.({ mode: 'thermal' })).toBe(true);
    expect(EDGE_THERMAL_SCHEMA.palette?.visibleWhen?.({ mode: 'contour' })).toBe(true);
    expect(EDGE_THERMAL_SCHEMA.palette?.visibleWhen?.({ mode: 'edge' })).toBe(false);
    expect(EDGE_THERMAL_SCHEMA.palette?.visibleWhen?.({ mode: 'cyanotype' })).toBe(false);

    expect(EDGE_THERMAL_SCHEMA.contourSteps?.visibleWhen?.({ mode: 'contour' })).toBe(true);
    expect(EDGE_THERMAL_SCHEMA.contourSteps?.visibleWhen?.({ mode: 'thermal' })).toBe(false);

    expect(EDGE_THERMAL_SCHEMA.edgeRadius?.visibleWhen?.({ mode: 'edge' })).toBe(true);
    expect(EDGE_THERMAL_SCHEMA.edgeRadius?.visibleWhen?.({ mode: 'thermal' })).toBe(false);

    expect(
      EDGE_THERMAL_SCHEMA.bgColor?.visibleWhen?.({ mode: 'edge', edgeBlend: 'solid' }),
    ).toBe(true);
    expect(
      EDGE_THERMAL_SCHEMA.bgColor?.visibleWhen?.({ mode: 'edge', edgeBlend: 'screen' }),
    ).toBe(false);
  });
});
