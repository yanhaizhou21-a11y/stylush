import { clearTypeSdfCache } from '../core/typeSdf';
import type { Effect } from '../core/types';
import { acidGraphicsEffect } from './acidGraphics';
import { anthropomorphicPosterEffect } from './anthropomorphicPoster';
import { asciiEffect } from './ascii';
import { auraGradientEffect } from './auraGradient';
import { bioContoursEffect, clearBioFieldCache } from './bioContours';
import { brutalistPosterEffect } from './brutalistPoster';
import { chromeTypeEffect } from './chromeType';
import { constructivistEffect } from './constructivist';
import { contourEffect } from './contour';
import { cvTelemetryEffect } from './cvTelemetry';
import { cyanotypeEffect } from './cyanotype';
import { depthHeadlineEffect } from './depthHeadline';
import { dieCutEffect } from './dieCut';
import { ditherEffect } from './dither';
import { duotoneEffect } from './duotone';
import { echoTunnelEffect } from './echoTunnel';
import { edgeThermalEffect } from './edgeThermal';
import { extrudeTypeEffect } from './extrudeType';
import { fractalGlassEffect } from './fractalGlass';
import { fragmentSlitEffect } from './fragmentSlit';
import { frostedGlassEffect } from './frostedGlass';
import { gildedNocturneEffect } from './gildedNocturne';
import { grainEffect } from './grain';
import { halftoneEffect } from './halftone';
import { inlineCutoutEffect } from './inlineCutout';
import { kaleidoscopeEffect } from './kaleidoscope';
import { lineScanEffect } from './lineScan';
import { liquidWarpEffect } from './liquidWarp';
import { clearMicroetchingCache, microetchingEffect } from './microetching';
import { modularTypeEffect } from './modularType';
import { opArtEffect } from './opArt';
import { pixelSortEffect } from './pixelSort';
import { radialTypeEffect } from './radialType';
import { rebusEffect } from './rebus';
import { rgbSplitEffect } from './rgbSplit';
import { risographEffect } from './risograph';
import { slitScanVariantsEffect } from './slitScanVariants';
import { strokeRepeatEffect } from './strokeRepeat';
import { swissGridEffect } from './swissGrid';
import { typeMaskEffect } from './typeMask';
import { typeWarpEffect } from './typeWarp';
import { vhsXeroxEffect } from './vhsXerox';
import { voronoiEffect } from './voronoi';

export type RegisteredEffect = Effect<Record<string, unknown>>;

export const EFFECTS: Readonly<Record<string, RegisteredEffect>> = {
  [fragmentSlitEffect.id]: fragmentSlitEffect as unknown as RegisteredEffect,
  [inlineCutoutEffect.id]: inlineCutoutEffect as unknown as RegisteredEffect,
  [halftoneEffect.id]: halftoneEffect as unknown as RegisteredEffect,
  [ditherEffect.id]: ditherEffect as unknown as RegisteredEffect,
  [rgbSplitEffect.id]: rgbSplitEffect as unknown as RegisteredEffect,
  [duotoneEffect.id]: duotoneEffect as unknown as RegisteredEffect,
  [grainEffect.id]: grainEffect as unknown as RegisteredEffect,
  [risographEffect.id]: risographEffect as unknown as RegisteredEffect,
  [pixelSortEffect.id]: pixelSortEffect as unknown as RegisteredEffect,
  [asciiEffect.id]: asciiEffect as unknown as RegisteredEffect,
  [liquidWarpEffect.id]: liquidWarpEffect as unknown as RegisteredEffect,
  [vhsXeroxEffect.id]: vhsXeroxEffect as unknown as RegisteredEffect,
  [contourEffect.id]: contourEffect as unknown as RegisteredEffect,
  [lineScanEffect.id]: lineScanEffect as unknown as RegisteredEffect,
  [voronoiEffect.id]: voronoiEffect as unknown as RegisteredEffect,
  [kaleidoscopeEffect.id]: kaleidoscopeEffect as unknown as RegisteredEffect,
  [edgeThermalEffect.id]: edgeThermalEffect as unknown as RegisteredEffect,
  [dieCutEffect.id]: dieCutEffect as unknown as RegisteredEffect,
  [typeMaskEffect.id]: typeMaskEffect as unknown as RegisteredEffect,
  [radialTypeEffect.id]: radialTypeEffect as unknown as RegisteredEffect,
  [echoTunnelEffect.id]: echoTunnelEffect as unknown as RegisteredEffect,
  [strokeRepeatEffect.id]: strokeRepeatEffect as unknown as RegisteredEffect,
  [typeWarpEffect.id]: typeWarpEffect as unknown as RegisteredEffect,
  [chromeTypeEffect.id]: chromeTypeEffect as unknown as RegisteredEffect,
  [extrudeTypeEffect.id]: extrudeTypeEffect as unknown as RegisteredEffect,
  [depthHeadlineEffect.id]: depthHeadlineEffect as unknown as RegisteredEffect,
  [auraGradientEffect.id]: auraGradientEffect as unknown as RegisteredEffect,
  [frostedGlassEffect.id]: frostedGlassEffect as unknown as RegisteredEffect,
  [slitScanVariantsEffect.id]: slitScanVariantsEffect as unknown as RegisteredEffect,
  [cvTelemetryEffect.id]: cvTelemetryEffect as unknown as RegisteredEffect,
  [swissGridEffect.id]: swissGridEffect as unknown as RegisteredEffect,
  [fractalGlassEffect.id]: fractalGlassEffect as unknown as RegisteredEffect,
  [rebusEffect.id]: rebusEffect as unknown as RegisteredEffect,
  [modularTypeEffect.id]: modularTypeEffect as unknown as RegisteredEffect,
  [brutalistPosterEffect.id]: brutalistPosterEffect as unknown as RegisteredEffect,
  [anthropomorphicPosterEffect.id]: anthropomorphicPosterEffect as unknown as RegisteredEffect,
  [opArtEffect.id]: opArtEffect as unknown as RegisteredEffect,
  [acidGraphicsEffect.id]: acidGraphicsEffect as unknown as RegisteredEffect,
  [constructivistEffect.id]: constructivistEffect as unknown as RegisteredEffect,
  [cyanotypeEffect.id]: cyanotypeEffect as unknown as RegisteredEffect,
  [bioContoursEffect.id]: bioContoursEffect as unknown as RegisteredEffect,
  [microetchingEffect.id]: microetchingEffect as unknown as RegisteredEffect,
  [gildedNocturneEffect.id]: gildedNocturneEffect as unknown as RegisteredEffect,
};

export function getEffectById(id: string): RegisteredEffect | undefined {
  return EFFECTS[id];
}

export function listEffects(): RegisteredEffect[] {
  return Object.values(EFFECTS);
}

export function clearEffectCaches(): void {
  clearBioFieldCache();
  clearMicroetchingCache();
  clearTypeSdfCache();
}
