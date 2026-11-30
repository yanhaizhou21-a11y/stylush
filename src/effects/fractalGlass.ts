import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface FractalGlassParams extends Record<string, unknown> {
  coverage: 'split' | 'full' | 'center' | 'diagonal';
  splitPosition: number;
  tileCount: number;
  refraction: number;
  lensCurve: number;
  cornerRadius: number;
  dispersion: number;
  frost: number;
  bevelOpacity: number;
  tint: string;
  tintOpacity: number;
  grain: number;
}

export const FRACTAL_GLASS_DEFAULTS: FractalGlassParams = {
  coverage: 'split',
  splitPosition: 50,
  tileCount: 8,
  refraction: 28,
  lensCurve: 68,
  cornerRadius: 18,
  dispersion: 5,
  frost: 3,
  bevelOpacity: 0.55,
  tint: '#e4e4e7',
  tintOpacity: 0.08,
  grain: 0.03,
};

export const FRACTAL_GLASS_SCHEMA: ParamSchema<FractalGlassParams> = {
  coverage: {
    type: 'segmented',
    group: 'Layout',
    label: 'Coverage',
    options: [
      { value: 'split', label: 'Split' },
      { value: 'full', label: 'Full' },
      { value: 'center', label: 'Center' },
      { value: 'diagonal', label: 'Diagonal' },
    ],
  },
  splitPosition: {
    type: 'slider',
    group: 'Layout',
    label: 'Split Position',
    min: 15,
    max: 85,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.coverage === 'split' || p.coverage === 'diagonal',
  },
  tileCount: {
    type: 'slider',
    group: 'Glass Tiles',
    label: 'Tile Count',
    min: 3,
    max: 24,
    step: 1,
  },
  refraction: {
    type: 'slider',
    group: 'Glass Tiles',
    label: 'Refraction',
    min: 0,
    max: 60,
    step: 1,
    unit: 'px',
  },
  lensCurve: {
    type: 'slider',
    group: 'Glass Tiles',
    label: 'Lens Curve',
    min: 0,
    max: 100,
    step: 2,
    unit: '%',
  },
  cornerRadius: {
    type: 'slider',
    group: 'Glass Tiles',
    label: 'Corner Radius',
    min: 0,
    max: 45,
    step: 1,
    unit: '%',
  },
  dispersion: {
    type: 'slider',
    group: 'Optics & Surface',
    label: 'Dispersion',
    min: 0,
    max: 20,
    step: 0.5,
    unit: 'px',
  },
  frost: {
    type: 'slider',
    group: 'Optics & Surface',
    label: 'Frost Blur',
    min: 0,
    max: 14,
    step: 1,
    unit: 'px',
  },
  bevelOpacity: {
    type: 'slider',
    group: 'Optics & Surface',
    label: 'Bevel Highlight',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  tint: {
    type: 'color',
    group: 'Optics & Surface',
    label: 'Glass Tint',
    swatches: [
      { value: '#e4e4e7', label: 'ICE' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#09090b', label: 'SMOKE' },
      { value: '#fef08a', label: 'AMBER' },
    ],
  },
  tintOpacity: {
    type: 'slider',
    group: 'Optics & Surface',
    label: 'Tint Opacity',
    min: 0,
    max: 0.5,
    step: 0.02,
    format: (v) => `${Math.round(v * 100)}%`,
  },
  grain: {
    type: 'slider',
    group: 'Optics & Surface',
    label: 'Micro Grain',
    min: 0,
    max: 0.2,
    step: 0.01,
    format: (v) => `${Math.round(v * 500)}%`,
  },
};

export const FRACTAL_GLASS_PRESETS: ReadonlyArray<EffectPreset<FractalGlassParams>> = [
  {
    id: 'split-crystal',
    label: 'Split Crystal',
    subtitle: 'Half-frame faceted lens grid with crisp bevels',
    params: {
      coverage: 'split',
      splitPosition: 50,
      tileCount: 8,
      refraction: 28,
      lensCurve: 68,
      cornerRadius: 18,
      dispersion: 5,
      frost: 3,
      bevelOpacity: 0.55,
      tint: '#e4e4e7',
      tintOpacity: 0.08,
      grain: 0.03,
    },
  },
  {
    id: 'full-prism-wall',
    label: 'Full Prism Wall',
    subtitle: 'Edge-to-edge architectural glass block matrix',
    params: {
      coverage: 'full',
      tileCount: 10,
      refraction: 36,
      lensCurve: 80,
      cornerRadius: 12,
      dispersion: 8.5,
      frost: 2,
      bevelOpacity: 0.65,
      tint: '#38bdf8',
      tintOpacity: 0.1,
      grain: 0.02,
    },
  },
  {
    id: 'center-lens-pane',
    label: 'Center Lens Pane',
    subtitle: 'Floating central glass panel with soft frost',
    params: {
      coverage: 'center',
      tileCount: 6,
      refraction: 24,
      lensCurve: 60,
      cornerRadius: 28,
      dispersion: 4,
      frost: 5,
      bevelOpacity: 0.7,
      tint: '#e4e4e7',
      tintOpacity: 0.14,
      grain: 0.04,
    },
  },
  {
    id: 'diagonal-fracture',
    label: 'Diagonal Fracture',
    subtitle: 'Angled crystal partition with warm amber tint',
    params: {
      coverage: 'diagonal',
      splitPosition: 52,
      tileCount: 12,
      refraction: 32,
      lensCurve: 74,
      cornerRadius: 8,
      dispersion: 7,
      frost: 1,
      bevelOpacity: 0.6,
      tint: '#fef08a',
      tintOpacity: 0.1,
      grain: 0.03,
    },
  },
];

const FRACTAL_GLASS_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_coverage;
uniform float u_splitPosition;
uniform float u_tileCount;
uniform float u_refraction;
uniform float u_lensCurve;
uniform float u_cornerRadius;
uniform float u_dispersion;
uniform float u_frost;
uniform float u_bevelOpacity;
uniform vec3 u_tint;
uniform float u_tintOpacity;
uniform float u_grain;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec4 sharp = texture(u_image, v_uv);
  vec2 aspect = vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0);
  vec2 px = 1.0 / max(vec2(1.0), u_resolution);

  // Aspect-corrected square tile grid centered on the canvas
  vec2 gridUv = (v_uv - 0.5) * aspect * u_tileCount;
  vec2 local = fract(gridUv) - 0.5;

  float halfSize = 0.48;
  float cornerR = clamp(u_cornerRadius, 0.0, 0.45);
  float d = sdRoundBox(local, vec2(halfSize), cornerR);
  float tileMask = 1.0 - smoothstep(-0.015, 0.015, d);

  // Pillow / lens distortion normal inside each tile
  float rNorm = clamp(length(local) * 2.0, 0.0, 1.414);
  float curve = mix(1.0, 1.0 + 1.8 * rNorm * rNorm, u_lensCurve);
  vec2 refractVec = local * 2.0 * curve;

  vec2 refractOff = refractVec * (u_refraction * px) * tileMask;
  vec2 dispOff = refractVec * (u_dispersion * px) * tileMask;

  vec2 uvR = clamp(v_uv + refractOff + dispOff, 0.0, 1.0);
  vec2 uvG = clamp(v_uv + refractOff, 0.0, 1.0);
  vec2 uvB = clamp(v_uv + refractOff - dispOff, 0.0, 1.0);

  // 3x3 frost blur kernel with chromatic dispersion
  vec3 glassCol = vec3(0.0);
  if (u_frost > 0.05) {
    float stepScale = u_frost * 0.75;
    vec3 sum = vec3(0.0);
    for (int ix = -1; ix <= 1; ix++) {
      for (int iy = -1; iy <= 1; iy++) {
        vec2 off = vec2(float(ix), float(iy)) * stepScale * px;
        float r = texture(u_image, clamp(uvR + off, 0.0, 1.0)).r;
        float g = texture(u_image, clamp(uvG + off, 0.0, 1.0)).g;
        float b = texture(u_image, clamp(uvB + off, 0.0, 1.0)).b;
        sum += vec3(r, g, b);
      }
    }
    glassCol = sum / 9.0;
  } else {
    glassCol = vec3(
      texture(u_image, uvR).r,
      texture(u_image, uvG).g,
      texture(u_image, uvB).b
    );
  }

  // Subtle glass tint
  glassCol = mix(glassCol, u_tint, u_tintOpacity);

  // Crisp tile seam & inner specular bevel highlight
  float seam = smoothstep(-0.012, 0.018, d);
  glassCol = mix(glassCol, glassCol * 0.55, seam * (0.35 + 0.45 * u_bevelOpacity));

  float innerRim = exp(-abs(d + 0.02) * 90.0) * tileMask;
  float dir = clamp(dot(normalize(local + vec2(1e-5)), normalize(vec2(-0.7, -0.7))) * 0.5 + 0.5, 0.0, 1.0);
  float specular = innerRim * (0.35 + 0.65 * dir) * u_bevelOpacity;
  float rimLine = exp(-abs(d) * 140.0) * u_bevelOpacity * 0.45;
  glassCol = clamp(glassCol + vec3(0.95, 0.98, 1.0) * (specular + rimLine), 0.0, 1.0);

  // Micro-grain
  float g = (hash21(v_uv * u_resolution) - 0.5) * u_grain;
  glassCol = clamp(glassCol + g, 0.0, 1.0);

  // Coverage modes: 0=split, 1=full, 2=center, 3=diagonal
  int covMode = int(u_coverage + 0.5);
  float covMask = 1.0;
  if (covMode == 0) {
    covMask = smoothstep(u_splitPosition - 0.003, u_splitPosition + 0.003, v_uv.x);
  } else if (covMode == 2) {
    vec2 cp = (v_uv - 0.5) * aspect;
    float cd = sdRoundBox(cp, vec2(0.32 * aspect.x, 0.32), 0.04);
    covMask = 1.0 - smoothstep(-0.004, 0.004, cd);
  } else if (covMode == 3) {
    float diag = (v_uv.x + (1.0 - v_uv.y)) * 0.5;
    covMask = smoothstep(u_splitPosition - 0.003, u_splitPosition + 0.003, diag);
  }

  vec3 outRgb = mix(sharp.rgb, glassCol, covMask);

  if (u_hasMask == 1) {
    float maskVal = texture(u_mask, v_uv).r;
    outRgb = mix(sharp.rgb, outRgb, maskVal);
  }

  fragColor = vec4(outRgb, sharp.a);
}
`;

export const fractalGlassEffect: Effect<FractalGlassParams> = {
  id: 'fractalGlass',
  name: 'Fractal Glass',
  category: 'distort',
  params: FRACTAL_GLASS_SCHEMA,
  defaults: FRACTAL_GLASS_DEFAULTS,
  presets: FRACTAL_GLASS_PRESETS,
  render(ctx: EffectContext<FractalGlassParams>): void {
    const p = ctx.params;
    const coverageIdx =
      p.coverage === 'split'
        ? 0
        : p.coverage === 'full'
          ? 1
          : p.coverage === 'center'
            ? 2
            : 3;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: FRACTAL_GLASS_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_coverage: coverageIdx,
        u_splitPosition: p.splitPosition / 100,
        u_tileCount: p.tileCount,
        u_refraction: p.refraction,
        u_lensCurve: p.lensCurve / 100,
        u_cornerRadius: p.cornerRadius / 100,
        u_dispersion: p.dispersion,
        u_frost: p.frost,
        u_bevelOpacity: p.bevelOpacity,
        u_tint: hexToRgb01(p.tint),
        u_tintOpacity: p.tintOpacity,
        u_grain: p.grain,
      },
    });
  },
};
