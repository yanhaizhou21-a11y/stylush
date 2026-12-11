import { clamp01 } from '../core/colorUtils';
import { createRNG } from '../core/rng';
import { extractSaliencyLobeSeeds } from '../core/structureField';
import type {
  Effect,
  EffectContext,
  EffectPreset,
  LobeSeed,
  ParamSchema,
} from '../core/types';
import { type GlUniformValue, runFragmentShader } from '../core/webgl2';

export type BioSourceMode = 'auto' | 'image' | 'hybrid' | 'procedural';
export type BioPalette =
  | 'bioluminescent'
  | 'cyanotype'
  | 'agate'
  | 'roseGeode'
  | 'obsidianGold'
  | 'source';

export interface BioContoursParams extends Record<string, unknown> {
  sourceMode: BioSourceMode;
  colonyCount: number;
  lobeOverlap: number;
  warpScale: number;
  contourLevels: number;
  lineWidth: number;
  rimGlow: number;
  palette: BioPalette;
  washDepth: number;
  paperGrain: number;
  mix: number;
}

export const BIO_CONTOURS_DEFAULTS: BioContoursParams = {
  sourceMode: 'auto',
  colonyCount: 16,
  lobeOverlap: 68,
  warpScale: 56,
  contourLevels: 16,
  lineWidth: 1.2,
  rimGlow: 78,
  palette: 'bioluminescent',
  washDepth: 72,
  paperGrain: 38,
  mix: 100,
};

export const BIO_CONTOURS_SCHEMA: ParamSchema<BioContoursParams> = {
  sourceMode: {
    type: 'segmented',
    group: 'Organism Field',
    label: 'Source Mode',
    options: [
      { value: 'auto', label: 'Auto' },
      { value: 'hybrid', label: 'Hybrid' },
      { value: 'image', label: 'Image' },
      { value: 'procedural', label: 'Reef' },
    ],
  },
  colonyCount: {
    type: 'slider',
    group: 'Organism Field',
    label: 'Colony Lobes',
    min: 6,
    max: 32,
    step: 1,
    triggersScan: true,
  },
  lobeOverlap: {
    type: 'slider',
    group: 'Organism Field',
    label: 'Lobe Overlap',
    min: 20,
    max: 100,
    step: 2,
    unit: '%',
  },
  warpScale: {
    type: 'slider',
    group: 'Organism Field',
    label: 'Ruffle Undulation',
    min: 10,
    max: 100,
    step: 2,
    unit: '%',
  },
  contourLevels: {
    type: 'slider',
    group: 'Isolines',
    label: 'Contour Rings',
    min: 6,
    max: 36,
    step: 1,
  },
  lineWidth: {
    type: 'slider',
    group: 'Isolines',
    label: 'Line Weight',
    min: 0.6,
    max: 3.0,
    step: 0.1,
    format: (v) => `${v.toFixed(1)}px`,
  },
  rimGlow: {
    type: 'slider',
    group: 'Isolines',
    label: 'Rim Luminescence',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  palette: {
    type: 'select',
    group: 'Pigment & Wash',
    label: 'Pigment Palette',
    options: [
      { value: 'bioluminescent', label: 'Bioluminescent Teal' },
      { value: 'cyanotype', label: 'Cyanotype Indigo' },
      { value: 'agate', label: 'Amber Agate' },
      { value: 'roseGeode', label: 'Rose Geode' },
      { value: 'obsidianGold', label: 'Obsidian Gold' },
      { value: 'source', label: 'Source Chroma' },
    ],
  },
  washDepth: {
    type: 'slider',
    group: 'Pigment & Wash',
    label: 'Wash Depth',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  paperGrain: {
    type: 'slider',
    group: 'Pigment & Wash',
    label: 'Cyanotype Grain',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  mix: {
    type: 'slider',
    group: 'Pigment & Wash',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const BIO_CONTOURS_PRESETS: ReadonlyArray<EffectPreset<BioContoursParams>> = [
  {
    id: 'bioluminescent-coral',
    label: 'Bioluminescent Coral',
    subtitle: 'Teal depth washes with chartreuse rims',
    params: {
      sourceMode: 'auto',
      colonyCount: 16,
      lobeOverlap: 68,
      warpScale: 56,
      contourLevels: 16,
      lineWidth: 1.2,
      rimGlow: 78,
      palette: 'bioluminescent',
      washDepth: 72,
      paperGrain: 38,
      mix: 100,
    },
  },
  {
    id: 'cyanotype-lichen',
    label: 'Cyanotype Lichen',
    subtitle: 'Prussian blueprint membrane rings',
    params: {
      sourceMode: 'hybrid',
      colonyCount: 20,
      lobeOverlap: 74,
      warpScale: 64,
      contourLevels: 20,
      lineWidth: 1.0,
      rimGlow: 52,
      palette: 'cyanotype',
      washDepth: 80,
      paperGrain: 56,
      mix: 100,
    },
  },
  {
    id: 'amber-agate',
    label: 'Amber Agate',
    subtitle: 'Mineral geode bands and gold seams',
    params: {
      sourceMode: 'auto',
      colonyCount: 14,
      lobeOverlap: 62,
      warpScale: 48,
      contourLevels: 24,
      lineWidth: 1.1,
      rimGlow: 66,
      palette: 'agate',
      washDepth: 78,
      paperGrain: 30,
      mix: 100,
    },
  },
  {
    id: 'rose-geode',
    label: 'Rose Geode',
    subtitle: 'Plum translucent strata with quartz edges',
    params: {
      sourceMode: 'hybrid',
      colonyCount: 18,
      lobeOverlap: 70,
      warpScale: 60,
      contourLevels: 18,
      lineWidth: 1.3,
      rimGlow: 70,
      palette: 'roseGeode',
      washDepth: 74,
      paperGrain: 34,
      mix: 100,
    },
  },
  {
    id: 'photo-topography',
    label: 'Photo Topography',
    subtitle: 'Source-driven luminous elevation contours',
    params: {
      sourceMode: 'image',
      colonyCount: 14,
      lobeOverlap: 56,
      warpScale: 36,
      contourLevels: 18,
      lineWidth: 1.2,
      rimGlow: 68,
      palette: 'source',
      washDepth: 66,
      paperGrain: 26,
      mix: 100,
    },
  },
];

const PALETTE_INDEX: Record<BioPalette, number> = {
  bioluminescent: 0,
  cyanotype: 1,
  agate: 2,
  roseGeode: 3,
  obsidianGold: 4,
  source: 5,
};

export function buildBioContoursUniforms(
  params: BioContoursParams,
  seed: number,
): Record<string, GlUniformValue> {
  return {
    u_levels: Math.max(4, Math.min(40, params.contourLevels)),
    u_lineWidth: Math.max(0.5, Math.min(3.5, params.lineWidth)),
    u_rimGlow: clamp01(params.rimGlow / 100),
    u_palette: PALETTE_INDEX[params.palette] ?? 0,
    u_washDepth: clamp01(params.washDepth / 100),
    u_grain: clamp01(params.paperGrain / 100),
    u_mix: clamp01(params.mix / 100),
    u_seed: (seed % 10000) / 10000,
  };
}

function hash2D(ix: number, iy: number): number {
  const s = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise2D(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2(x: number, y: number): number {
  return (
    0.62 * smoothNoise2D(x, y) +
    0.38 * smoothNoise2D(x * 2.07 + 1.3, y * 2.07 - 0.7)
  );
}

interface LobeEntry {
  x: number;
  y: number;
  radius: number;
  phaseX: number;
  phaseY: number;
  stretchX: number;
  stretchY: number;
  rotCos: number;
  rotSin: number;
  depthIndex: number;
}

interface BioFieldCacheEntry {
  key: string;
  canvas: OffscreenCanvas;
}

let bioFieldCache: BioFieldCacheEntry | null = null;

export function clearBioFieldCache(): void {
  if (bioFieldCache) {
    bioFieldCache.canvas.width = 0;
    bioFieldCache.canvas.height = 0;
    bioFieldCache = null;
  }
}

function resolveLobeSeeds(
  ctx: EffectContext<BioContoursParams>,
  effectiveMode: 'image' | 'hybrid' | 'procedural',
): LobeSeed[] {
  const count = Math.max(6, Math.min(32, Math.round(ctx.params.colonyCount)));
  if (ctx.mask?.lobeSeeds && ctx.mask.lobeSeeds.length >= count && effectiveMode !== 'procedural') {
    return ctx.mask.lobeSeeds.slice(0, count);
  }
  if (ctx.mask?.lobeSeeds && effectiveMode === 'procedural' && ctx.mask.isUniformSource) {
    return ctx.mask.lobeSeeds.slice(0, count);
  }

  // Fallback when mask hasn't arrived yet or during headless preview generation
  const sw = Math.min(96, ctx.source.width);
  const sh = Math.min(96, ctx.source.height);
  const probe = new OffscreenCanvas(Math.max(8, sw), Math.max(8, sh));
  const pCtx = probe.getContext('2d', { willReadFrequently: true });
  if (!pCtx) {
    return extractSaliencyLobeSeeds(new Uint8ClampedArray(0), 0, 0, { r: 0, g: 0, b: 0 }, count, Math.round(ctx.rng() * 999999), true);
  }
  pCtx.drawImage(ctx.source, 0, 0, probe.width, probe.height);
  const data = pCtx.getImageData(0, 0, probe.width, probe.height).data;
  return extractSaliencyLobeSeeds(
    data,
    probe.width,
    probe.height,
    { r: data[0] ?? 128, g: data[1] ?? 128, b: data[2] ?? 128 },
    count,
    Math.round(ctx.rng() * 999999),
    effectiveMode === 'procedural',
  );
}

/**
 * Generates the RGBA organic lobe elevation field:
 * - R: normalized height inside the topmost overlapping lobe
 * - G: rim proximity of any lobe boundary (1 at rim -> 0 away from rim)
 * - B: stacked membrane overlap depth
 * - A: outer silhouette boundary proximity (1 on outer glowing rim)
 */
export function buildBioFieldCanvas(
  ctx: EffectContext<BioContoursParams>,
  width: number,
  height: number,
  effectiveMode: 'image' | 'hybrid' | 'procedural',
  seedTag: string,
): OffscreenCanvas {
  const { colonyCount, lobeOverlap, warpScale } = ctx.params;
  const key = `${width}x${height}|${ctx.source.width}x${ctx.source.height}|${effectiveMode}|${colonyCount}|${lobeOverlap}|${warpScale}|${seedTag}`;
  if (bioFieldCache && bioFieldCache.key === key) {
    return bioFieldCache.canvas;
  }

  const maxDim = 256;
  const scale = Math.min(1, maxDim / Math.max(1, width, height));
  const fw = Math.max(32, Math.round(width * scale));
  const fh = Math.max(32, Math.round(height * scale));

  // Sample source luminance for image/hybrid sculpting
  let srcLum: Float32Array | null = null;
  if (effectiveMode !== 'procedural') {
    const lumCanvas = new OffscreenCanvas(fw, fh);
    const lCtx = lumCanvas.getContext('2d', { willReadFrequently: true });
    if (lCtx) {
      lCtx.drawImage(ctx.source, 0, 0, fw, fh);
      const rgba = lCtx.getImageData(0, 0, fw, fh).data;
      srcLum = new Float32Array(fw * fh);
      for (let i = 0; i < fw * fh; i++) {
        const c = i * 4;
        srcLum[i] =
          (0.299 * (rgba[c] ?? 0) + 0.587 * (rgba[c + 1] ?? 0) + 0.114 * (rgba[c + 2] ?? 0)) /
          255;
      }
    }
  }

  const rawSeeds = resolveLobeSeeds(ctx, effectiveMode);
  const seedRng = createRNG(
    Math.round(ctx.rng() * 999983) ^ (rawSeeds.length * 131) ^ (effectiveMode.length * 97),
  );

  const overlapScale = 0.72 + (lobeOverlap / 100) * 0.92;
  const lobes: LobeEntry[] = rawSeeds.map((s, idx) => {
    const angle = seedRng() * Math.PI * 2;
    return {
      x: s.x,
      y: s.y,
      radius: Math.max(0.06, s.radius * overlapScale),
      phaseX: seedRng() * 20 + idx * 1.7,
      phaseY: seedRng() * 20 + idx * 2.3,
      stretchX: 0.78 + seedRng() * 0.44,
      stretchY: 0.78 + seedRng() * 0.44,
      rotCos: Math.cos(angle),
      rotSin: Math.sin(angle),
      depthIndex: s.depthIndex,
    };
  });

  const canvas = new OffscreenCanvas(fw, fh);
  const fCtx = canvas.getContext('2d');
  if (!fCtx) return canvas;

  const img = fCtx.createImageData(fw, fh);
  const out = img.data;
  const aspect = fw / Math.max(1, fh);
  const warpAmt = (warpScale / 100) * 0.42;

  for (let y = 0; y < fh; y++) {
    const ny = (y + 0.5) / fh;
    for (let x = 0; x < fw; x++) {
      const nx = (x + 0.5) / fw;
      const idx = y * fw + x;
      const lum = srcLum ? srcLum[idx] : 0.5;

      let topElev = 0;
      let maxInside = 0;
      let overlapAcc = 0;
      let seamGlow = 0;
      let minNormalizedDist = 2.5;

      if (effectiveMode === 'image' && srcLum) {
        // Pure image luminance topography + gentle organic domain warp
        const n = fbm2(nx * 5.2, ny * 5.2) - 0.5;
        topElev = clamp01(lum * 0.92 + n * warpAmt * 0.45);
        overlapAcc = clamp01(lum * 0.75);
        seamGlow = clamp01(1 - Math.abs(lum - 0.5) * 4.5) * 0.55;
        minNormalizedDist = clamp01(1 - lum);
      } else {
        for (let i = 0; i < lobes.length; i++) {
          const lobe = lobes[i];
          const dx = (nx - lobe.x) * aspect;
          const dy = ny - lobe.y;
          const rx = dx * lobe.rotCos - dy * lobe.rotSin;
          const ry = dx * lobe.rotSin + dy * lobe.rotCos;
          const sx = rx / lobe.stretchX;
          const sy = ry / lobe.stretchY;

          // Organic 2-octave scallop ruffle around each lobe
          const w1 = fbm2(nx * 4.8 + lobe.phaseX, ny * 4.8 + lobe.phaseY) - 0.5;
          const lumBias = effectiveMode === 'hybrid' ? (lum - 0.5) * 0.16 : 0;
          const dist = Math.hypot(sx, sy) / lobe.radius + w1 * warpAmt * 1.15 + lumBias;

          if (dist < minNormalizedDist) {
            minNormalizedDist = dist;
          }

          if (dist < 1.0) {
            const inside = clamp01(1.0 - dist);
            const sculpted =
              effectiveMode === 'hybrid'
                ? clamp01(inside * 0.76 + lum * 0.28)
                : inside;
            // Topmost lobe wins elevation cleanly (like overlapping shelf fungi / plates)
            topElev = sculpted;
            maxInside = Math.max(maxInside, sculpted);
            overlapAcc += 0.26;
            // Bright rim just inside each overlapping lobe's edge
            const rim = Math.exp(-Math.pow((1.0 - dist) * 14.0, 2));
            seamGlow = Math.max(seamGlow, rim * (0.55 + 0.45 * lobe.depthIndex));
          }
        }
      }

      const outerGlow =
        effectiveMode === 'image'
          ? seamGlow
          : Math.exp(-Math.pow(Math.abs(minNormalizedDist - 1.0) * 15.0, 2));

      const c = idx * 4;
      out[c] = Math.round(clamp01(topElev) * 255);
      out[c + 1] = Math.round(clamp01(seamGlow) * 255);
      out[c + 2] = Math.round(clamp01(overlapAcc) * 255);
      out[c + 3] = Math.round(clamp01(Math.max(outerGlow, maxInside > 0 ? 0.05 : 0)) * 255);
    }
  }

  fCtx.putImageData(img, 0, 0);
  bioFieldCache = { key, canvas };
  return canvas;
}

const BIO_CONTOURS_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_extra;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_levels;
uniform float u_lineWidth;
uniform float u_rimGlow;
uniform float u_palette;
uniform float u_washDepth;
uniform float u_grain;
uniform float u_mix;
uniform float u_seed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void getPalette(float id, out vec3 bgTop, out vec3 bgBot, out vec3 deep, out vec3 mid, out vec3 rim) {
  if (id < 0.5) {
    // 0 = Bioluminescent Teal & Chartreuse (Reference Image 1)
    bgTop = vec3(0.03, 0.52, 0.44);
    bgBot = vec3(0.02, 0.16, 0.27);
    deep  = vec3(0.02, 0.21, 0.34);
    mid   = vec3(0.05, 0.48, 0.47);
    rim   = vec3(0.84, 0.96, 0.40);
  } else if (id < 1.5) {
    // 1 = Cyanotype Indigo
    bgTop = vec3(0.06, 0.24, 0.46);
    bgBot = vec3(0.02, 0.09, 0.22);
    deep  = vec3(0.03, 0.11, 0.28);
    mid   = vec3(0.14, 0.42, 0.72);
    rim   = vec3(0.88, 0.94, 0.98);
  } else if (id < 2.5) {
    // 2 = Amber Agate
    bgTop = vec3(0.14, 0.09, 0.08);
    bgBot = vec3(0.05, 0.03, 0.04);
    deep  = vec3(0.16, 0.06, 0.05);
    mid   = vec3(0.68, 0.34, 0.12);
    rim   = vec3(0.98, 0.84, 0.44);
  } else if (id < 3.5) {
    // 3 = Rose Geode
    bgTop = vec3(0.18, 0.07, 0.15);
    bgBot = vec3(0.06, 0.03, 0.08);
    deep  = vec3(0.14, 0.04, 0.14);
    mid   = vec3(0.58, 0.22, 0.42);
    rim   = vec3(0.98, 0.76, 0.86);
  } else {
    // 4 = Obsidian Gold
    bgTop = vec3(0.08, 0.08, 0.09);
    bgBot = vec3(0.02, 0.02, 0.03);
    deep  = vec3(0.06, 0.06, 0.08);
    mid   = vec3(0.24, 0.21, 0.16);
    rim   = vec3(0.94, 0.78, 0.36);
  }
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  vec4 field = texture(u_extra, v_uv);

  float elev = field.r;
  float seamRim = field.g;
  float overlap = field.b;
  float outerRim = field.a;

  vec3 bgTop, bgBot, deep, mid, rim;
  getPalette(u_palette, bgTop, bgBot, deep, mid, rim);

  if (u_palette >= 4.5) {
    // 5 = Source Chroma
    vec3 src = orig.rgb;
    bgTop = mix(vec3(0.04, 0.09, 0.12), src * 0.45, 0.6);
    bgBot = mix(vec3(0.02, 0.04, 0.07), src * 0.25, 0.6);
    deep = src * 0.35;
    mid = src * 0.9;
    rim = clamp(src * 1.45 + vec3(0.22, 0.26, 0.12), 0.0, 1.0);
  }

  // Soft watercolor background wash gradient
  float bgGrad = smoothstep(0.0, 1.0, v_uv.y * 0.75 + (1.0 - v_uv.x) * 0.35);
  vec3 ground = mix(bgTop, bgBot, bgGrad);

  // Nested concentric isolines inside lobes
  float scaled = elev * u_levels;
  float distToLine = abs(fract(scaled - 0.5) - 0.5);
  float fw = max(fwidth(scaled), 0.002);
  float insideMask = smoothstep(0.01, 0.06, elev);
  float isoLine = (1.0 - smoothstep(0.0, fw * u_lineWidth, distToLine)) * insideMask;

  // Translucent watercolor fill inside overlapping membranes
  vec3 lobeWash = mix(mid, deep, clamp(elev * 0.65 + overlap * 0.55, 0.0, 1.0));
  // Coffee-ring edge darkening just inside each rim
  lobeWash = mix(lobeWash, deep * 0.75, seamRim * 0.42 * u_washDepth);

  float membraneAlpha = clamp(insideMask * (0.42 + u_washDepth * 0.46) + overlap * 0.18, 0.0, 0.96);
  vec3 color = mix(ground, lobeWash, membraneAlpha);

  // Crisp inner isolines + glowing chartreuse outer/seam rims
  color = mix(color, rim, isoLine * (0.32 + 0.38 * u_rimGlow));
  float totalRim = clamp(seamRim * 0.85 + outerRim * 0.95, 0.0, 1.0);
  color = mix(color, rim, pow(totalRim, 1.35) * (0.45 + 0.55 * u_rimGlow));
  color += rim * pow(totalRim, 2.5) * u_rimGlow * 0.32;

  // Fine analog cyanotype granulation
  float n = (hash12(gl_FragCoord.xy + vec2(u_seed * 913.0, u_seed * 471.0)) - 0.5);
  color = clamp(color + n * (0.14 * u_grain), 0.0, 1.0);

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, color, u_mix * maskVal), orig.a);
}
`;

export const bioContoursEffect: Effect<BioContoursParams> = {
  id: 'bioContours',
  name: 'Bio Contours',
  category: 'distort',
  scanAlgorithm: 'structure',
  params: BIO_CONTOURS_SCHEMA,
  defaults: BIO_CONTOURS_DEFAULTS,
  presets: BIO_CONTOURS_PRESETS,

  render(ctx: EffectContext<BioContoursParams>): void {
    const { params, out } = ctx;
    const isUniform = ctx.mask?.isUniformSource ?? false;
    const effectiveMode: 'image' | 'hybrid' | 'procedural' =
      params.sourceMode === 'auto'
        ? isUniform
          ? 'procedural'
          : 'hybrid'
        : params.sourceMode;

    const seedTag = ctx.mask?.lobeSeeds
      ? `${ctx.mask.lobeSeeds.length}:${ctx.mask.lobeSeeds[0]?.x.toFixed(3) ?? 0}`
      : `r:${Math.round(ctx.rng() * 10000)}`;

    const fieldCanvas = buildBioFieldCanvas(ctx, out.width, out.height, effectiveMode, seedTag);

    runFragmentShader({
      source: ctx.source,
      fragmentSource: BIO_CONTOURS_FRAG,
      out,
      mask: ctx.mask,
      scope: ctx.scope,
      extraTexture: fieldCanvas,
      uniforms: buildBioContoursUniforms(params, Math.round(ctx.rng() * 10000)),
    });
  },
};
