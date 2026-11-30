import { describe, expect, it } from 'vitest';
import { sanitizeParams, validateParamDefaults } from './paramSchema';
import type { ParamSchema } from './types';

interface SampleParams extends Record<string, unknown> {
  depth: number;
  scale: number;
  mode: 'bsp' | 'quad';
  enabled: boolean;
  label: string;
  voidColor: string;
}

const sampleSchema: ParamSchema<SampleParams> = {
  depth: { type: 'slider', label: 'Depth', min: 3, max: 8, step: 1 },
  scale: { type: 'slider', label: 'Scale', min: 0.6, max: 1.8, step: 0.05 },
  mode: {
    type: 'segmented',
    label: 'Mode',
    options: [
      { value: 'bsp', label: 'BSP' },
      { value: 'quad', label: 'Quad' },
    ],
  },
  enabled: { type: 'toggle', label: 'Enabled' },
  label: { type: 'text', label: 'Label' },
  voidColor: { type: 'color', label: 'Void' },
};

const sampleDefaults: SampleParams = {
  depth: 6,
  scale: 1.0,
  mode: 'bsp',
  enabled: true,
  label: 'DIGITAL',
  voidColor: '#ffffff',
};

describe('ParamSchema helpers', () => {
  it('round-trips defaults cleanly through validateParamDefaults', () => {
    const validated = validateParamDefaults(sampleSchema, sampleDefaults);
    expect(validated).toEqual(sampleDefaults);
  });

  it('clamps out-of-range sliders and snaps to step', () => {
    const sanitized = sanitizeParams(sampleSchema, sampleDefaults, {
      depth: 99,
      scale: 0.1,
    });
    expect(sanitized.depth).toBe(8);
    expect(sanitized.scale).toBe(0.6);

    const snapped = sanitizeParams(sampleSchema, sampleDefaults, {
      scale: 1.13,
    });
    expect(snapped.scale).toBe(1.15);
  });

  it('falls back to default for invalid select/segmented options', () => {
    const sanitized = sanitizeParams(sampleSchema, sampleDefaults, {
      mode: 'hexgrid',
    });
    expect(sanitized.mode).toBe('bsp');
  });

  it('coerces toggles and preserves valid text/color strings', () => {
    const sanitized = sanitizeParams(sampleSchema, sampleDefaults, {
      enabled: 'false',
      label: 'SWISS',
      voidColor: '#09090b',
    });
    expect(sanitized.enabled).toBe(false);
    expect(sanitized.label).toBe('SWISS');
    expect(sanitized.voidColor).toBe('#09090b');
  });
});
