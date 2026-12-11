import { clamp } from '../core/colorUtils';
import { segmentSubjectMask } from '../core/segmentation';
import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { type GlUniformValue, runFragmentShader } from '../core/webgl2';
import CYANOTYPE_FRAG from './cyanotype/cyanotype.frag.glsl?raw';

export type CyanotypeMode = 'positive' | 'photogram' | 'segmented';
export type CyanotypeBorderShape = 'rect' | 'oval';

export const CYANOTYPE_PAPER_HEX = '#F4F5F0';

export interface CyanotypeParams extends Record<string, unknown> {
  mode: CyanotypeMode;
  backgroundStrip: boolean;
  exposure: number;
  contrast: number;
  bleach: number;
  uvBloom: number;
  grainIntensity: number;
  grainScale: number;
  pooling: number;
  borderEnabled: boolean;
  borderShape: CyanotypeBorderShape;
  borderMargin: number;
  borderRoughness: number;
}

export const CYANOTYPE_DEFAULTS: CyanotypeParams = {
  mode: 'photogram',
  backgroundStrip: false,
  exposure: 0.1,
  contrast: 120,
  bleach: 15,
  uvBloom: 20,
  grainIntensity: 35,
  grainScale: 1.25,
  pooling: 45,
  borderEnabled: true,
  borderShape: 'rect',
  borderMargin: 6,
  borderRoughness: 55,
};

export const CYANOTYPE_SCHEMA: ParamSchema<CyanotypeParams> = {
  mode: {
    type: 'select',
    group: 'Exposure & Chemistry',
    label: 'Exposure Mode',
    options: [
      { value: 'positive', label: 'Positive' },
      { value: 'photogram', label: 'Photogram' },
      { value: 'segmented', label: 'Subject Cutout' },
    ],
  },
  backgroundStrip: {
    type: 'toggle',
    group: 'Exposure & Chemistry',
    label: 'Background Strip (MediaPipe)',
    description: 'Isolate subject over solid coated emulsion',
    visibleWhen: (p) => p.mode !== 'segmented',
  },
  exposure: {
    type: 'slider',
    group: 'Exposure & Chemistry',
    label: 'Exposure',
    min: -1.5,
    max: 1.5,
    step: 0.05,
    format: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)} EV`,
  },
  contrast: {
    type: 'slider',
    group: 'Exposure & Chemistry',
    label: 'Contrast',
    min: 50,
    max: 200,
    step: 5,
    unit: '%',
  },
  bleach: {
    type: 'slider',
    group: 'Exposure & Chemistry',
    label: 'Highlight Bleach',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  uvBloom: {
    type: 'slider',
    group: 'Exposure & Chemistry',
    label: 'UV Contact Bloom',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  grainIntensity: {
    type: 'slider',
    group: 'Paper & Pooling',
    label: 'Paper Grain',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  grainScale: {
    type: 'slider',
    group: 'Paper & Pooling',
    label: 'Fiber Scale',
    min: 0.5,
    max: 3,
    step: 0.25,
    format: (v) => `${v.toFixed(2)}×`,
  },
  pooling: {
    type: 'slider',
    group: 'Paper & Pooling',
    label: 'Chemical Pooling',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  borderEnabled: {
    type: 'toggle',
    group: 'Hand-Coated Border',
    label: 'Hand-Coated Border',
  },
  borderShape: {
    type: 'segmented',
    group: 'Hand-Coated Border',
    label: 'Coat Shape',
    options: [
      { value: 'rect', label: 'Rectangle' },
      { value: 'oval', label: 'Oval' },
    ],
    visibleWhen: (p) => Boolean(p.borderEnabled),
  },
  borderMargin: {
    type: 'slider',
    group: 'Hand-Coated Border',
    label: 'Border Margin',
    min: 2,
    max: 25,
    step: 1,
    unit: '%',
    visibleWhen: (p) => Boolean(p.borderEnabled),
  },
  borderRoughness: {
    type: 'slider',
    group: 'Hand-Coated Border',
    label: 'Edge Roughness',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
    visibleWhen: (p) => Boolean(p.borderEnabled),
  },
};

export const CYANOTYPE_PRESETS: ReadonlyArray<EffectPreset<CyanotypeParams>> = [
  {
    id: 'botanicalPhotogram',
    label: 'Botanical Photogram',
    subtitle: 'Chalky white contact print',
    params: {
      mode: 'photogram',
      backgroundStrip: false,
      exposure: 0.15,
      contrast: 125,
      bleach: 20,
      uvBloom: 25,
      grainIntensity: 35,
      grainScale: 1.25,
      pooling: 50,
      borderEnabled: true,
      borderShape: 'rect',
      borderMargin: 6,
      borderRoughness: 60,
    },
  },
  {
    id: 'prussianPositive',
    label: 'Prussian Positive',
    subtitle: 'Classic ferric negative print',
    params: {
      mode: 'positive',
      backgroundStrip: false,
      exposure: 0.0,
      contrast: 115,
      bleach: 10,
      uvBloom: 15,
      grainIntensity: 30,
      grainScale: 1.0,
      pooling: 40,
      borderEnabled: true,
      borderShape: 'rect',
      borderMargin: 7,
      borderRoughness: 45,
    },
  },
  {
    id: 'subjectCutout',
    label: 'Subject Cutout',
    subtitle: 'MediaPipe isolated wash',
    params: {
      mode: 'segmented',
      backgroundStrip: true,
      exposure: 0.1,
      contrast: 120,
      bleach: 15,
      uvBloom: 30,
      grainIntensity: 35,
      grainScale: 1.25,
      pooling: 55,
      borderEnabled: true,
      borderShape: 'rect',
      borderMargin: 6,
      borderRoughness: 55,
    },
  },
  {
    id: 'sunBleachedRag',
    label: 'Sun-Bleached Rag',
    subtitle: 'Overexposed pale cotton',
    params: {
      mode: 'positive',
      backgroundStrip: false,
      exposure: 0.45,
      contrast: 105,
      bleach: 55,
      uvBloom: 35,
      grainIntensity: 50,
      grainScale: 1.5,
      pooling: 30,
      borderEnabled: true,
      borderShape: 'oval',
      borderMargin: 9,
      borderRoughness: 70,
    },
  },
  {
    id: 'deepPrussianWash',
    label: 'Deep Prussian Wash',
    subtitle: 'Heavy hand-brushed iron salt',
    params: {
      mode: 'photogram',
      backgroundStrip: false,
      exposure: -0.2,
      contrast: 140,
      bleach: 5,
      uvBloom: 15,
      grainIntensity: 40,
      grainScale: 1.25,
      pooling: 75,
      borderEnabled: true,
      borderShape: 'rect',
      borderMargin: 5,
      borderRoughness: 75,
    },
  },
];

const MODE_INDEX: Record<CyanotypeMode, number> = {
  positive: 0,
  photogram: 1,
  segmented: 2,
};

const BORDER_SHAPE_INDEX: Record<CyanotypeBorderShape, number> = {
  rect: 0,
  oval: 1,
};

export interface BuildCyanotypeUniformsOptions {
  seed?: number;
  useMask?: boolean;
  renderPass?: 0 | 1 | 2;
}

/** Converts CyanotypeParams into clamped WebGL2 shader uniforms. */
export function buildCyanotypeUniforms(
  params: CyanotypeParams,
  options: BuildCyanotypeUniformsOptions = {},
): Record<string, GlUniformValue> {
  const seed = Number.isFinite(options.seed) ? (options.seed as number) : 0;
  const renderPass = options.renderPass ?? 0;
  return {
    uUseMask: options.useMask ? 1 : 0,
    uMode: MODE_INDEX[params.mode] ?? 1,
    uExposure: clamp(params.exposure, -1.5, 1.5),
    uContrast: clamp(params.contrast / 100, 0.5, 2.0),
    uBleach: clamp(params.bleach / 100, 0, 1),
    uUvBloom: clamp(params.uvBloom / 100, 0, 1),
    uGrainIntensity: clamp(params.grainIntensity / 100, 0, 1),
    uGrainScale: clamp(params.grainScale, 0.5, 3.0),
    uPooling: clamp(params.pooling / 100, 0, 1),
    uBorderEnabled: params.borderEnabled ? 1 : 0,
    uBorderShape: BORDER_SHAPE_INDEX[params.borderShape] ?? 0,
    uBorderMargin: clamp(params.borderMargin / 100, 0.02, 0.25),
    uBorderRoughness: clamp(params.borderRoughness / 100, 0, 1),
    uSeed: seed,
    uRenderPass: renderPass,
  };
}

const segMaskCache = new WeakMap<ImageBitmap, OffscreenCanvas>();

async function getOrComputeSegMaskCanvas(
  source: ImageBitmap,
): Promise<OffscreenCanvas | null> {
  const cached = segMaskCache.get(source);
  if (cached) return cached;

  const seg = await segmentSubjectMask(source);
  const canvas = new OffscreenCanvas(seg.width, seg.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const imgData = ctx.createImageData(seg.width, seg.height);
  const out = imgData.data;
  for (let i = 0; i < seg.maskData.length; i++) {
    const v = seg.maskData[i] ?? 0;
    const o = i * 4;
    out[o] = v;
    out[o + 1] = v;
    out[o + 2] = v;
    out[o + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
  segMaskCache.set(source, canvas);
  return canvas;
}

/**
 * Executes a single cyanotype WebGL2 pass (`0` = composite, `1` = emulsion only, `2` = border mask).
 */
export async function renderCyanotypePass(
  ctx: EffectContext<CyanotypeParams>,
  renderPass: 0 | 1 | 2 = 0,
): Promise<void> {
  const needsSegMask =
    ctx.params.mode === 'segmented' || Boolean(ctx.params.backgroundStrip);
  const segCanvas = needsSegMask ? await getOrComputeSegMaskCanvas(ctx.source) : null;

  runFragmentShader({
    source: ctx.source,
    fragmentSource: CYANOTYPE_FRAG,
    out: ctx.out,
    mask: ctx.mask,
    scope: ctx.scope,
    extraTexture: segCanvas,
    uniforms: buildCyanotypeUniforms(ctx.params, {
      seed: ctx.rng() * 1000,
      useMask: Boolean(segCanvas),
      renderPass,
    }),
  });
}

export const cyanotypeEffect: Effect<CyanotypeParams> = {
  id: 'cyanotype',
  name: 'Solar Cyanotype',
  category: 'color',
  params: CYANOTYPE_SCHEMA,
  defaults: CYANOTYPE_DEFAULTS,
  presets: CYANOTYPE_PRESETS,

  async render(ctx: EffectContext<CyanotypeParams>): Promise<void> {
    await renderCyanotypePass(ctx, 0);
  },
};
