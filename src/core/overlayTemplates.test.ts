import { describe, expect, it } from 'vitest';
import {
  buildBrandKitGradientPatch,
  buildBrandKitLayerPatch,
  computeContrastRatio,
  DEFAULT_BRAND_KIT,
} from './brandKit';
import { buildGradientStops } from './blankCanvas';
import { GRADIENT_ORB_PRESETS, TWO_TONE_PRESETS } from './gradientPresets';
import { OVERLAY_TEMPLATE_CATALOG } from './overlayTemplates';

describe('gradientPresets, brandKit & overlayTemplates', () => {
  it('provides 20 gradient orbs and 12 two-tone presets', () => {
    expect(GRADIENT_ORB_PRESETS).toHaveLength(20);
    expect(TWO_TONE_PRESETS).toHaveLength(12);
    for (const orb of GRADIENT_ORB_PRESETS) {
      expect(orb.stops.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('builds dynamic multi-stop gradients and preserves conic wrap', () => {
    const stops = buildGradientStops({
      from: '#000000',
      to: '#ffffff',
      mid: '#9984d8',
      useMid: false,
      type: 'conic',
      stops: [
        { id: '1', offset: 0, color: '#ff4a00' },
        { id: '2', offset: 0.5, color: '#8a63ff' },
        { id: '3', offset: 1, color: '#214aff' },
      ],
    });
    expect(stops[0].color).toBe('#ff4a00');
    expect(stops[stops.length - 1].color).toBe('#ff4a00');
  });

  it('computes WCAG contrast and builds brand kit patches cleanly', () => {
    const ratio = computeContrastRatio('#111321', '#f9f9f9');
    expect(ratio).toBeGreaterThan(15);

    const gradPatch = buildBrandKitGradientPatch(DEFAULT_BRAND_KIT);
    expect(gradPatch.stops).toHaveLength(4);

    const layerPatch = buildBrandKitLayerPatch(DEFAULT_BRAND_KIT, {
      bgColor: '#000000',
      inkColor: '#ffffff',
      fontFamily: 'Inter',
    });
    expect(layerPatch.bgColor).toBe(DEFAULT_BRAND_KIT.palette.ground);
    expect(layerPatch.inkColor).toBe(DEFAULT_BRAND_KIT.palette.ink);
    expect(layerPatch.fontFamily).toBe(DEFAULT_BRAND_KIT.typography.displayFont);
  });

  it('lists all 9 overlay templates including Brand Guidelines', () => {
    expect(OVERLAY_TEMPLATE_CATALOG).toHaveLength(9);
    expect(OVERLAY_TEMPLATE_CATALOG.some((t) => t.id === 'brand-guidelines')).toBe(true);
  });
});
