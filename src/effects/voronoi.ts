import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface VoronoiParams extends Record<string, unknown> {
  cellCount: number;
  jitter: number;
  facetShading: number;
  borderWidth: number;
  borderColor: string;
  mix: number;
}

export const VORONOI_DEFAULTS: VoronoiParams = {
  cellCount: 36,
  jitter: 85,
  facetShading: 25,
  borderWidth: 1.0,
  borderColor: '#18181b',
  mix: 100,
};

export const VORONOI_SCHEMA: ParamSchema<VoronoiParams> = {
  cellCount: {
    type: 'slider',
    group: 'Cells',
    label: 'Cell Density',
    min: 8,
    max: 120,
    step: 2,
  },
  jitter: {
    type: 'slider',
    group: 'Cells',
    label: 'Site Irregularity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  facetShading: {
    type: 'slider',
    group: 'Cells',
    label: 'Low-Poly Bevel Shading',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  borderWidth: {
    type: 'slider',
    group: 'Borders',
    label: 'Cell Border Width',
    min: 0,
    max: 3.0,
    step: 0.2,
    format: (v) => `${v.toFixed(1)}px`,
  },
  borderColor: {
    type: 'color',
    group: 'Borders',
    label: 'Border Color',
    swatches: [
      { value: '#18181b', label: 'INK' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#09090b', label: 'VOID' },
      { value: '#38bdf8', label: 'CYAN' },
    ],
  },
  mix: {
    type: 'slider',
    group: 'Borders',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const VORONOI_PRESETS: ReadonlyArray<EffectPreset<VoronoiParams>> = [
  {
    id: 'stainedMosaic',
    label: 'Stained Mosaic',
    subtitle: 'Lead-lined glass cells',
    params: {
      cellCount: 34,
      jitter: 85,
      facetShading: 20,
      borderWidth: 1.6,
      borderColor: '#18181b',
      mix: 100,
    },
  },
  {
    id: 'lowPoly',
    label: 'Low-Poly Facets',
    subtitle: 'Beveled crystal planes',
    params: {
      cellCount: 48,
      jitter: 92,
      facetShading: 65,
      borderWidth: 0,
      mix: 100,
    },
  },
  {
    id: 'crystalGrid',
    label: 'Crystal Grid',
    subtitle: 'Uniform geometric tiles',
    params: {
      cellCount: 28,
      jitter: 22,
      facetShading: 40,
      borderWidth: 1.0,
      borderColor: '#ffffff',
      mix: 100,
    },
  },
  {
    id: 'macroCells',
    label: 'Macro Cells',
    subtitle: 'Large abstract shards',
    params: {
      cellCount: 14,
      jitter: 95,
      facetShading: 30,
      borderWidth: 1.2,
      borderColor: '#09090b',
      mix: 100,
    },
  },
];

const VORONOI_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_cellCount;
uniform float u_jitter;
uniform float u_facet;
uniform float u_borderWidth;
uniform vec3 u_borderColor;
uniform float u_mix;
uniform float u_seed;

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973) + u_seed * 0.013);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

void main() {
  vec4 orig = texture(u_image, v_uv);
  float aspect = u_resolution.x / max(1.0, u_resolution.y);
  vec2 scale = vec2(u_cellCount * aspect, u_cellCount);
  vec2 st = v_uv * scale;
  vec2 iSt = floor(st);
  vec2 fSt = fract(st);

  float d1 = 8.0;
  float d2 = 8.0;
  vec2 bestSite = vec2(0.0);
  vec2 bestDelta = vec2(0.0);

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 neighbor = vec2(float(x), float(y));
      vec2 point = 0.5 + (hash22(iSt + neighbor) - 0.5) * u_jitter;
      vec2 diff = neighbor + point - fSt;
      float d = length(diff);
      if (d < d1) {
        d2 = d1;
        d1 = d;
        bestSite = (iSt + neighbor + point) / scale;
        bestDelta = diff;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }

  vec3 cellCol = texture(u_image, clamp(bestSite, 0.0, 1.0)).rgb;

  // Low-poly bevel highlight from cell vector direction
  float bevel = dot(normalize(bestDelta + 0.0001), normalize(vec2(-0.6, -0.8)));
  cellCol = clamp(cellCol + bevel * u_facet * 0.18, 0.0, 1.0);

  // Crisp Voronoi edge distance (d2 - d1)
  if (u_borderWidth > 0.05) {
    float edgeDist = (d2 - d1) * (u_resolution.y / u_cellCount);
    float edge = 1.0 - smoothstep(u_borderWidth * 0.5, u_borderWidth * 0.5 + 1.0, edgeDist);
    cellCol = mix(cellCol, u_borderColor, edge);
  }

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, cellCol, u_mix * maskVal), orig.a);
}
`;

export const voronoiEffect: Effect<VoronoiParams> = {
  id: 'voronoi',
  name: 'Voronoi Mosaic',
  category: 'distort',
  params: VORONOI_SCHEMA,
  defaults: VORONOI_DEFAULTS,
  presets: VORONOI_PRESETS,

  render(ctx: EffectContext<VoronoiParams>): void {
    const { params } = ctx;
    runFragmentShader({
      source: ctx.source,
      fragmentSource: VORONOI_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_cellCount: params.cellCount,
        u_jitter: params.jitter / 100,
        u_facet: params.facetShading / 100,
        u_borderWidth: params.borderWidth,
        u_borderColor: hexToRgb01(params.borderColor),
        u_mix: params.mix / 100,
        u_seed: ctx.rng() * 1000,
      },
    });
  },
};
