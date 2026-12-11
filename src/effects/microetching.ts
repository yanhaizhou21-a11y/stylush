import { clamp01 } from '../core/colorUtils';
import { createRNG } from '../core/rng';
import { computeStructureTensorField } from '../core/structureField';
import type {
  Effect,
  EffectContext,
  EffectPreset,
  ParamSchema,
  StructureFieldData,
} from '../core/types';
import { type GlUniformValue, runFragmentShader } from '../core/webgl2';

export type MicroetchingSourceMode = 'auto' | 'image' | 'procedural';
export type MicroetchingFinish =
  | 'roseGold'
  | 'goldLeaf'
  | 'silverpoint'
  | 'iridescent'
  | 'sourceChroma';

export interface MicroetchingParams extends Record<string, unknown> {
  sourceMode: MicroetchingSourceMode;
  fiberDensity: number;
  fiberLength: number;
  fiberWidth: number;
  fieldSmooth: number;
  branching: number;
  curlTurbulence: number;
  lightAngle: number;
  specularSheen: number;
  metallicFinish: MicroetchingFinish;
  plateGrid: number;
  glow: number;
  mix: number;
}

export const MICROETCHING_DEFAULTS: MicroetchingParams = {
  sourceMode: 'auto',
  fiberDensity: 5250,
  fiberLength: 58,
  fiberWidth: 0.95,
  fieldSmooth: 3,
  branching: 45,
  curlTurbulence: 22,
  lightAngle: 40,
  specularSheen: 82,
  metallicFinish: 'roseGold',
  plateGrid: 18,
  glow: 36,
  mix: 100,
};

export const MICROETCHING_SCHEMA: ParamSchema<MicroetchingParams> = {
  sourceMode: {
    type: 'segmented',
    group: 'Tractography',
    label: 'Source Mode',
    options: [
      { value: 'auto', label: 'Auto' },
      { value: 'image', label: 'Image' },
      { value: 'procedural', label: 'Neural' },
    ],
  },
  fiberDensity: {
    type: 'slider',
    group: 'Tractography',
    label: 'Fiber Density',
    min: 1500,
    max: 10000,
    step: 250,
  },
  fiberLength: {
    type: 'slider',
    group: 'Tractography',
    label: 'Tract Length',
    min: 12,
    max: 120,
    step: 2,
    unit: 'px',
  },
  fiberWidth: {
    type: 'slider',
    group: 'Tractography',
    label: 'Etch Needle Width',
    min: 0.5,
    max: 2.5,
    step: 0.05,
    format: (v) => `${v.toFixed(2)}px`,
  },
  fieldSmooth: {
    type: 'slider',
    group: 'Tractography',
    label: 'Tensor Smoothness',
    min: 1,
    max: 8,
    step: 1,
    triggersScan: true,
  },
  branching: {
    type: 'slider',
    group: 'Tractography',
    label: 'Dendritic Arbor',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  curlTurbulence: {
    type: 'slider',
    group: 'Tractography',
    label: 'Curl Turbulence',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  metallicFinish: {
    type: 'select',
    group: 'Reflective Foil',
    label: 'Metallic Leaf',
    options: [
      { value: 'roseGold', label: 'Self-Reflected Rose Gold' },
      { value: 'goldLeaf', label: '24K Gold Leaf' },
      { value: 'silverpoint', label: 'Neural Silverpoint' },
      { value: 'iridescent', label: 'Iridescent Axon' },
      { value: 'sourceChroma', label: 'Source Metallic' },
    ],
  },
  lightAngle: {
    type: 'slider',
    group: 'Reflective Foil',
    label: 'Specular Light Angle',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
  },
  specularSheen: {
    type: 'slider',
    group: 'Reflective Foil',
    label: 'Anisotropic Sheen',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  plateGrid: {
    type: 'slider',
    group: 'Reflective Foil',
    label: 'Etched Plate Grid',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  glow: {
    type: 'slider',
    group: 'Reflective Foil',
    label: 'Specular Glow',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  mix: {
    type: 'slider',
    group: 'Reflective Foil',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const MICROETCHING_PRESETS: ReadonlyArray<EffectPreset<MicroetchingParams>> = [
  {
    id: 'self-reflected-rose',
    label: 'Self Reflected Rose',
    subtitle: 'Anisotropic rose-gold neural microetching',
    params: {
      sourceMode: 'auto',
      fiberDensity: 5500,
      fiberLength: 64,
      fiberWidth: 0.9,
      branching: 55,
      curlTurbulence: 22,
      lightAngle: 40,
      specularSheen: 86,
      metallicFinish: 'roseGold',
      plateGrid: 20,
      glow: 38,
      mix: 100,
    },
  },
  {
    id: 'gold-leaf-cortex',
    label: '24K Gold Leaf',
    subtitle: 'Warm gilded etching on void black',
    params: {
      sourceMode: 'auto',
      fiberDensity: 4750,
      fiberLength: 56,
      fiberWidth: 1.0,
      branching: 45,
      curlTurbulence: 18,
      lightAngle: 315,
      specularSheen: 84,
      metallicFinish: 'goldLeaf',
      plateGrid: 24,
      glow: 32,
      mix: 100,
    },
  },
  {
    id: 'neural-silverpoint',
    label: 'Neural Silverpoint',
    subtitle: 'Cool platinum hairlines with crisp sheen',
    params: {
      sourceMode: 'image',
      fiberDensity: 6500,
      fiberLength: 48,
      fiberWidth: 0.8,
      branching: 35,
      curlTurbulence: 12,
      lightAngle: 120,
      specularSheen: 90,
      metallicFinish: 'silverpoint',
      plateGrid: 12,
      glow: 26,
      mix: 100,
    },
  },
  {
    id: 'iridescent-axons',
    label: 'Iridescent Axons',
    subtitle: 'Prismatic oil-slick tractography',
    params: {
      sourceMode: 'auto',
      fiberDensity: 5250,
      fiberLength: 72,
      fiberWidth: 0.95,
      branching: 60,
      curlTurbulence: 28,
      lightAngle: 65,
      specularSheen: 92,
      metallicFinish: 'iridescent',
      plateGrid: 10,
      glow: 46,
      mix: 100,
    },
  },
  {
    id: 'chromatic-tractography',
    label: 'Source Metallic',
    subtitle: 'Etched photo color anodized strands',
    params: {
      sourceMode: 'image',
      fiberDensity: 6000,
      fiberLength: 52,
      fiberWidth: 1.0,
      branching: 40,
      curlTurbulence: 16,
      lightAngle: 45,
      specularSheen: 78,
      metallicFinish: 'sourceChroma',
      plateGrid: 0,
      glow: 26,
      mix: 100,
    },
  },
];

const FINISH_INDEX: Record<MicroetchingFinish, number> = {
  roseGold: 0,
  goldLeaf: 1,
  silverpoint: 2,
  iridescent: 3,
  sourceChroma: 4,
};

export function buildMicroetchingUniforms(
  params: MicroetchingParams,
): Record<string, GlUniformValue> {
  return {
    u_lightRad: ((params.lightAngle % 360) * Math.PI) / 180,
    u_sheen: clamp01(params.specularSheen / 100),
    u_finish: FINISH_INDEX[params.metallicFinish] ?? 0,
    u_plateGrid: clamp01(params.plateGrid / 100),
    u_glow: clamp01(params.glow / 100),
    u_mix: clamp01(params.mix / 100),
  };
}

/**
 * Procedural analytical neural-tract envelope & tangent field inspired by sagittal brain microetching:
 * sweeping cortical folds, central radiating white-matter stem, and upper-right dendritic arbor.
 */
function sampleProceduralNeuralField(nx: number, ny: number): {
  tx: number;
  ty: number;
  density: number;
  isCrown: boolean;
} {
  // Primary cortical shell centered around (0.48, 0.50)
  const cx = (nx - 0.52) * 1.05;
  const cy = (ny - 0.51) * 0.92;
  const r = Math.hypot(cx, cy);
  const theta = Math.atan2(cy, cx);

  // Gyri / sulci ruffled perimeter modulation
  const fold1 = Math.sin(theta * 11.0 + Math.cos(theta * 3.0) * 1.4) * 0.038;
  const fold2 = Math.sin(theta * 23.0 + 1.1) * 0.014;
  // Stem opening on the right side
  const stemGap = Math.exp(-Math.pow(theta / 0.28, 2)) * 0.14;
  const shellR = 0.36 + fold1 + fold2 + stemGap;

  // Secondary cerebellum-like arbor lobe on upper-right
  const cbDx = nx - 0.77;
  const cbDy = ny - 0.31;
  const cbR = Math.hypot(cbDx * 1.25, cbDy * 0.95);
  const cbTheta = Math.atan2(cbDy, cbDx);
  const cbShell = 0.165 + Math.sin(cbTheta * 9.0) * 0.015;

  const inMain = r < shellR && nx < 0.95;
  const inArbor = cbR < cbShell;

  if (!inMain && !inArbor) {
    return { tx: 1, ty: 0, density: 0, isCrown: false };
  }

  if (inArbor && cbR < r * 0.72) {
    const curl = Math.sin(cbTheta * 5.0 + cbR * 22.0) * 0.35;
    const ang = cbTheta + curl;
    return {
      tx: Math.cos(ang),
      ty: Math.sin(ang),
      density: 0.72 + 0.28 * (cbR / Math.max(0.01, cbShell)),
      isCrown: cbR > cbShell * 0.45,
    };
  }

  // Sweeping tractography curves radiating from the stem hub (0.64, 0.52) outward to folded cortex
  const hubX = nx - 0.64;
  const hubY = ny - 0.52;
  const baseAng = Math.atan2(hubY, hubX);
  const wave = Math.sin(r * 16.0 + theta * 4.0) * 0.28;
  const ang = baseAng + wave;
  const rimFactor = clamp01(r / Math.max(0.05, shellR));
  return {
    tx: Math.cos(ang),
    ty: Math.sin(ang),
    density: 0.42 + 0.58 * Math.pow(rimFactor, 0.65),
    isCrown: rimFactor > 0.72,
  };
}

function sampleStructureAt(
  sf: StructureFieldData,
  nx: number,
  ny: number,
): { tx: number; ty: number; lum: number; ridge: number } {
  const fx = clamp01(nx) * (sf.width - 1);
  const fy = clamp01(ny) * (sf.height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const idx = y0 * sf.width + x0;
  return {
    tx: sf.tangentX[idx] ?? 1,
    ty: sf.tangentY[idx] ?? 0,
    lum: sf.luminance[idx] ?? 0.5,
    ridge: sf.ridgeEnergy[idx] ?? 0.3,
  };
}

interface TraceCacheEntry {
  key: string;
  canvas: OffscreenCanvas;
}

const traceCache: TraceCacheEntry[] = [];

export function clearMicroetchingCache(): void {
  while (traceCache.length > 0) {
    const entry = traceCache.pop();
    if (entry) {
      entry.canvas.width = 0;
      entry.canvas.height = 0;
    }
  }
}

export function getMicroetchingTraceCacheKey(
  width: number,
  height: number,
  sourceWidth: number,
  sourceHeight: number,
  effectiveMode: 'image' | 'procedural',
  params: MicroetchingParams,
  seedTag: string,
): string {
  return [
    width,
    height,
    sourceWidth,
    sourceHeight,
    effectiveMode,
    params.fiberDensity,
    params.fiberLength,
    params.fiberWidth,
    params.fieldSmooth,
    params.branching,
    params.curlTurbulence,
    seedTag,
  ].join('|');
}

function resolveStructureField(
  ctx: EffectContext<MicroetchingParams>,
): StructureFieldData {
  if (ctx.mask?.structureField) return ctx.mask.structureField;
  const sw = Math.min(180, ctx.source.width);
  const sh = Math.min(180, ctx.source.height);
  const probe = new OffscreenCanvas(Math.max(16, sw), Math.max(16, sh));
  const pCtx = probe.getContext('2d', { willReadFrequently: true });
  if (!pCtx) {
    return computeStructureTensorField(new Uint8ClampedArray(64), 4, 4, ctx.params.fieldSmooth);
  }
  pCtx.drawImage(ctx.source, 0, 0, probe.width, probe.height);
  const data = pCtx.getImageData(0, 0, probe.width, probe.height).data;
  return computeStructureTensorField(data, probe.width, probe.height, ctx.params.fieldSmooth);
}

/**
 * Traces anisotropic RK2 streamlines + dendritic bifurcations into a cached RGBA buffer:
 * R = encoded tangent X, G = encoded tangent Y, B = fiber brightness, A = stroke coverage.
 */
export function buildMicroetchingTraceCanvas(
  ctx: EffectContext<MicroetchingParams>,
  width: number,
  height: number,
  effectiveMode: 'image' | 'procedural',
  seedTag: string,
): OffscreenCanvas {
  const key = getMicroetchingTraceCacheKey(
    width,
    height,
    ctx.source.width,
    ctx.source.height,
    effectiveMode,
    ctx.params,
    seedTag,
  );
  const hit = traceCache.find((c) => c.key === key);
  if (hit) return hit.canvas;

  const canvas = new OffscreenCanvas(width, height);
  const tCtx = canvas.getContext('2d');
  if (!tCtx) return canvas;

  tCtx.clearRect(0, 0, width, height);
  tCtx.lineCap = 'round';

  const sf = effectiveMode === 'image' ? resolveStructureField(ctx) : null;
  const rng = createRNG(
    Math.round(ctx.rng() * 999983) ^ (paramsHash(ctx.params) & 0xffff),
  );

  const scale = width / 900;
  const baseWidth = Math.max(0.45, ctx.params.fiberWidth * scale);
  const steps = Math.max(6, Math.min(48, Math.round(ctx.params.fiberLength / 2.4)));
  const stepDist = (2.6 * scale) / Math.max(1, Math.min(width, height));
  const turbAmt = (ctx.params.curlTurbulence / 100) * 1.15;
  const branchProb = (ctx.params.branching / 100) * 0.38;
  const totalFibers = Math.round(ctx.params.fiberDensity);

  const sampleDir = (nx: number, ny: number): { tx: number; ty: number; weight: number; crown: boolean } => {
    const swirl = Math.sin(nx * 14.0 + ny * 9.0) * Math.cos(ny * 13.0 - nx * 7.0) * turbAmt;
    if (effectiveMode === 'procedural' || !sf) {
      const p = sampleProceduralNeuralField(nx, ny);
      if (p.density <= 0.01) return { tx: 0, ty: 0, weight: 0, crown: false };
      const c = Math.cos(swirl);
      const s = Math.sin(swirl);
      return {
        tx: p.tx * c - p.ty * s,
        ty: p.tx * s + p.ty * c,
        weight: p.density,
        crown: p.isCrown,
      };
    }
    const f = sampleStructureAt(sf, nx, ny);
    const c = Math.cos(swirl * 0.65);
    const s = Math.sin(swirl * 0.65);
    const weight = clamp01(0.18 + f.ridge * 0.72 + f.lum * 0.35);
    return {
      tx: f.tx * c - f.ty * s,
      ty: f.tx * s + f.ty * c,
      weight,
      crown: f.ridge > 0.36,
    };
  };

  const traceStrand = (
    sx: number,
    sy: number,
    dirSign: number,
    strandSteps: number,
    widthScale: number,
    allowBranch: boolean,
  ) => {
    let x = sx;
    let y = sy;
    let prevTx = 0;
    let prevTy = 0;

    for (let s = 0; s < strandSteps; s++) {
      if (x < 0.01 || x > 0.99 || y < 0.01 || y > 0.99) break;
      const d1 = sampleDir(x, y);
      if (d1.weight <= 0.04) break;

      let tx = d1.tx * dirSign;
      let ty = d1.ty * dirSign;
      // Align tangent consistently along the current integration direction
      if (s > 0 && tx * prevTx + ty * prevTy < 0) {
        tx = -tx;
        ty = -ty;
      }

      const midX = x + tx * stepDist * 0.5;
      const midY = y + ty * stepDist * 0.5;
      const d2 = sampleDir(midX, midY);
      let mx = (d2.weight > 0.04 ? d2.tx : d1.tx) * dirSign;
      let my = (d2.weight > 0.04 ? d2.ty : d1.ty) * dirSign;
      if (s > 0 && mx * prevTx + my * prevTy < 0) {
        mx = -mx;
        my = -my;
      }

      const nx = x + mx * stepDist;
      const ny = y + my * stepDist;
      if (nx < 0 || nx > 1 || ny < 0 || ny > 1) break;

      const t = s / Math.max(1, strandSteps - 1);
      const taper = Math.sin(t * Math.PI);
      const encR = Math.round(clamp01(mx * 0.5 + 0.5) * 255);
      const encG = Math.round(clamp01(my * 0.5 + 0.5) * 255);
      const bright = Math.round(clamp01(0.35 + d1.weight * 0.65) * 255);
      const alpha = clamp01((0.25 + 0.75 * taper) * (0.45 + d1.weight * 0.55));

      tCtx.strokeStyle = `rgba(${encR},${encG},${bright},${alpha.toFixed(3)})`;
      tCtx.lineWidth = Math.max(0.4, baseWidth * widthScale * (0.55 + 0.45 * taper));
      tCtx.beginPath();
      tCtx.moveTo(x * width, y * height);
      tCtx.lineTo(nx * width, ny * height);
      tCtx.stroke();

      if (allowBranch && d1.crown && s > 2 && s < strandSteps - 2 && rng() < branchProb * 0.14) {
        const bAng = (rng() < 0.5 ? 1 : -1) * (0.35 + rng() * 0.35);
        const bc = Math.cos(bAng);
        const bs = Math.sin(bAng);
        const bx = x + (mx * bc - my * bs) * stepDist * 1.4;
        const by = y + (mx * bs + my * bc) * stepDist * 1.4;
        traceStrand(bx, by, dirSign, Math.max(4, Math.round(strandSteps * 0.42)), widthScale * 0.7, false);
      }

      prevTx = mx;
      prevTy = my;
      x = nx;
      y = ny;
    }
  };

  for (let i = 0; i < totalFibers; i++) {
    const sx = 0.04 + rng() * 0.92;
    const sy = 0.04 + rng() * 0.92;
    const probe = sampleDir(sx, sy);
    if (probe.weight <= 0.04) continue;
    if (effectiveMode === 'image' && rng() > probe.weight * 1.15) continue;

    const localSteps = Math.max(5, Math.round(steps * (0.55 + rng() * 0.65)));
    traceStrand(sx, sy, 1, localSteps, 0.75 + rng() * 0.5, true);
    traceStrand(sx, sy, -1, Math.round(localSteps * 0.75), 0.75 + rng() * 0.5, false);
  }

  traceCache.unshift({ key, canvas });
  if (traceCache.length > 2) traceCache.pop();
  return canvas;
}

function paramsHash(p: MicroetchingParams): number {
  return Math.round(p.fiberDensity * 7 + p.fiberLength * 13 + p.branching * 31 + p.curlTurbulence * 17);
}

const MICROETCHING_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_extra;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_lightRad;
uniform float u_sheen;
uniform float u_finish; // 0=roseGold, 1=goldLeaf, 2=silverpoint, 3=iridescent, 4=sourceChroma
uniform float u_plateGrid;
uniform float u_glow;
uniform float u_mix;

void getFinishColors(float id, out vec3 shadowCol, out vec3 midCol, out vec3 specCol) {
  if (id < 0.5) {
    // 0 = Self Reflected Rose Gold (Reference Image 2)
    shadowCol = vec3(0.32, 0.14, 0.24);
    midCol    = vec3(0.86, 0.54, 0.66);
    specCol   = vec3(1.00, 0.88, 0.92);
  } else if (id < 1.5) {
    // 1 = 24K Gold Leaf
    shadowCol = vec3(0.36, 0.22, 0.06);
    midCol    = vec3(0.92, 0.70, 0.28);
    specCol   = vec3(1.00, 0.95, 0.72);
  } else if (id < 2.5) {
    // 2 = Silverpoint
    shadowCol = vec3(0.26, 0.28, 0.34);
    midCol    = vec3(0.72, 0.76, 0.84);
    specCol   = vec3(0.98, 0.99, 1.00);
  } else {
    // 3 = Iridescent
    shadowCol = vec3(0.24, 0.12, 0.42);
    midCol    = vec3(0.78, 0.48, 0.78);
    specCol   = vec3(0.76, 0.98, 1.00);
  }
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  vec4 trace = texture(u_extra, v_uv);

  vec3 ground = vec3(0.015, 0.015, 0.022);
  // Subtle microetched plate tile grid on obsidian substrate
  if (u_plateGrid > 0.01) {
    vec2 tileUv = v_uv * vec2(4.0, 5.0);
    vec2 cellId = floor(tileUv);
    vec2 cellF = fract(tileUv);
    float seam = smoothstep(0.015, 0.0, min(cellF.x, min(cellF.y, min(1.0 - cellF.x, 1.0 - cellF.y))));
    float tileTone = fract(sin(dot(cellId, vec2(12.9898, 78.233))) * 43758.5453) * 0.028;
    ground += vec3(tileTone + seam * 0.06) * u_plateGrid;
  }

  float cov = trace.a;
  float bright = trace.b;
  vec2 tangent = normalize(trace.rg * 2.0 - 1.0 + vec2(1e-4, 0.0));

  vec2 lightDir = vec2(cos(u_lightRad), sin(u_lightRad));
  vec2 fillDir = normalize(vec2(-lightDir.y, lightDir.x));

  // Kajiya-Kay anisotropic fiber highlight (reflection strongest perpendicular to fiber tangent)
  float dotTL = clamp(dot(tangent, lightDir), -1.0, 1.0);
  float sinTL = sqrt(max(0.0, 1.0 - dotTL * dotTL));
  float spec1 = pow(sinTL, 5.5) * u_sheen;

  float dotTF = clamp(dot(tangent, fillDir), -1.0, 1.0);
  float sinTF = sqrt(max(0.0, 1.0 - dotTF * dotTF));
  float spec2 = pow(sinTF, 3.0) * (0.28 * u_sheen);

  vec3 shadowCol, midCol, specCol;
  getFinishColors(u_finish, shadowCol, midCol, specCol);

  if (u_finish >= 2.5 && u_finish < 3.5) {
    // Iridescent shift along fiber angle
    vec3 prism = 0.55 + 0.45 * cos(vec3(0.0, 2.1, 4.2) + atan(tangent.y, tangent.x) * 2.0 + u_lightRad);
    midCol = mix(midCol, prism, 0.65);
  } else if (u_finish >= 3.5) {
    // Source Chroma
    shadowCol = orig.rgb * 0.45;
    midCol = clamp(orig.rgb * 1.15 + vec3(0.08), 0.0, 1.0);
    specCol = clamp(orig.rgb * 1.5 + vec3(0.35), 0.0, 1.0);
  }

  vec3 fiberColor = mix(shadowCol, midCol, clamp(bright * 0.75 + spec2, 0.0, 1.0));
  fiberColor += specCol * spec1 * (0.55 + 0.55 * bright);

  // Soft bloom from neighboring bright strands
  vec2 px = 2.2 / max(u_resolution, vec2(1.0));
  float halo = (
    texture(u_extra, clamp(v_uv + vec2(px.x, 0.0), 0.0, 1.0)).a +
    texture(u_extra, clamp(v_uv - vec2(px.x, 0.0), 0.0, 1.0)).a +
    texture(u_extra, clamp(v_uv + vec2(0.0, px.y), 0.0, 1.0)).a +
    texture(u_extra, clamp(v_uv - vec2(0.0, px.y), 0.0, 1.0)).a
  ) * 0.25;

  vec3 outRgb = mix(ground, clamp(fiberColor, 0.0, 1.0), clamp(cov * 1.18, 0.0, 1.0));
  outRgb += midCol * halo * u_glow * 0.35;
  outRgb = clamp(outRgb, 0.0, 1.0);

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, outRgb, u_mix * maskVal), orig.a);
}
`;

export const microetchingEffect: Effect<MicroetchingParams> = {
  id: 'microetching',
  name: 'Microetching',
  category: 'distort',
  scanAlgorithm: 'structure',
  params: MICROETCHING_SCHEMA,
  defaults: MICROETCHING_DEFAULTS,
  presets: MICROETCHING_PRESETS,

  render(ctx: EffectContext<MicroetchingParams>): void {
    const { params, out } = ctx;
    const isUniform = ctx.mask?.isUniformSource ?? false;
    const effectiveMode: 'image' | 'procedural' =
      params.sourceMode === 'auto'
        ? isUniform
          ? 'procedural'
          : 'image'
        : params.sourceMode;

    const seedTag = ctx.mask?.structureField
      ? `sf:${ctx.mask.structureField.width}x${ctx.mask.structureField.height}:${ctx.mask.structureField.tangentX[0]?.toFixed(3) ?? 0}`
      : `r:${Math.round(ctx.rng() * 10000)}`;

    const traceCanvas = buildMicroetchingTraceCanvas(
      ctx,
      out.width,
      out.height,
      effectiveMode,
      seedTag,
    );

    runFragmentShader({
      source: ctx.source,
      fragmentSource: MICROETCHING_FRAG,
      out,
      mask: ctx.mask,
      scope: ctx.scope,
      extraTexture: traceCanvas,
      uniforms: buildMicroetchingUniforms(params),
    });
  },
};
