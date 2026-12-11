import {
  buildSupersampledTypeSdf,
  STUDIO_FONT_OPTIONS,
  type StudioTypeFont,
} from '../core/typeSdf';
import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export type ExtrudeFontFamily = StudioTypeFont;
export type ExtrudeAlign = 'left' | 'center' | 'right';
export type ExtrudeMode = 'parallel' | 'perspective' | 'isometric';
export type ExtrudeSideStyle = 'smooth' | 'ribbed' | 'wireframe';

export interface ExtrudeTypeParams extends Record<string, unknown> {
  text: string;
  fontFamily: ExtrudeFontFamily;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  align: ExtrudeAlign;
  depth: number;
  angle: number;
  lightAngle: number;
  wallShading: number;
  extrudeMode: ExtrudeMode;
  taper: number;
  sideStyle: ExtrudeSideStyle;
  faceColor: string;
  sideColor: string;
  useSideGradient: boolean;
  sideEndColor: string;
  faceOutline: number;
  outlineColor: string;
  highlightEdge: boolean;
  shadowOpacity: number;
  bgOpacity: number;
  bgColor: string;
}

export const EXTRUDE_TYPE_DEFAULTS: ExtrudeTypeParams = {
  text: 'STYLUSH\nVOLUME\n04',
  fontFamily: 'Inter',
  fontSize: 140,
  lineHeight: 0.95,
  letterSpacing: 0,
  align: 'center',
  depth: 36,
  angle: 135,
  lightAngle: 315,
  wallShading: 75,
  extrudeMode: 'parallel',
  taper: 80,
  sideStyle: 'smooth',
  faceColor: '#fafafa',
  sideColor: '#0284c7',
  useSideGradient: false,
  sideEndColor: '#1e1b4b',
  faceOutline: 0,
  outlineColor: '#09090b',
  highlightEdge: false,
  shadowOpacity: 0.5,
  bgOpacity: 0.65,
  bgColor: '#09090b',
};

export const EXTRUDE_TYPE_SCHEMA: ParamSchema<ExtrudeTypeParams> = {
  text: {
    type: 'text',
    group: 'Typography',
    label: 'Headline Text',
    multiline: true,
    rows: 3,
  },
  fontFamily: {
    type: 'segmented',
    group: 'Typography',
    label: 'Font Family',
    options: STUDIO_FONT_OPTIONS,
  },
  fontSize: {
    type: 'slider',
    group: 'Typography',
    label: 'Font Size',
    min: 40,
    max: 240,
    step: 2,
    unit: 'px',
  },
  lineHeight: {
    type: 'slider',
    group: 'Typography',
    label: 'Line Height',
    min: 0.75,
    max: 1.4,
    step: 0.05,
  },
  letterSpacing: {
    type: 'slider',
    group: 'Typography',
    label: 'Letter Spacing',
    min: -8,
    max: 30,
    step: 1,
    unit: 'px',
  },
  align: {
    type: 'segmented',
    group: 'Typography',
    label: 'Alignment',
    options: [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
    ],
  },
  depth: {
    type: 'slider',
    group: 'Extrusion',
    label: 'Extrude Depth',
    min: 6,
    max: 90,
    step: 2,
    unit: 'px',
  },
  angle: {
    type: 'slider',
    group: 'Extrusion',
    label: 'Extrude Angle',
    min: -180,
    max: 180,
    step: 5,
    unit: '°',
  },
  lightAngle: {
    type: 'slider',
    group: 'Extrusion',
    label: 'Wall Light Angle',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
  },
  wallShading: {
    type: 'slider',
    group: 'Extrusion',
    label: 'Wall Specular Shading',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  extrudeMode: {
    type: 'segmented',
    group: 'Extrusion',
    label: 'Extrude Mode',
    options: [
      { value: 'parallel', label: 'Parallel' },
      { value: 'perspective', label: 'Perspective' },
      { value: 'isometric', label: 'Isometric' },
    ],
  },
  taper: {
    type: 'slider',
    group: 'Extrusion',
    label: 'Back Taper',
    min: 50,
    max: 100,
    step: 2,
    unit: '%',
    visibleWhen: (p) => p.extrudeMode === 'perspective',
  },
  sideStyle: {
    type: 'segmented',
    group: 'Extrusion',
    label: 'Side Style',
    options: [
      { value: 'smooth', label: 'Smooth' },
      { value: 'ribbed', label: 'Ribbed' },
      { value: 'wireframe', label: 'Wireframe' },
    ],
  },
  faceColor: {
    type: 'color',
    group: 'Palette',
    label: 'Face Color',
    swatches: [
      { value: '#fafafa', label: 'WHITE' },
      { value: '#facc15', label: 'ACID' },
      { value: '#38bdf8', label: 'SKY' },
      { value: '#18181b', label: 'INK' },
    ],
  },
  sideColor: {
    type: 'color',
    group: 'Palette',
    label: 'Side Wall',
    swatches: [
      { value: '#0284c7', label: 'COBALT' },
      { value: '#dc2626', label: 'CRIMSON' },
      { value: '#16a34a', label: 'EMERALD' },
      { value: '#52525b', label: 'SLATE' },
    ],
  },
  useSideGradient: {
    type: 'toggle',
    group: 'Palette',
    label: 'Side Gradient',
  },
  sideEndColor: {
    type: 'color',
    group: 'Palette',
    label: 'Side Back Color',
    visibleWhen: (p) => Boolean(p.useSideGradient),
    swatches: [
      { value: '#1e1b4b', label: 'INDIGO' },
      { value: '#450a0a', label: 'OXBLOOD' },
      { value: '#052e16', label: 'PINE' },
      { value: '#09090b', label: 'VOID' },
    ],
  },
  faceOutline: {
    type: 'slider',
    group: 'Palette',
    label: 'Face Outline',
    min: 0,
    max: 6,
    step: 0.5,
    unit: 'px',
  },
  outlineColor: {
    type: 'color',
    group: 'Palette',
    label: 'Outline Color',
    visibleWhen: (p) => Number(p.faceOutline) > 0,
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#fafafa', label: 'WHITE' },
      { value: '#38bdf8', label: 'SKY' },
      { value: '#facc15', label: 'ACID' },
    ],
  },
  highlightEdge: {
    type: 'toggle',
    group: 'Palette',
    label: 'Edge Highlight',
  },
  shadowOpacity: {
    type: 'slider',
    group: 'Backdrop',
    label: 'Drop Shadow',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  bgOpacity: {
    type: 'slider',
    group: 'Backdrop',
    label: 'Image Opacity',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  bgColor: {
    type: 'color',
    group: 'Backdrop',
    label: 'Backdrop Color',
    visibleWhen: (p) => Number(p.bgOpacity) < 1,
    swatches: [
      { value: '#09090b', label: 'VOID' },
      { value: '#18181b', label: 'ZINC' },
      { value: '#0c4a6e', label: 'ABYSS' },
      { value: '#fafafa', label: 'PAPER' },
    ],
  },
};

export const EXTRUDE_TYPE_PRESETS: ReadonlyArray<EffectPreset<ExtrudeTypeParams>> = [
  {
    id: 'cobalt-block',
    label: 'Cobalt Block',
    subtitle: 'Crisp white face with deep blue wall',
    params: {
      depth: 36,
      angle: 135,
      fontSize: 140,
      fontFamily: 'Inter',
      align: 'center',
      extrudeMode: 'parallel',
      sideStyle: 'smooth',
      useSideGradient: false,
      faceColor: '#fafafa',
      sideColor: '#0284c7',
      faceOutline: 0,
      highlightEdge: false,
      shadowOpacity: 0.5,
      bgOpacity: 0.65,
      bgColor: '#09090b',
    },
  },
  {
    id: 'perspective-monolith',
    label: 'Perspective Monolith',
    subtitle: 'Tapered 3D depth with indigo gradient',
    params: {
      depth: 56,
      angle: 120,
      fontSize: 144,
      fontFamily: 'Inter',
      align: 'center',
      extrudeMode: 'perspective',
      taper: 70,
      sideStyle: 'smooth',
      useSideGradient: true,
      faceColor: '#fafafa',
      sideColor: '#38bdf8',
      sideEndColor: '#1e1b4b',
      faceOutline: 0,
      highlightEdge: true,
      shadowOpacity: 0.65,
      bgOpacity: 0.4,
      bgColor: '#09090b',
    },
  },
  {
    id: 'acid-isometric',
    label: 'Acid Isometric',
    subtitle: 'High-contrast yellow slab in isometric projection',
    params: {
      depth: 48,
      angle: 45,
      fontSize: 132,
      fontFamily: 'Inter',
      align: 'center',
      extrudeMode: 'isometric',
      sideStyle: 'smooth',
      useSideGradient: false,
      faceColor: '#facc15',
      sideColor: '#16a34a',
      faceOutline: 2,
      outlineColor: '#09090b',
      highlightEdge: false,
      shadowOpacity: 0.65,
      bgOpacity: 0.45,
      bgColor: '#09090b',
    },
  },
  {
    id: 'ribbed-brutalist',
    label: 'Ribbed Brutalist',
    subtitle: 'Monospace left-aligned ribbed extrusion',
    params: {
      depth: 52,
      angle: 135,
      fontSize: 136,
      fontFamily: 'JetBrains Mono',
      align: 'left',
      extrudeMode: 'parallel',
      sideStyle: 'ribbed',
      useSideGradient: false,
      faceColor: '#fafafa',
      sideColor: '#52525b',
      faceOutline: 1.5,
      outlineColor: '#09090b',
      highlightEdge: true,
      shadowOpacity: 0.6,
      bgOpacity: 0.25,
      bgColor: '#09090b',
    },
  },
  {
    id: 'crimson-monolith',
    label: 'Crimson Monolith',
    subtitle: 'Heavy downward extrusion with oxblood fade',
    params: {
      depth: 64,
      angle: 90,
      fontSize: 148,
      fontFamily: 'Inter',
      align: 'center',
      extrudeMode: 'parallel',
      sideStyle: 'smooth',
      useSideGradient: true,
      faceColor: '#fafafa',
      sideColor: '#dc2626',
      sideEndColor: '#450a0a',
      faceOutline: 0,
      highlightEdge: true,
      shadowOpacity: 0.75,
      bgOpacity: 0.35,
      bgColor: '#09090b',
    },
  },
  {
    id: 'wireframe-3d',
    label: 'Wireframe 3D',
    subtitle: 'Hollow vector slices with perspective taper',
    params: {
      depth: 44,
      angle: -135,
      fontSize: 138,
      fontFamily: 'JetBrains Mono',
      align: 'center',
      extrudeMode: 'perspective',
      taper: 76,
      sideStyle: 'wireframe',
      useSideGradient: true,
      faceColor: '#18181b',
      sideColor: '#38bdf8',
      sideEndColor: '#1e1b4b',
      faceOutline: 2,
      outlineColor: '#38bdf8',
      highlightEdge: false,
      shadowOpacity: 0.35,
      bgOpacity: 0.2,
      bgColor: '#09090b',
    },
  },
];

export interface ExtrudeSliceInput {
  steps: number;
  dx: number;
  dy: number;
  extrudeMode: ExtrudeMode;
  taper: number;
  sideColor: string;
  sideEndColor: string;
  useSideGradient: boolean;
  sideStyle: ExtrudeSideStyle;
}

export interface ExtrudeSlice {
  t: number;
  offsetX: number;
  offsetY: number;
  scale: number;
  r: number;
  g: number;
  b: number;
  color: string;
}

export function computeExtrudeSlices(input: ExtrudeSliceInput): ExtrudeSlice[] {
  const steps = Math.max(1, Math.round(input.steps));
  const [frontR, frontG, frontB] = hexToRgb01(input.sideColor);
  const [backR, backG, backB] = hexToRgb01(input.sideEndColor);
  const backScale = Math.max(0.5, Math.min(1, input.taper / 100));
  const bandPeriod = Math.max(2, Math.round(steps / 10));

  const slices: ExtrudeSlice[] = [];
  for (let s = steps; s >= 1; s--) {
    const t = 1 - s / steps;
    const scale =
      input.extrudeMode === 'perspective'
        ? backScale + (1 - backScale) * t
        : 1;

    const baseR = input.useSideGradient ? backR + (frontR - backR) * t : frontR;
    const baseG = input.useSideGradient ? backG + (frontG - backG) * t : frontG;
    const baseB = input.useSideGradient ? backB + (frontB - backB) * t : frontB;

    let shade = 0.28 + 0.72 * t;
    if (input.sideStyle === 'ribbed') {
      const isBrightBand = Math.floor((steps - s) / bandPeriod) % 2 === 0;
      shade *= isBrightBand ? 1.05 : 0.45;
    }

    const r = Math.max(0, Math.min(255, Math.round(baseR * shade * 255)));
    const g = Math.max(0, Math.min(255, Math.round(baseG * shade * 255)));
    const b = Math.max(0, Math.min(255, Math.round(baseB * shade * 255)));

    slices.push({
      t,
      offsetX: input.dx * s,
      offsetY: input.dy * s,
      scale,
      r,
      g,
      b,
      color: `rgb(${r}, ${g}, ${b})`,
    });
  }

  return slices;
}

const EXTRUDE_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_extra;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_depthPx;
uniform float u_angleRad;
uniform float u_lightRad;
uniform float u_wallShading;
uniform float u_mode; // 0=parallel, 1=perspective, 2=isometric
uniform float u_taper; // back scale [0.5..1]
uniform float u_sideStyle; // 0=smooth, 1=ribbed, 2=wireframe
uniform float u_useGrad;
uniform float u_outlineNorm;
uniform float u_highlight;
uniform float u_shadowOpacity;
uniform float u_bgOpacity;
uniform vec3 u_faceColor;
uniform vec3 u_sideColor;
uniform vec3 u_sideEndColor;
uniform vec3 u_outlineColor;
uniform vec3 u_bgColor;

vec2 toGlyphUv(vec2 uv) {
  if (u_mode > 1.5) {
    // Inverse of isometric shear matrix (1, -0.22; 0.32, 0.92) around center
    vec2 p = uv - 0.5;
    float det = 1.0 * 0.92 - (-0.22) * 0.32;
    vec2 inv = vec2(0.92 * p.x - 0.32 * p.y, 0.22 * p.x + 1.0 * p.y) / det;
    return inv + 0.5;
  }
  return uv;
}

float sampleSdf(vec2 uv) {
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return texture(u_extra, uv).a;
}

vec2 sdfGradient(vec2 uv) {
  vec2 px = 1.5 / max(u_resolution, vec2(1.0));
  float dx = sampleSdf(uv + vec2(px.x, 0.0)) - sampleSdf(uv - vec2(px.x, 0.0));
  float dy = sampleSdf(uv + vec2(0.0, px.y)) - sampleSdf(uv - vec2(0.0, px.y));
  return vec2(dx, dy);
}

void main() {
  vec4 bg = texture(u_image, v_uv);
  vec3 base = mix(u_bgColor, bg.rgb, u_bgOpacity);

  vec2 glyphUv = toGlyphUv(v_uv);
  vec2 dirPx = vec2(cos(u_angleRad), sin(u_angleRad));
  vec2 stepUvMax = (dirPx * u_depthPx) / max(u_resolution, vec2(1.0));

  // Cast soft drop shadow from back extrusion silhouette
  if (u_shadowOpacity > 0.001) {
    vec2 backUv = glyphUv - stepUvMax * 1.15;
    if (u_mode > 0.5 && u_mode < 1.5) {
      backUv = (backUv - 0.5) / max(0.45, u_taper) + 0.5;
    }
    if (backUv.x >= 0.0 && backUv.x <= 1.0 && backUv.y >= 0.0 && backUv.y <= 1.0) {
      float shadowHalo = smoothstep(0.1, 0.92, texture(u_extra, backUv).b);
      base = mix(base, base * 0.16, shadowHalo * u_shadowOpacity);
    }
  }

  float frontSdf = sampleSdf(glyphUv);
  float frontCov = (glyphUv.x >= 0.0 && glyphUv.x <= 1.0 && glyphUv.y >= 0.0 && glyphUv.y <= 1.0)
    ? texture(u_extra, glyphUv).r
    : 0.0;

  // Raymarch side walls along extrusion direction from front (t=0) to back (t=1)
  const int STEPS = 72;
  float hitT = -1.0;
  vec2 hitUv = glyphUv;
  for (int i = 1; i <= STEPS; i++) {
    float t = float(i) / float(STEPS);
    vec2 sampleUv = glyphUv - stepUvMax * t;
    if (u_mode > 0.5 && u_mode < 1.5) {
      float sc = mix(1.0, u_taper, t);
      sampleUv = (sampleUv - 0.5) / max(0.45, sc) + 0.5;
    }
    float s = sampleSdf(sampleUv);
    if (s >= 0.5) {
      hitT = t;
      hitUv = sampleUv;
      break;
    }
  }

  vec3 outRgb = base;

  if (hitT >= 0.0 && frontCov < 0.99) {
    vec3 wallCol = (u_useGrad > 0.5)
      ? mix(u_sideColor, u_sideEndColor, hitT)
      : u_sideColor;

    // Exact 3D wall normal from silhouette SDF gradient
    vec2 grad = sdfGradient(hitUv);
    vec2 surfN = (length(grad) > 1e-4) ? normalize(-grad) : -dirPx;
    vec3 wallN = normalize(vec3(surfN * 0.92, 0.35 - hitT * 0.25));
    vec3 lightDir = normalize(vec3(cos(u_lightRad), sin(u_lightRad), 0.55));
    float lambert = max(0.0, dot(wallN, lightDir));
    float rimSpec = pow(max(0.0, dot(reflect(-lightDir, wallN), vec3(0.0, 0.0, 1.0))), 16.0);

    float depthFade = mix(1.0, 0.36, hitT);
    // Crease ambient occlusion near front face seam
    float creaseAo = mix(0.68, 1.0, smoothstep(0.0, 0.18, hitT));
    float lit = mix(depthFade, depthFade * (0.45 + 0.65 * lambert) * creaseAo + rimSpec * 0.32, u_wallShading);

    if (u_sideStyle > 0.5 && u_sideStyle < 1.5) {
      // Ribbed bands
      float rib = step(0.5, fract(hitT * 9.0));
      lit *= mix(0.48, 1.08, rib);
    } else if (u_sideStyle >= 1.5) {
      // Wireframe contour slices
      float sliceBand = 1.0 - smoothstep(0.0, 0.16, abs(fract(hitT * 10.0) - 0.5));
      float edgeBand = 1.0 - smoothstep(0.0, 0.03, abs(sampleSdf(hitUv) - 0.5));
      lit *= mix(0.18, 1.15, max(sliceBand * 0.85, edgeBand));
    }

    vec3 shadedWall = clamp(wallCol * lit, 0.0, 1.0);
    outRgb = mix(outRgb, shadedWall, 1.0 - frontCov);
  }

  // Front face fill + optional outline + crisp edge highlight
  if (frontCov > 0.005) {
    vec3 face = u_faceColor;
    if (u_highlight > 0.5) {
      float edgeStrip = (1.0 - smoothstep(0.5, 0.54, frontSdf)) * frontCov;
      face = mix(face, vec3(1.0), edgeStrip * 0.45);
    }
    if (u_outlineNorm > 0.001) {
      float fw = max(fwidth(frontSdf), 0.004);
      float innerEdge = smoothstep(0.5 + u_outlineNorm - fw, 0.5 + u_outlineNorm + fw, frontSdf);
      face = mix(u_outlineColor, face, innerEdge);
    }
    outRgb = mix(outRgb, face, frontCov);
  }

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(bg.rgb, outRgb, maskVal), bg.a);
}
`;

export const extrudeTypeEffect: Effect<ExtrudeTypeParams> = {
  id: 'extrudeType',
  name: '3D Extrude',
  category: 'type',
  params: EXTRUDE_TYPE_SCHEMA,
  defaults: EXTRUDE_TYPE_DEFAULTS,
  presets: EXTRUDE_TYPE_PRESETS,
  render(ctx: EffectContext<ExtrudeTypeParams>) {
    const { width, height } = ctx.out;
    const p = ctx.params;
    const scale = width / 900;

    const sdfTex = buildSupersampledTypeSdf({
      width,
      height,
      text: p.text,
      fontFamily: p.fontFamily,
      fontWeight: '800',
      fontSize: p.fontSize,
      lineHeight: p.lineHeight,
      letterSpacing: p.letterSpacing,
      align: p.align,
      autoFit: true,
      bevelRadiusPx: 14,
      spreadPx: 28,
    });

    const modeIdx = p.extrudeMode === 'parallel' ? 0 : p.extrudeMode === 'perspective' ? 1 : 2;
    const styleIdx = p.sideStyle === 'smooth' ? 0 : p.sideStyle === 'ribbed' ? 1 : 2;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: EXTRUDE_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      extraTexture: sdfTex,
      uniforms: {
        u_depthPx: Math.max(2, p.depth * scale),
        u_angleRad: (p.angle * Math.PI) / 180,
        u_lightRad: (p.lightAngle * Math.PI) / 180,
        u_wallShading: Math.max(0, Math.min(1, p.wallShading / 100)),
        u_mode: modeIdx,
        u_taper: Math.max(0.5, Math.min(1, p.taper / 100)),
        u_sideStyle: styleIdx,
        u_useGrad: p.useSideGradient ? 1 : 0,
        u_outlineNorm: p.faceOutline > 0 ? Math.min(0.28, (p.faceOutline * scale) / 28) : 0,
        u_highlight: p.highlightEdge ? 1 : 0,
        u_shadowOpacity: Math.max(0, Math.min(1, p.shadowOpacity)),
        u_bgOpacity: Math.max(0, Math.min(1, p.bgOpacity)),
        u_faceColor: hexToRgb01(p.faceColor),
        u_sideColor: hexToRgb01(p.sideColor),
        u_sideEndColor: hexToRgb01(p.sideEndColor),
        u_outlineColor: hexToRgb01(p.outlineColor),
        u_bgColor: hexToRgb01(p.bgColor),
      },
    });
  },
};
