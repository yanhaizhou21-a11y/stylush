import { describe, expect, it } from 'vitest';
import {
  buildBrandKitGradientPatch,
  buildBrandKitLayerPatch,
  computeContrastRatio,
  DEFAULT_BRAND_KIT,
} from './brandKit';
import { buildGradientStops } from './blankCanvas';
import { GRADIENT_ORB_PRESETS, TWO_TONE_PRESETS } from './gradientPresets';
import {
  computeTemplateFrame,
  DEFAULT_OVERLAY_SETTINGS,
  OVERLAY_TEMPLATE_CATALOG,
  sanitizeOverlaySettings,
} from './overlayTemplates';
import { useStudioStore } from '../state/studioStore';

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

  it('lists 5 pro print/editorial systems plus Canvas Only', () => {
    expect(OVERLAY_TEMPLATE_CATALOG).toHaveLength(6);
    expect(OVERLAY_TEMPLATE_CATALOG.map((t) => t.id)).toEqual([
      'off',
      'swiss-poster',
      'monograph-cover',
      'vinyl-jacket',
      'brand-specimen',
      'gallery-triptych',
    ]);
  });

  it('clamps out-of-range overlay settings and rejects NaN', () => {
    const clean = sanitizeOverlaySettings(DEFAULT_OVERLAY_SETTINGS, {
      marginScale: 99,
      typeScale: Number.NaN,
      scrimStrength: -5,
    });
    expect(clean.marginScale).toBe(1.6);
    expect(clean.typeScale).toBe(DEFAULT_OVERLAY_SETTINGS.typeScale);
    expect(clean.scrimStrength).toBe(0);
  });

  it('computes aspect-locked print frames without clipping', () => {
    const squareOnWide = computeTemplateFrame(1600, 900, '1:1');
    expect(squareOnWide.isLetterboxed).toBe(true);
    expect(Math.round(squareOnWide.w)).toBe(Math.round(squareOnWide.h));
    expect(squareOnWide.x).toBeGreaterThan(0);

    const nativeFrame = computeTemplateFrame(1200, 1600, 'auto');
    expect(nativeFrame.isLetterboxed).toBe(false);
    expect(nativeFrame.w).toBe(1200);
    expect(nativeFrame.h).toBe(1600);
  });

  it('records template selection and settings inside studioStore undo/redo', () => {
    const s = useStudioStore.getState();
    s.setActiveOverlayId('off');
    useStudioStore.setState({ past: [], future: [] });

    useStudioStore.getState().setActiveOverlayId('swiss-poster');
    useStudioStore.getState().updateOverlaySettings({ aspect: '3:4', marginScale: 1.3 });
    expect(useStudioStore.getState().activeOverlayId).toBe('swiss-poster');
    expect(useStudioStore.getState().overlaySettings.aspect).toBe('3:4');

    useStudioStore.getState().undo();
    expect(useStudioStore.getState().overlaySettings.aspect).toBe('auto');

    useStudioStore.getState().undo();
    expect(useStudioStore.getState().activeOverlayId).toBe('off');

    useStudioStore.getState().redo();
    expect(useStudioStore.getState().activeOverlayId).toBe('swiss-poster');
  });
});
