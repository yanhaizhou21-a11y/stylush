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

export type NocturneSourceMode = 'auto' | 'image' | 'procedural';
export type NocturnePalette =
  | 'nocturneCrane'
  | 'ukiyoIndigo'
  | 'vermilionMyth'
  | 'botanicalGilt'
  | 'sourceNocturne';
export type NocturneVortexFrame = 'none' | 'medallion' | 'eclipse';

export interface GildedNocturneParams extends Record<string, unknown> {
  sourceMode: NocturneSourceMode;
  palette: NocturnePalette;
  painterlySimplify: number;
  goldLineDensity: number;
  goldLineWidth: number;
  flowEngraving: number;
  vortexFrame: NocturneVortexFrame;
  celestialDust: number;
  gouacheGrain: number;
  mix: number;
}

export const GILDED_NOCTURNE_DEFAULTS: GildedNocturneParams = {
  sourceMode: 'auto',
  palette: 'nocturneCrane',
  painterlySimplify: 3,
  goldLineDensity: 72,
  goldLineWidth: 1.0,
  flowEngraving: 66,
  vortexFrame: 'medallion',
  celestialDust: 56,
  gouacheGrain: 42,
  mix: 100,
};

export const GILDED_NOCTURNE_SCHEMA: ParamSchema<GildedNocturneParams> = {
  sourceMode: {
    type: 'segmented',
    group: 'Folk-Ink Base',
    label: 'Source Mode',
    options: [
      { value: 'auto', label: 'Auto' },
      { value: 'image', label: 'Image' },
      { value: 'procedural', label: 'Vortex' },
    ],
  },
  palette: {
    type: 'select',
    group: 'Folk-Ink Base',
    label: 'Ink Palette',
    options: [
      { value: 'nocturneCrane', label: 'Nocturne Crane' },
      { value: 'ukiyoIndigo', label: 'Ukiyo Indigo' },
      { value: 'vermilionMyth', label: 'Vermilion Myth' },
      { value: 'botanicalGilt', label: 'Botanical Gilt' },
      { value: 'sourceNocturne', label: 'Source Gilt' },
    ],
  },
  painterlySimplify: {
    type: 'slider',
    group: 'Folk-Ink Base',
    label: 'Gouache Simplify',
    min: 1,
    max: 6,
    step: 1,
  },
  vortexFrame: {
    type: 'segmented',
    group: 'Folk-Ink Base',
    label: 'Vortex Frame',
    options: [
      { value: 'none', label: 'None' },
      { value: 'medallion', label: 'Medallion' },
      { value: 'eclipse', label: 'Eclipse' },
    ],
  },
  goldLineDensity: {
    type: 'slider',
    group: 'Gold Foil Engraving',
    label: 'Gold Contour Weight',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  goldLineWidth: {
    type: 'slider',
    group: 'Gold Foil Engraving',
    label: 'Foil Line Width',
    min: 0.5,
    max: 2.5,
    step: 0.1,
    format: (v) => `${v.toFixed(1)}px`,
  },
  flowEngraving: {
    type: 'slider',
    group: 'Gold Foil Engraving',
    label: 'Flow Engraving',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  celestialDust: {
    type: 'slider',
    group: 'Gold Foil Engraving',
    label: 'Celestial Stardust',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  gouacheGrain: {
    type: 'slider',
    group: 'Gold Foil Engraving',
    label: 'Matte Paper Grain',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  mix: {
    type: 'slider',
    group: 'Gold Foil Engraving',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const GILDED_NOCTURNE_PRESETS: ReadonlyArray<EffectPreset<GildedNocturneParams>> = [
  {
    id: 'nocturne-crane',
    label: 'Nocturne Crane',
    subtitle: 'Obsidian ground, Prussian blue, coral & gold foil',
    params: {
      sourceMode: 'auto',
      palette: 'nocturneCrane',
      painterlySimplify: 3,
      goldLineDensity: 72,
      goldLineWidth: 1.0,
      flowEngraving: 66,
      vortexFrame: 'medallion',
      celestialDust: 56,
      gouacheGrain: 42,
      mix: 100,
    },
  },
  {
    id: 'ukiyo-indigo',
    label: 'Ukiyo Indigo',
    subtitle: 'Deep woodblock blues with warm ivory lines',
    params: {
      sourceMode: 'image',
      palette: 'ukiyoIndigo',
      painterlySimplify: 4,
      goldLineDensity: 78,
      goldLineWidth: 1.1,
      flowEngraving: 58,
      vortexFrame: 'none',
      celestialDust: 36,
      gouacheGrain: 48,
      mix: 100,
    },
  },
  {
    id: 'vermilion-myth',
    label: 'Vermilion Myth',
    subtitle: 'Crimson lacquer & antique gold engraving',
    params: {
      sourceMode: 'auto',
      palette: 'vermilionMyth',
      painterlySimplify: 3,
      goldLineDensity: 82,
      goldLineWidth: 1.2,
      flowEngraving: 70,
      vortexFrame: 'eclipse',
      celestialDust: 60,
      gouacheGrain: 36,
      mix: 100,
    },
  },
  {
    id: 'botanical-gilt',
    label: 'Botanical Gilt',
    subtitle: 'Forest nocturne gouache with gilt fronds',
    params: {
      sourceMode: 'image',
      palette: 'botanicalGilt',
      painterlySimplify: 3,
      goldLineDensity: 68,
      goldLineWidth: 0.9,
      flowEngraving: 52,
      vortexFrame: 'medallion',
      celestialDust: 44,
      gouacheGrain: 40,
      mix: 100,
    },
  },
  {
    id: 'editorial-foil',
    label: 'Source Gilt',
    subtitle: 'Original photo hues with delicate gold outlines',
    params: {
      sourceMode: 'image',
      palette: 'sourceNocturne',
      painterlySimplify: 2,
      goldLineDensity: 76,
      goldLineWidth: 1.0,
      flowEngraving: 46,
      vortexFrame: 'none',
      celestialDust: 30,
      gouacheGrain: 32,
      mix: 100,
    },
  },
];

const PALETTE_INDEX: Record<NocturnePalette, number> = {
  nocturneCrane: 0,
  ukiyoIndigo: 1,
  vermilionMyth: 2,
  botanicalGilt: 3,
  sourceNocturne: 4,
};

const VORTEX_INDEX: Record<NocturneVortexFrame, number> = {
  none: 0,
  medallion: 1,
  eclipse: 2,
};

export function buildGildedNocturneUniforms(
  params: GildedNocturneParams,
  seed: number,
): Record<string, GlUniformValue> {
  return {
    u_palette: PALETTE_INDEX[params.palette] ?? 0,
    u_kuwaharaRadius: Math.max(1, Math.min(6, Math.round(params.painterlySimplify))),
    u_goldDensity: clamp01(params.goldLineDensity / 100),
    u_lineWidth: Math.max(0.5, Math.min(2.5, params.goldLineWidth)),
    u_vortexMode: VORTEX_INDEX[params.vortexFrame] ?? 1,
    u_grain: clamp01(params.gouacheGrain / 100),
    u_mix: clamp01(params.mix / 100),
    u_seed: (seed % 10000) / 10000,
  };
}

function getOverlayPaletteColors(palette: NocturnePalette): {
  gold: string;
  cream: string;
  coral: string;
  indigo: string;
} {
  switch (palette) {
    case 'ukiyoIndigo':
      return { gold: '#e5c989', cream: '#f4efe3', coral: '#d97b62', indigo: '#1b3b6f' };
    case 'vermilionMyth':
      return { gold: '#e6b85c', cream: '#f5ead6', coral: '#d84538', indigo: '#291e2b' };
    case 'botanicalGilt':
      return { gold: '#d8b45a', cream: '#ede7d5', coral: '#c76f51', indigo: '#1b4338' };
    default:
      return { gold: '#d8a648', cream: '#ede6d6', coral: '#e86a68', indigo: '#23416b' };
  }
}

/**
 * Generates a deterministic folk-surrealist radial vortex canvas (sweeping layered feathers,
 * crescent currents, and central luminous moon medallion) when operating on Blank Canvas.
 */
function buildProceduralVortexCanvas(
  width: number,
  height: number,
  palette: NocturnePalette,
  seed: number,
): OffscreenCanvas {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rng = createRNG(seed ^ 0x91e7a2);
  const colors = getOverlayPaletteColors(palette);
  const cx = width * 0.5;
  const cy = height * 0.5;
  const minDim = Math.min(width, height);

  ctx.fillStyle = '#080707';
  ctx.fillRect(0, 0, width, height);

  // Subtle dark crimson-umber aura halo behind the vortex ring
  const aura = ctx.createRadialGradient(cx, cy, minDim * 0.14, cx, cy, minDim * 0.46);
  aura.addColorStop(0, 'rgba(35, 65, 107, 0.25)');
  aura.addColorStop(0.55, 'rgba(130, 42, 38, 0.22)');
  aura.addColorStop(1, 'rgba(8, 7, 7, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, width, height);

  // Sweeping layered ring plumes (cream, Prussian blue, coral, charcoal)
  const ringFills = [colors.indigo, colors.coral, colors.cream, colors.indigo, '#1b1412', colors.cream];
  const count = 14;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.18;
    const r0 = minDim * (0.2 + (i % 3) * 0.055);
    const arcLen = 0.55 + rng() * 0.45;
    const thickness = minDim * (0.045 + rng() * 0.045);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = ringFills[i % ringFills.length];
    ctx.beginPath();
    ctx.ellipse(r0 * 0.28, -r0 * 0.78, r0 * arcLen * 0.72, thickness, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Central blue moon medallion
  ctx.save();
  ctx.fillStyle = '#0c0b0c';
  ctx.beginPath();
  ctx.arc(cx, cy, minDim * 0.13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#3c78c8';
  ctx.beginPath();
  ctx.arc(cx, cy, minDim * 0.042, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.cream;
  ctx.beginPath();
  ctx.ellipse(cx, cy, minDim * 0.022, minDim * 0.009, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return canvas;
}

const GILDED_BASE_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_palette;
uniform float u_kuwaharaRadius;
uniform float u_goldDensity;
uniform float u_lineWidth;
uniform float u_vortexMode;
uniform float u_grain;
uniform float u_mix;
uniform float u_seed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

// 4-quadrant Kuwahara edge-preserving painterly smoothing
vec3 kuwahara(vec2 uv, vec2 px, float radius) {
  int r = int(clamp(radius, 1.0, 4.0));
  vec3 m[4];
  vec3 s[4];
  float c[4];
  for (int q = 0; q < 4; q++) {
    m[q] = vec3(0.0);
    s[q] = vec3(0.0);
    c[q] = 0.0;
  }

  for (int dy = -4; dy <= 4; dy++) {
    if (abs(dy) > r) continue;
    for (int dx = -4; dx <= 4; dx++) {
      if (abs(dx) > r) continue;
      vec3 col = texture(u_image, clamp(uv + vec2(float(dx), float(dy)) * px, 0.0, 1.0)).rgb;
      if (dx <= 0 && dy <= 0) { m[0] += col; s[0] += col * col; c[0] += 1.0; }
      if (dx >= 0 && dy <= 0) { m[1] += col; s[1] += col * col; c[1] += 1.0; }
      if (dx <= 0 && dy >= 0) { m[2] += col; s[2] += col * col; c[2] += 1.0; }
      if (dx >= 0 && dy >= 0) { m[3] += col; s[3] += col * col; c[3] += 1.0; }
    }
  }

  vec3 bestMean = texture(u_image, uv).rgb;
  float minVar = 1e9;
  for (int q = 0; q < 4; q++) {
    float cnt = max(1.0, c[q]);
    vec3 mean = m[q] / cnt;
    vec3 var3 = max(vec3(0.0), s[q] / cnt - mean * mean);
    float v = var3.r + var3.g + var3.b;
    if (v < minVar) {
      minVar = v;
      bestMean = mean;
    }
  }
  return bestMean;
}

vec3 quantizeFolkInk(vec3 col, float palId, float dither) {
  if (palId >= 3.5) {
    // 4 = Source Gilt: posterized rich source tones on matte obsidian
    vec3 poster = floor(col * 5.0 + dither * 0.45) / 5.0;
    float lum = luma(poster);
    return mix(vec3(0.03, 0.028, 0.03), poster * 1.08, smoothstep(0.08, 0.28, lum));
  }

  vec3 cObsidian = vec3(0.03, 0.027, 0.028);
  vec3 cCream = vec3(0.93, 0.90, 0.84);
  vec3 cIndigo = vec3(0.14, 0.25, 0.42);
  vec3 cAccent = vec3(0.91, 0.42, 0.41);
  vec3 cGold = vec3(0.85, 0.65, 0.28);

  if (palId > 0.5 && palId < 1.5) {
    // Ukiyo Indigo
    cIndigo = vec3(0.10, 0.23, 0.44);
    cAccent = vec3(0.32, 0.56, 0.78);
    cGold = vec3(0.90, 0.79, 0.54);
  } else if (palId >= 1.5 && palId < 2.5) {
    // Vermilion Myth
    cIndigo = vec3(0.16, 0.12, 0.17);
    cAccent = vec3(0.85, 0.27, 0.22);
    cGold = vec3(0.90, 0.72, 0.36);
  } else if (palId >= 2.5) {
    // Botanical Gilt
    cIndigo = vec3(0.11, 0.26, 0.22);
    cAccent = vec3(0.78, 0.44, 0.32);
    cGold = vec3(0.85, 0.71, 0.35);
  }

  float lum = clamp(luma(col) + (dither - 0.5) * 0.09, 0.0, 1.0);
  float maxC = max(col.r, max(col.g, col.b));
  float minC = min(col.r, min(col.g, col.b));
  float sat = (maxC - minC) / max(0.001, maxC);
  float warmth = col.r - col.b;

  if (lum < 0.19) return cObsidian;
  if (lum > 0.76) return cCream;
  if (sat > 0.22) {
    if (warmth > 0.14) return (lum > 0.52) ? cGold : cAccent;
    if (warmth < -0.05) return cIndigo;
  }
  if (lum < 0.44) return cIndigo;
  if (lum < 0.62) return mix(cAccent, cGold, step(0.54, lum));
  return cCream;
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  vec2 px = 1.5 / max(u_resolution, vec2(1.0));
  vec3 smoothCol = kuwahara(v_uv, px, u_kuwaharaRadius);

  float dither = hash12(floor(gl_FragCoord.xy * 0.75) + vec2(u_seed * 400.0));
  vec3 ink = quantizeFolkInk(smoothCol, u_palette, dither);

  // XDoG-like edge detection on smoothed color for crisp gold-foil contours
  vec2 ePx = u_lineWidth / max(u_resolution, vec2(1.0));
  vec3 cL = kuwahara(v_uv - vec2(ePx.x, 0.0), px, 1.0);
  vec3 cR = kuwahara(v_uv + vec2(ePx.x, 0.0), px, 1.0);
  vec3 cU = kuwahara(v_uv - vec2(0.0, ePx.y), px, 1.0);
  vec3 cD = kuwahara(v_uv + vec2(0.0, ePx.y), px, 1.0);
  float edgeMag = length(cL - cR) + length(cU - cD);
  float contour = smoothstep(0.28 - u_goldDensity * 0.18, 0.55 - u_goldDensity * 0.22, edgeMag) * u_goldDensity;

  vec3 goldColor = vec3(0.86, 0.67, 0.30);
  if (u_palette > 0.5 && u_palette < 1.5) goldColor = vec3(0.90, 0.79, 0.54);

  vec3 result = mix(ink, goldColor, clamp(contour, 0.0, 0.92));

  // Optional circular vortex vignette framing
  if (u_vortexMode > 0.5) {
    vec2 centered = (v_uv - 0.5) * vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0);
    float dist = length(centered);
    float outerFade = smoothstep(0.38, 0.52, dist);
    result = mix(result, vec3(0.03, 0.027, 0.028), outerFade);
    if (u_vortexMode > 1.5) {
      // Eclipse inner dark ring
      float innerDark = 1.0 - smoothstep(0.06, 0.15, dist);
      result = mix(result, vec3(0.03, 0.027, 0.028), innerDark * 0.85);
    }
  }

  // Gouache stipple paper grain
  float g = (hash12(gl_FragCoord.xy + vec2(u_seed * 731.0, u_seed * 219.0)) - 0.5) * 0.12 * u_grain;
  result = clamp(result + g, 0.0, 1.0);

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, result, u_mix * maskVal), orig.a);
}
`;

/**
 * Pass 2: Adds swirling internal gold-foil flow engravings along the structure tensor
 * plus outer vortex arcs and celestial stardust/starbursts.
 */
function drawGoldEngravingOverlay(
  out: OffscreenCanvas,
  sf: StructureFieldData | null,
  params: GildedNocturneParams,
  seed: number,
  isProcedural: boolean,
): void {
  const ctx = out.getContext('2d');
  if (!ctx) return;

  const W = out.width;
  const H = out.height;
  const rng = createRNG(seed ^ 0x4b31c9);
  const scale = W / 900;
  const paletteColors = getOverlayPaletteColors(params.palette);

  ctx.save();
  ctx.lineCap = 'round';

  // 1. Internal flow-line engraving strokes
  const flowRatio = clamp01(params.flowEngraving / 100);
  if (flowRatio > 0.02) {
    const strandCount = Math.round(900 * flowRatio);
    const stepLen = 3.2 * scale;
    const maxSteps = 18;
    const lw = Math.max(0.5, params.goldLineWidth * 0.85 * scale);

    for (let i = 0; i < strandCount; i++) {
      const sx = 0.08 + rng() * 0.84;
      const sy = 0.08 + rng() * 0.84;
      const dxC = sx - 0.5;
      const dyC = sy - 0.5;
      const radialDist = Math.hypot(dxC, dyC);
      if (params.vortexFrame !== 'none' && radialDist > 0.45) continue;

      let x = sx;
      let y = sy;
      ctx.strokeStyle =
        rng() < 0.72 ? paletteColors.gold : paletteColors.cream;
      ctx.globalAlpha = 0.25 + rng() * 0.42;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x * W, y * H);

      for (let s = 0; s < maxSteps; s++) {
        let tx = 0;
        let ty = 0;
        if (!isProcedural && sf) {
          const fx = Math.max(0, Math.min(sf.width - 1, Math.floor(x * (sf.width - 1))));
          const fy = Math.max(0, Math.min(sf.height - 1, Math.floor(y * (sf.height - 1))));
          const idx = fy * sf.width + fx;
          // Engrave mainly inside darker/midtone structure shapes
          if ((sf.luminance[idx] ?? 0.5) > 0.78 && s === 0) break;
          tx = sf.tangentX[idx] ?? 1;
          ty = sf.tangentY[idx] ?? 0;
        } else {
          // Spiral vortex tangent field
          const angle = Math.atan2(y - 0.5, x - 0.5) + Math.PI * 0.52 + Math.sin(radialDist * 14.0) * 0.25;
          tx = Math.cos(angle);
          ty = Math.sin(angle);
        }
        x += (tx * stepLen) / W;
        y += (ty * stepLen) / H;
        if (x < 0.02 || x > 0.98 || y < 0.02 || y > 0.98) break;
        ctx.lineTo(x * W, y * H);
      }
      ctx.stroke();
    }
  }

  // 2. Outer vortex orbital current arcs & celestial stardust
  const dustRatio = clamp01(params.celestialDust / 100);
  if (dustRatio > 0.02) {
    const cx = W * 0.5;
    const cy = H * 0.5;
    const minDim = Math.min(W, H);

    // Subtle outer gold orbital currents
    if (params.vortexFrame !== 'none') {
      const arcCount = Math.round(14 * dustRatio);
      ctx.strokeStyle = paletteColors.gold;
      ctx.lineWidth = Math.max(0.6, 0.9 * scale);
      for (let i = 0; i < arcCount; i++) {
        const r = minDim * (0.37 + rng() * 0.14);
        const a0 = rng() * Math.PI * 2;
        const span = 0.35 + rng() * 0.65;
        ctx.globalAlpha = 0.28 + rng() * 0.35;
        ctx.beginPath();
        ctx.arc(cx, cy, r, a0, a0 + span);
        ctx.stroke();
      }
    }

    // Stippled gold/cream/coral constellations & tiny 4-point starbursts
    const dotCount = Math.round(120 * dustRatio);
    for (let i = 0; i < dotCount; i++) {
      const x = (0.04 + rng() * 0.92) * W;
      const y = (0.04 + rng() * 0.92) * H;
      const r = (0.8 + rng() * 2.1) * scale;
      ctx.fillStyle =
        rng() < 0.6
          ? paletteColors.gold
          : rng() < 0.8
            ? paletteColors.cream
            : paletteColors.coral;
      ctx.globalAlpha = 0.45 + rng() * 0.45;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      if (i % 9 === 0) {
        const arm = r * 3.4;
        ctx.strokeStyle = paletteColors.cream;
        ctx.lineWidth = Math.max(0.5, 0.8 * scale);
        ctx.beginPath();
        ctx.moveTo(x - arm, y);
        ctx.lineTo(x + arm, y);
        ctx.moveTo(x, y - arm);
        ctx.lineTo(x, y + arm);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

export const gildedNocturneEffect: Effect<GildedNocturneParams> = {
  id: 'gildedNocturne',
  name: 'Gilded Nocturne',
  category: 'color',
  scanAlgorithm: 'structure',
  params: GILDED_NOCTURNE_SCHEMA,
  defaults: GILDED_NOCTURNE_DEFAULTS,
  presets: GILDED_NOCTURNE_PRESETS,

  async render(ctx: EffectContext<GildedNocturneParams>): Promise<void> {
    const { params, out } = ctx;
    const isUniform = ctx.mask?.isUniformSource ?? false;
    const isProcedural =
      params.sourceMode === 'procedural' ||
      (params.sourceMode === 'auto' && isUniform);
    const seed = Math.round(ctx.rng() * 999983);

    let effectiveSource = ctx.source;
    let proceduralBitmap: ImageBitmap | null = null;
    if (isProcedural) {
      const vortexCanvas = buildProceduralVortexCanvas(
        out.width,
        out.height,
        params.palette,
        seed,
      );
      proceduralBitmap = await createImageBitmap(vortexCanvas);
      effectiveSource = proceduralBitmap;
    }

    try {
      runFragmentShader({
        source: effectiveSource,
        fragmentSource: GILDED_BASE_FRAG,
        out,
        mask: ctx.mask,
        scope: ctx.scope,
        uniforms: buildGildedNocturneUniforms(params, seed),
      });

      let sf: StructureFieldData | null = ctx.mask?.structureField ?? null;
      if (!isProcedural && !sf && params.flowEngraving > 2) {
        const sw = Math.min(140, out.width);
        const sh = Math.min(140, out.height);
        const probe = new OffscreenCanvas(Math.max(16, sw), Math.max(16, sh));
        const pCtx = probe.getContext('2d', { willReadFrequently: true });
        if (pCtx) {
          pCtx.drawImage(ctx.source, 0, 0, probe.width, probe.height);
          const rgba = pCtx.getImageData(0, 0, probe.width, probe.height).data;
          sf = computeStructureTensorField(rgba, probe.width, probe.height, 3);
        }
      }

      if (params.mix > 10) {
        drawGoldEngravingOverlay(out, sf, params, seed, isProcedural);
      }
    } finally {
      proceduralBitmap?.close();
    }
  },
};
