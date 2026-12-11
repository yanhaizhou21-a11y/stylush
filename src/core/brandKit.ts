import type { CanvasGradientConfig } from './blankCanvas';
import { relativeLuminance } from './colorUtils';
import type { StudioTypeFont } from './typeSdf';

export interface BrandKitPalette {
  ground: string;
  surface: string;
  ink: string;
  primary: string;
  accent: string;
}

export interface BrandKitTypography {
  displayFont: StudioTypeFont;
  bodyFont: StudioTypeFont;
  monoFont: 'IBM Plex Mono' | 'JetBrains Mono';
}

export interface BrandKit {
  id: string;
  name: string;
  tagline: string;
  website: string;
  monogram: string;
  palette: BrandKitPalette;
  typography: BrandKitTypography;
  updatedAt: number;
}

export const DEFAULT_BRAND_KIT: BrandKit = {
  id: 'default-stylush-kit',
  name: 'Atelier Meridian',
  tagline: 'Generative print systems and kinetic identity',
  website: 'meridian.studio',
  monogram: 'AM',
  palette: {
    ground: '#f9f9f9',
    surface: '#ffffff',
    ink: '#111321',
    primary: '#214aff',
    accent: '#9984d8',
  },
  typography: {
    displayFont: 'Clash Grotesk',
    bodyFont: 'Switzer',
    monoFont: 'IBM Plex Mono',
  },
  updatedAt: 0,
};

export function computeContrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function buildBrandKitGradientPatch(
  kit: BrandKit,
): Partial<CanvasGradientConfig> {
  return {
    from: kit.palette.ground,
    mid: kit.palette.primary,
    to: kit.palette.ink,
    useMid: true,
    stops: [
      { id: 'bk-0', offset: 0, color: kit.palette.ground },
      { id: 'bk-1', offset: 0.5, color: kit.palette.primary },
      { id: 'bk-2', offset: 0.8, color: kit.palette.accent },
      { id: 'bk-3', offset: 1, color: kit.palette.ink },
    ],
  };
}

/**
 * Maps a BrandKit's colors & typography onto matching parameters of the active effect layer.
 */
export function buildBrandKitLayerPatch(
  kit: BrandKit,
  currentParams: Record<string, unknown>,
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  const { palette, typography } = kit;

  if ('bgColor' in currentParams) patch.bgColor = palette.ground;
  if ('paperColor' in currentParams) patch.paperColor = palette.surface;
  if ('inkColor' in currentParams) patch.inkColor = palette.ink;
  if ('lineColor' in currentParams) patch.lineColor = palette.ink;
  if ('headlineColor' in currentParams) patch.headlineColor = palette.ink;
  if ('faceColor' in currentParams) patch.faceColor = palette.surface;
  if ('sideColor' in currentParams) patch.sideColor = palette.primary;
  if ('sideEndColor' in currentParams) patch.sideEndColor = palette.ink;
  if ('accentColor' in currentParams) patch.accentColor = palette.accent;
  if ('strokeColor' in currentParams) patch.strokeColor = palette.accent;
  if ('outlineColor' in currentParams) patch.outlineColor = palette.ink;
  if ('shadowColor' in currentParams) patch.shadowColor = palette.ink;
  if ('highlightColor' in currentParams) patch.highlightColor = palette.accent;

  if ('fontFamily' in currentParams) {
    const val = String(currentParams.fontFamily);
    if (val === 'IBM Plex Mono' || val === 'JetBrains Mono') {
      patch.fontFamily = typography.monoFont;
    } else {
      patch.fontFamily = typography.displayFont;
    }
  }

  return patch;
}
