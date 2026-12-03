import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { type GlUniformValue, hexToRgb01, runFragmentShader } from '../core/webgl2';

export type EdgeThermalMode = 'thermal' | 'cyanotype' | 'edge' | 'contour';
export type EdgeThermalPalette = 'flir' | 'plasma' | 'nightVision' | 'xray' | 'acidHeat';
export type EdgeThermalBlend = 'solid' | 'overlay' | 'screen';

export interface EdgeThermalParams extends Record<string, unknown> {
  mode: EdgeThermalMode;
  palette: EdgeThermalPalette;
  edgeRadius: number;
  edgeBlend: EdgeThermalBlend;
  edgeColor: string;
  bgColor: string;
  contourSteps: number;
  glow: number;
  sensitivity: number;
  contrast: number;
  invert: boolean;
  mix: number;
}

export const EDGE_THERMAL_DEFAULTS: EdgeThermalParams = {
  mode: 'thermal',
  palette: 'flir',
  edgeRadius: 1,
  edgeBlend: 'solid',
  edgeColor: '#38bdf8',
  bgColor: '#09090b',
  contourSteps: 10,
  glow: 0,
  sensitivity: 100,
  contrast: 120,
  invert: false,
  mix: 100,
};

export const EDGE_THERMAL_SCHEMA: ParamSchema<EdgeThermalParams> = {
  mode: {
    type: 'select',
    group: 'Spectrum',
    label: 'Render Mode',
    options: [
      { value: 'thermal', label: 'Thermal' },
      { value: 'contour', label: 'Topographic Contour' },
      { value: 'cyanotype', label: 'Cyanotype' },
      { value: 'edge', label: 'Sobel Edge' },
    ],
  },
  palette: {
    type: 'select',
    group: 'Spectrum',
    label: 'Thermal Palette',
    visibleWhen: (p) => p.mode === 'thermal' || p.mode === 'contour',
    options: [
      { value: 'flir', label: 'FLIR Ironbow' },
      { value: 'plasma', label: 'Plasma' },
      { value: 'nightVision', label: 'Night Vision' },
      { value: 'xray', label: 'X-Ray' },
      { value: 'acidHeat', label: 'Acid Heat' },
    ],
  },
  contourSteps: {
    type: 'slider',
    group: 'Spectrum',
    label: 'Contour Steps',
    min: 4,
    max: 24,
    step: 1,
    visibleWhen: (p) => p.mode === 'contour',
  },
  edgeRadius: {
    type: 'slider',
    group: 'Edge',
    label: 'Edge Radius',
    min: 1,
    max: 4,
    step: 0.5,
    unit: 'px',
    visibleWhen: (p) => p.mode === 'edge',
  },
  edgeBlend: {
    type: 'segmented',
    group: 'Edge',
    label: 'Edge Blend',
    visibleWhen: (p) => p.mode === 'edge',
    options: [
      { value: 'solid', label: 'Solid' },
      { value: 'overlay', label: 'Overlay' },
      { value: 'screen', label: 'Screen' },
    ],
  },
  edgeColor: {
    type: 'color',
    group: 'Edge',
    label: 'Edge Color',
    visibleWhen: (p) => p.mode === 'edge',
    swatches: [
      { value: '#38bdf8', label: 'Cyan' },
      { value: '#f43f5e', label: 'Rose' },
      { value: '#a3e635', label: 'Lime' },
      { value: '#18181b', label: 'Ink' },
      { value: '#fafaf9', label: 'Paper' },
    ],
  },
  bgColor: {
    type: 'color',
    group: 'Edge',
    label: 'Background Color',
    visibleWhen: (p) => p.mode === 'edge' && p.edgeBlend === 'solid',
    swatches: [
      { value: '#09090b', label: 'Obsidian' },
      { value: '#18181b', label: 'Charcoal' },
      { value: '#f5f5f4', label: 'Warm Paper' },
      { value: '#041226', label: 'Midnight' },
    ],
  },
  sensitivity: {
    type: 'slider',
    group: 'Tone',
    label: 'Edge Sensitivity / Gain',
    min: 20,
    max: 200,
    step: 5,
    unit: '%',
  },
  contrast: {
    type: 'slider',
    group: 'Tone',
    label: 'Contrast',
    min: 60,
    max: 180,
    step: 5,
    unit: '%',
  },
  glow: {
    type: 'slider',
    group: 'Tone',
    label: 'Glow',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  invert: {
    type: 'toggle',
    group: 'Tone',
    label: 'Invert Tone',
  },
  mix: {
    type: 'slider',
    group: 'Tone',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const EDGE_THERMAL_PRESETS: ReadonlyArray<EffectPreset<EdgeThermalParams>> = [
  {
    id: 'flirThermal',
    label: 'FLIR Thermal',
    subtitle: '5-stop infrared heat',
    params: {
      mode: 'thermal',
      palette: 'flir',
      sensitivity: 105,
      contrast: 120,
      glow: 15,
      invert: false,
      mix: 100,
    },
  },
  {
    id: 'plasmaHeat',
    label: 'Plasma Heat',
    subtitle: 'Violet-to-amber spectrum',
    params: {
      mode: 'thermal',
      palette: 'plasma',
      sensitivity: 115,
      contrast: 130,
      glow: 20,
      invert: false,
      mix: 100,
    },
  },
  {
    id: 'topographicContour',
    label: 'Topographic Contour',
    subtitle: 'Thermal elevation iso-lines',
    params: {
      mode: 'contour',
      palette: 'flir',
      contourSteps: 12,
      sensitivity: 105,
      contrast: 125,
      glow: 10,
      invert: false,
      mix: 100,
    },
  },
  {
    id: 'cyanotype',
    label: 'Cyanotype Sun',
    subtitle: 'Prussian blue print',
    params: {
      mode: 'cyanotype',
      sensitivity: 100,
      contrast: 125,
      glow: 0,
      invert: false,
      mix: 100,
    },
  },
  {
    id: 'sobelInk',
    label: 'Sobel Ink Edge',
    subtitle: 'Architectural linework',
    params: {
      mode: 'edge',
      edgeRadius: 1,
      edgeBlend: 'solid',
      edgeColor: '#18181b',
      bgColor: '#f5f5f4',
      sensitivity: 120,
      contrast: 130,
      glow: 0,
      invert: false,
      mix: 100,
    },
  },
  {
    id: 'neonOverlay',
    label: 'Neon Overlay',
    subtitle: 'Glowing edge screen',
    params: {
      mode: 'edge',
      edgeRadius: 1.5,
      edgeBlend: 'screen',
      edgeColor: '#38bdf8',
      sensitivity: 135,
      contrast: 140,
      glow: 45,
      invert: false,
      mix: 100,
    },
  },
];

const MODE_INDEX: Record<EdgeThermalMode, number> = {
  edge: 0,
  thermal: 1,
  cyanotype: 2,
  contour: 3,
};

const PALETTE_INDEX: Record<EdgeThermalPalette, number> = {
  flir: 0,
  plasma: 1,
  nightVision: 2,
  xray: 3,
  acidHeat: 4,
};

const EDGE_BLEND_INDEX: Record<EdgeThermalBlend, number> = {
  solid: 0,
  overlay: 1,
  screen: 2,
};

export function buildEdgeThermalUniforms(
  params: EdgeThermalParams,
): Record<string, GlUniformValue> {
  return {
    u_mode: MODE_INDEX[params.mode] ?? 1,
    u_palette: PALETTE_INDEX[params.palette] ?? 0,
    u_edgeRadius: params.edgeRadius,
    u_edgeBlend: EDGE_BLEND_INDEX[params.edgeBlend] ?? 0,
    u_edgeColor: hexToRgb01(params.edgeColor),
    u_bgColor: hexToRgb01(params.bgColor),
    u_contourSteps: params.contourSteps,
    u_glow: params.glow / 100,
    u_sensitivity: params.sensitivity / 100,
    u_contrast: params.contrast / 100,
    u_invert: params.invert ? 1 : 0,
    u_mix: params.mix / 100,
  };
}

const EDGE_THERMAL_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_mode;         // 0=edge, 1=thermal, 2=cyanotype, 3=contour
uniform float u_palette;      // 0=flir, 1=plasma, 2=nightVision, 3=xray, 4=acidHeat
uniform float u_edgeRadius;
uniform float u_edgeBlend;    // 0=solid, 1=overlay, 2=screen
uniform vec3 u_edgeColor;
uniform vec3 u_bgColor;
uniform float u_contourSteps;
uniform float u_glow;
uniform float u_sensitivity;
uniform float u_contrast;
uniform float u_invert;
uniform float u_mix;

float sampleLum(vec2 uv) {
  vec3 c = texture(u_image, clamp(uv, 0.0, 1.0)).rgb;
  return dot(c, vec3(0.299, 0.587, 0.114));
}

float toneLum(float lum) {
  float t = clamp((lum - 0.5) * u_contrast + 0.5, 0.0, 1.0);
  t = clamp(t * (0.65 + u_sensitivity * 0.35), 0.0, 1.0);
  if (u_invert > 0.5) t = 1.0 - t;
  return t;
}

vec3 ramp5(vec3 c0, vec3 c1, vec3 c2, vec3 c3, vec3 c4, float t) {
  float x = clamp(t, 0.0, 1.0);
  if (x < 0.25) return mix(c0, c1, x / 0.25);
  if (x < 0.50) return mix(c1, c2, (x - 0.25) / 0.25);
  if (x < 0.75) return mix(c2, c3, (x - 0.50) / 0.25);
  return mix(c3, c4, (x - 0.75) / 0.25);
}

vec3 samplePalette(int pal, float t) {
  if (pal == 0) {
    // FLIR Ironbow
    return ramp5(
      vec3(0.05, 0.03, 0.18),
      vec3(0.42, 0.04, 0.58),
      vec3(0.92, 0.22, 0.18),
      vec3(0.98, 0.78, 0.12),
      vec3(0.99, 0.99, 0.92),
      t
    );
  }
  if (pal == 1) {
    // Plasma
    return ramp5(
      vec3(0.05, 0.03, 0.53),
      vec3(0.49, 0.01, 0.66),
      vec3(0.80, 0.28, 0.47),
      vec3(0.97, 0.58, 0.25),
      vec3(0.94, 0.98, 0.13),
      t
    );
  }
  if (pal == 2) {
    // Night Vision phosphor green
    return ramp5(
      vec3(0.01, 0.03, 0.02),
      vec3(0.03, 0.16, 0.07),
      vec3(0.08, 0.42, 0.16),
      vec3(0.24, 0.82, 0.36),
      vec3(0.78, 1.00, 0.82),
      t
    );
  }
  if (pal == 3) {
    // X-Ray radiograph
    return ramp5(
      vec3(0.02, 0.03, 0.05),
      vec3(0.12, 0.18, 0.25),
      vec3(0.32, 0.46, 0.56),
      vec3(0.66, 0.78, 0.87),
      vec3(0.95, 0.98, 1.00),
      t
    );
  }
  // 4 = Acid Heat
  return ramp5(
    vec3(0.04, 0.02, 0.08),
    vec3(0.18, 0.00, 0.97),
    vec3(0.00, 0.96, 0.83),
    vec3(1.00, 0.89, 0.25),
    vec3(1.00, 0.00, 0.43),
    t
  );
}

float sobelMag(vec2 uv, vec2 px) {
  float tl = sampleLum(uv + vec2(-px.x, -px.y));
  float tc = sampleLum(uv + vec2(0.0, -px.y));
  float tr = sampleLum(uv + vec2(px.x, -px.y));
  float ml = sampleLum(uv + vec2(-px.x, 0.0));
  float mr = sampleLum(uv + vec2(px.x, 0.0));
  float bl = sampleLum(uv + vec2(-px.x, px.y));
  float bc = sampleLum(uv + vec2(0.0, px.y));
  float br = sampleLum(uv + vec2(px.x, px.y));

  float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
  float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
  float mag = clamp(length(vec2(gx, gy)) * u_sensitivity * 1.4, 0.0, 1.0);
  return clamp((mag - 0.5) * u_contrast + 0.5, 0.0, 1.0);
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  int mode = int(u_mode + 0.5);
  int pal = int(u_palette + 0.5);
  vec3 col = orig.rgb;

  if (mode == 0) {
    vec2 px = (1.0 / u_resolution) * max(u_edgeRadius, 0.5);
    float mag = sobelMag(v_uv, px);
    if (u_invert > 0.5) mag = 1.0 - mag;

    float glowTerm = 0.0;
    if (u_glow > 0.001) {
      vec2 gpx = px * 2.5;
      float g1 = sobelMag(v_uv + vec2(gpx.x, 0.0), px);
      float g2 = sobelMag(v_uv + vec2(-gpx.x, 0.0), px);
      float g3 = sobelMag(v_uv + vec2(0.0, gpx.y), px);
      float g4 = sobelMag(v_uv + vec2(0.0, -gpx.y), px);
      float halo = (mag + g1 + g2 + g3 + g4) * 0.2;
      glowTerm = pow(max(halo, 0.0001), 0.75) * u_glow * 0.9;
    }

    int blendMode = int(u_edgeBlend + 0.5);
    if (blendMode == 0) {
      col = mix(u_bgColor, u_edgeColor, mag);
      col = clamp(col + u_edgeColor * glowTerm, 0.0, 1.0);
    } else if (blendMode == 1) {
      vec3 ov = mix(
        2.0 * orig.rgb * u_edgeColor,
        1.0 - 2.0 * (1.0 - orig.rgb) * (1.0 - u_edgeColor),
        step(0.5, orig.rgb)
      );
      col = mix(orig.rgb, ov, mag);
      col = clamp(col + u_edgeColor * glowTerm, 0.0, 1.0);
    } else {
      vec3 edgeLight = u_edgeColor * clamp(mag + glowTerm, 0.0, 1.0);
      col = 1.0 - (1.0 - orig.rgb) * (1.0 - edgeLight);
    }
  } else if (mode == 1) {
    float lum = toneLum(sampleLum(v_uv));
    col = samplePalette(pal, lum);
    if (u_glow > 0.001) {
      float hot = pow(max(smoothstep(0.55, 1.0, lum), 0.0001), 1.4);
      col = clamp(col + col * hot * u_glow * 0.5, 0.0, 1.0);
    }
  } else if (mode == 2) {
    // Prussian blue cyanotype sun-print
    float lum = clamp((sampleLum(v_uv) - 0.5) * u_contrast + 0.5, 0.0, 1.0);
    if (u_invert > 0.5) lum = 1.0 - lum;
    vec3 prussian = vec3(0.04, 0.14, 0.34);
    vec3 midBlue = vec3(0.11, 0.36, 0.65);
    vec3 paper = vec3(0.95, 0.96, 0.94);
    col = (lum < 0.55)
      ? mix(prussian, midBlue, lum / 0.55)
      : mix(midBlue, paper, (lum - 0.55) / 0.45);
    if (u_glow > 0.001) {
      float highlight = pow(max(smoothstep(0.65, 1.0, lum), 0.0001), 1.5);
      col = clamp(col + paper * highlight * u_glow * 0.25, 0.0, 1.0);
    }
  } else {
    // 3 = Topographic contour iso-lines over selected thermal palette
    float lum = toneLum(sampleLum(v_uv));
    vec3 baseCol = samplePalette(pal, lum);
    float steps = max(u_contourSteps, 1.0);
    float scaled = lum * steps;
    float fw = max(fwidth(scaled), 0.0001);

    vec2 px = 1.0 / u_resolution;
    float lumR = toneLum(sampleLum(v_uv + vec2(px.x, 0.0)));
    float lumD = toneLum(sampleLum(v_uv + vec2(0.0, px.y)));
    float neighborDelta = max(abs(lumR - lum), abs(lumD - lum)) * steps;

    float f = fract(scaled);
    float dist = min(f, 1.0 - f);
    float aaWidth = clamp(max(fw, neighborDelta * 0.75) * 1.15, 0.02, 0.48);
    float line = 1.0 - smoothstep(0.0, aaWidth, dist);

    float baseLum = dot(baseCol, vec3(0.299, 0.587, 0.114));
    vec3 lineCol = mix(vec3(0.98, 0.99, 1.0), vec3(0.04, 0.04, 0.06), step(0.62, baseLum));
    col = mix(baseCol, lineCol, line * 0.85);
    if (u_glow > 0.001) {
      col = clamp(col + baseCol * line * u_glow * 0.65, 0.0, 1.0);
    }
  }

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, col, u_mix * maskVal), orig.a);
}
`;

export const edgeThermalEffect: Effect<EdgeThermalParams> = {
  id: 'edgeThermal',
  name: 'Edge & Thermal',
  category: 'color',
  params: EDGE_THERMAL_SCHEMA,
  defaults: EDGE_THERMAL_DEFAULTS,
  presets: EDGE_THERMAL_PRESETS,

  render(ctx: EffectContext<EdgeThermalParams>): void {
    runFragmentShader({
      source: ctx.source,
      fragmentSource: EDGE_THERMAL_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: buildEdgeThermalUniforms(ctx.params),
    });
  },
};
