import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import {
  buildScopeMaskCanvas,
  hexToRgb01,
  runFragmentShader,
} from '../core/webgl2';

export interface DitherParams extends Record<string, unknown> {
  algorithm: 'bayer4' | 'bayer8' | 'mac1bit' | 'floydSteinberg' | 'atkinson';
  pixelScale: number;
  levels: number;
  threshold: number;
  palette: 'mono' | 'color' | 'mac' | 'gameboy' | 'amber';
  inkColor: string;
  paperColor: string;
  contrast: number;
}

export const DITHER_DEFAULTS: DitherParams = {
  algorithm: 'atkinson',
  pixelScale: 2,
  levels: 2,
  threshold: 0,
  palette: 'mac',
  inkColor: '#18181b',
  paperColor: '#f4f4f0',
  contrast: 115,
};

export const DITHER_SCHEMA: ParamSchema<DitherParams> = {
  algorithm: {
    type: 'select',
    group: 'Dither',
    label: 'Algorithm',
    options: [
      { value: 'atkinson', label: 'Atkinson (HyperCard Mac)' },
      { value: 'floydSteinberg', label: 'Floyd–Steinberg' },
      { value: 'bayer8', label: 'Bayer 8×8 Ordered' },
      { value: 'bayer4', label: 'Bayer 4×4 Ordered' },
      { value: 'mac1bit', label: '1-Bit Threshold' },
    ],
  },
  pixelScale: {
    type: 'slider',
    group: 'Dither',
    label: 'Pixel Size',
    min: 1,
    max: 8,
    step: 1,
    unit: 'px',
  },
  levels: {
    type: 'slider',
    group: 'Dither',
    label: 'Color Levels',
    min: 2,
    max: 8,
    step: 1,
  },
  threshold: {
    type: 'slider',
    group: 'Dither',
    label: 'Threshold Bias',
    min: -50,
    max: 50,
    step: 1,
  },
  contrast: {
    type: 'slider',
    group: 'Dither',
    label: 'Contrast',
    min: 50,
    max: 200,
    step: 5,
    unit: '%',
  },
  palette: {
    type: 'select',
    group: 'Palette',
    label: 'Palette',
    options: [
      { value: 'mac', label: 'Classic Mac (B&W)' },
      { value: 'mono', label: 'Custom Two-Tone' },
      { value: 'color', label: 'Quantized Source Color' },
      { value: 'gameboy', label: 'Pocket Olive (4-Shade)' },
      { value: 'amber', label: 'Amber Phosphor CRT' },
    ],
  },
  inkColor: {
    type: 'color',
    group: 'Palette',
    label: 'Ink Color',
    visibleWhen: (p) => p.palette === 'mono',
    swatches: [
      { value: '#18181b', label: 'INK' },
      { value: '#0284c7', label: 'BLUE' },
      { value: '#dc2626', label: 'RED' },
      { value: '#fafafa', label: 'WHITE' },
    ],
  },
  paperColor: {
    type: 'color',
    group: 'Palette',
    label: 'Paper Color',
    visibleWhen: (p) => p.palette === 'mono',
    swatches: [
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#dcdcdc', label: 'STONE' },
      { value: '#09090b', label: 'VOID' },
    ],
  },
};

export const DITHER_PRESETS: ReadonlyArray<EffectPreset<DitherParams>> = [
  {
    id: 'macClassic',
    label: '1-Bit Classic Mac',
    subtitle: 'Atkinson crisp bitmap',
    params: {
      algorithm: 'atkinson',
      pixelScale: 2,
      levels: 2,
      threshold: 4,
      palette: 'mac',
      contrast: 120,
    },
  },
  {
    id: 'floydPrint',
    label: 'Floyd–Steinberg',
    subtitle: 'Fine editorial grain',
    params: {
      algorithm: 'floydSteinberg',
      pixelScale: 2,
      levels: 2,
      threshold: 0,
      palette: 'mono',
      inkColor: '#18181b',
      paperColor: '#f4f4f0',
      contrast: 115,
    },
  },
  {
    id: 'bayerColor',
    label: 'Bayer 8×8 Color',
    subtitle: 'Retro ordered matrix',
    params: {
      algorithm: 'bayer8',
      pixelScale: 3,
      levels: 4,
      threshold: 0,
      palette: 'color',
      contrast: 110,
    },
  },
  {
    id: 'pocketOlive',
    label: 'Pocket Olive',
    subtitle: '4-shade LCD matrix',
    params: {
      algorithm: 'bayer4',
      pixelScale: 3,
      levels: 4,
      threshold: 0,
      palette: 'gameboy',
      contrast: 120,
    },
  },
];

const BAYER_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_alg;       // 0=bayer4, 1=bayer8, 2=mac1bit
uniform float u_pixelScale;
uniform float u_levels;
uniform float u_threshold;
uniform float u_contrast;
uniform float u_palette;   // 0=mono, 1=color, 2=mac, 3=gameboy, 4=amber
uniform vec3 u_inkColor;
uniform vec3 u_paperColor;

float bayer2(vec2 a) {
  vec2 b = floor(a);
  return fract(dot(b, vec2(0.5, b.y * 0.75)));
}

float bayer4(vec2 p) {
  vec2 P = mod(floor(p), 4.0);
  return (bayer2(P) * 4.0 + bayer2(floor(P * 0.5))) / 4.0;
}

float bayer8(vec2 p) {
  vec2 P = mod(floor(p), 8.0);
  return (bayer4(P) * 16.0 + bayer2(floor(P * 0.25))) / 16.0;
}

vec3 mapTonePalette(float t, float pal) {
  if (pal > 1.5 && pal < 2.5) {
    // Classic Mac
    return mix(vec3(0.06, 0.06, 0.07), vec3(0.97, 0.97, 0.96), t);
  }
  if (pal > 2.5 && pal < 3.5) {
    // 4-shade GameBoy olive
    if (t < 0.25) return vec3(0.06, 0.22, 0.06);
    if (t < 0.55) return vec3(0.19, 0.38, 0.19);
    if (t < 0.82) return vec3(0.55, 0.67, 0.06);
    return vec3(0.61, 0.74, 0.06);
  }
  if (pal > 3.5) {
    // Amber CRT
    return mix(vec3(0.07, 0.04, 0.01), vec3(1.0, 0.71, 0.16), t);
  }
  return mix(u_inkColor, u_paperColor, t);
}

void main() {
  vec2 px = v_uv * u_resolution;
  vec2 cellCoord = floor(px / u_pixelScale);
  vec2 sampleUv = (cellCoord + 0.5) * u_pixelScale / u_resolution;

  vec4 orig = texture(u_image, v_uv);
  vec3 src = texture(u_image, clamp(sampleUv, 0.0, 1.0)).rgb;
  vec3 adjusted = clamp((src - 0.5) * u_contrast + 0.5 + u_threshold, 0.0, 1.0);

  float m = 0.5;
  if (u_alg < 0.5) {
    m = bayer4(cellCoord);
  } else if (u_alg < 1.5) {
    m = bayer8(cellCoord);
  } else {
    m = 0.5;
  }

  float steps = max(1.0, u_levels - 1.0);
  vec3 outRgb;

  if (u_palette > 0.5 && u_palette < 1.5) {
    outRgb = floor(adjusted * steps + m) / steps;
  } else {
    float lum = dot(adjusted, vec3(0.299, 0.587, 0.114));
    float q = clamp(floor(lum * steps + m) / steps, 0.0, 1.0);
    outRgb = mapTonePalette(q, u_palette);
  }

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(orig.rgb, outRgb, maskVal), orig.a);
}
`;

function mapPaletteRgb(
  t: number,
  palette: DitherParams['palette'],
  ink: [number, number, number],
  paper: [number, number, number],
): [number, number, number] {
  if (palette === 'mac') {
    const v = t > 0.5 ? 247 : 15;
    return [v, v, palette === 'mac' ? (t > 0.5 ? 245 : 17) : v];
  }
  if (palette === 'gameboy') {
    if (t < 0.25) return [15, 56, 15];
    if (t < 0.55) return [48, 98, 48];
    if (t < 0.82) return [139, 172, 15];
    return [155, 188, 15];
  }
  if (palette === 'amber') {
    return [
      Math.round(18 + (255 - 18) * t),
      Math.round(10 + (181 - 10) * t),
      Math.round(2 + (40 - 2) * t),
    ];
  }
  return [
    Math.round((ink[0] + (paper[0] - ink[0]) * t) * 255),
    Math.round((ink[1] + (paper[1] - ink[1]) * t) * 255),
    Math.round((ink[2] + (paper[2] - ink[2]) * t) * 255),
  ];
}

function renderErrorDiffusion(ctx: EffectContext<DitherParams>): void {
  const { params, out, source } = ctx;
  const W = out.width;
  const H = out.height;
  const scale = Math.max(1, Math.round(params.pixelScale));
  const gw = Math.max(1, Math.floor(W / scale));
  const gh = Math.max(1, Math.floor(H / scale));

  const gridCanvas = new OffscreenCanvas(gw, gh);
  const gCtx = gridCanvas.getContext('2d', { willReadFrequently: true });
  if (!gCtx) return;
  gCtx.drawImage(source, 0, 0, gw, gh);
  const imgData = gCtx.getImageData(0, 0, gw, gh);
  const px = imgData.data;

  const contrast = params.contrast / 100;
  const bias = params.threshold / 100;
  const steps = Math.max(1, params.levels - 1);
  const ink = hexToRgb01(params.inkColor);
  const paper = hexToRgb01(params.paperColor);
  const isAtkinson = params.algorithm === 'atkinson';

  const bufR = new Float32Array(gw * gh);
  const bufG = new Float32Array(gw * gh);
  const bufB = new Float32Array(gw * gh);

  for (let i = 0; i < gw * gh; i++) {
    const idx = i * 4;
    bufR[i] = Math.max(0, Math.min(1, ((px[idx] / 255 - 0.5) * contrast + 0.5) + bias));
    bufG[i] = Math.max(0, Math.min(1, ((px[idx + 1] / 255 - 0.5) * contrast + 0.5) + bias));
    bufB[i] = Math.max(0, Math.min(1, ((px[idx + 2] / 255 - 0.5) * contrast + 0.5) + bias));
  }

  const distribute = (buf: Float32Array, x: number, y: number, err: number): void => {
    const push = (nx: number, ny: number, weight: number) => {
      if (nx < 0 || nx >= gw || ny < 0 || ny >= gh) return;
      buf[ny * gw + nx] += err * weight;
    };

    if (isAtkinson) {
      const w = 1 / 8;
      push(x + 1, y, w);
      push(x + 2, y, w);
      push(x - 1, y + 1, w);
      push(x, y + 1, w);
      push(x + 1, y + 1, w);
      push(x, y + 2, w);
    } else {
      push(x + 1, y, 7 / 16);
      push(x - 1, y + 1, 3 / 16);
      push(x, y + 1, 5 / 16);
      push(x + 1, y + 1, 1 / 16);
    }
  };

  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const i = y * gw + x;
      const idx = i * 4;

      if (params.palette === 'color') {
        const or = Math.max(0, Math.min(1, bufR[i]));
        const og = Math.max(0, Math.min(1, bufG[i]));
        const ob = Math.max(0, Math.min(1, bufB[i]));
        const qr = Math.round(or * steps) / steps;
        const qg = Math.round(og * steps) / steps;
        const qb = Math.round(ob * steps) / steps;

        distribute(bufR, x, y, or - qr);
        distribute(bufG, x, y, og - qg);
        distribute(bufB, x, y, ob - qb);

        px[idx] = Math.round(qr * 255);
        px[idx + 1] = Math.round(qg * 255);
        px[idx + 2] = Math.round(qb * 255);
      } else {
        const lum = Math.max(
          0,
          Math.min(1, 0.299 * bufR[i] + 0.587 * bufG[i] + 0.114 * bufB[i]),
        );
        const q = Math.round(lum * steps) / steps;
        const err = lum - q;
        distribute(bufR, x, y, err);
        distribute(bufG, x, y, err);
        distribute(bufB, x, y, err);

        const [rr, gg, bb] = mapPaletteRgb(q, params.palette, ink, paper);
        px[idx] = rr;
        px[idx + 1] = gg;
        px[idx + 2] = bb;
      }
      px[idx + 3] = 255;
    }
  }

  gCtx.putImageData(imgData, 0, 0);

  const outCtx = out.getContext('2d');
  if (!outCtx) return;

  outCtx.clearRect(0, 0, W, H);
  const maskCanvas = buildScopeMaskCanvas(ctx.mask, ctx.scope, W, H);

  if (!maskCanvas) {
    outCtx.save();
    outCtx.imageSmoothingEnabled = false;
    outCtx.drawImage(gridCanvas, 0, 0, W, H);
    outCtx.restore();
    return;
  }

  // Composite scoped dither over original image
  outCtx.drawImage(source, 0, 0, W, H);
  const ditheredFull = new OffscreenCanvas(W, H);
  const dCtx = ditheredFull.getContext('2d');
  if (!dCtx) return;
  dCtx.imageSmoothingEnabled = false;
  dCtx.drawImage(gridCanvas, 0, 0, W, H);
  dCtx.globalCompositeOperation = 'destination-in';
  dCtx.drawImage(maskCanvas, 0, 0);
  outCtx.drawImage(ditheredFull, 0, 0);
}

export const ditherEffect: Effect<DitherParams> = {
  id: 'dither',
  name: 'Dither',
  category: 'pixel',
  params: DITHER_SCHEMA,
  defaults: DITHER_DEFAULTS,
  presets: DITHER_PRESETS,

  render(ctx: EffectContext<DitherParams>): void {
    const { params } = ctx;
    if (params.algorithm === 'floydSteinberg' || params.algorithm === 'atkinson') {
      renderErrorDiffusion(ctx);
      return;
    }

    const algIdx =
      params.algorithm === 'bayer4' ? 0 : params.algorithm === 'bayer8' ? 1 : 2;
    const palIdx =
      params.palette === 'mono'
        ? 0
        : params.palette === 'color'
          ? 1
          : params.palette === 'mac'
            ? 2
            : params.palette === 'gameboy'
              ? 3
              : 4;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: BAYER_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_alg: algIdx,
        u_pixelScale: params.pixelScale,
        u_levels: params.levels,
        u_threshold: params.threshold / 100,
        u_contrast: params.contrast / 100,
        u_palette: palIdx,
        u_inkColor: hexToRgb01(params.inkColor),
        u_paperColor: hexToRgb01(params.paperColor),
      },
    });
  },
};
