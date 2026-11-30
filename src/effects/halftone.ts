import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export type HalftoneMode =
  | 'dot'
  | 'diamond'
  | 'square'
  | 'cross'
  | 'ellipse'
  | 'line'
  | 'wave'
  | 'crosshatch'
  | 'radial'
  | 'cmyk'
  | 'duotone'
  | 'tritone'
  | 'mezzotint';

export interface HalftoneParams extends Record<string, unknown> {
  mode: HalftoneMode;
  dotSize: number;
  angle: number;
  angleSpread: number;
  waveAmp: number;
  centerX: number;
  centerY: number;
  contrast: number;
  edgeBoost: number;
  dotGain: number;
  misregistration: number;
  paperGrain: number;
  invert: boolean;
  colorMode: 'mono' | 'color';
  inkColor: string;
  inkColor2: string;
  inkColor3: string;
  paperColor: string;
  mix: number;
}

export const HALFTONE_DEFAULTS: HalftoneParams = {
  mode: 'dot',
  dotSize: 10,
  angle: 45,
  angleSpread: 30,
  waveAmp: 45,
  centerX: 50,
  centerY: 50,
  contrast: 115,
  edgeBoost: 0,
  dotGain: 0,
  misregistration: 0,
  paperGrain: 0,
  invert: false,
  colorMode: 'mono',
  inkColor: '#18181b',
  inkColor2: '#e11d48',
  inkColor3: '#0284c7',
  paperColor: '#f4f4f0',
  mix: 100,
};

export const HALFTONE_SCHEMA: ParamSchema<HalftoneParams> = {
  mode: {
    type: 'select',
    group: 'Screen',
    label: 'Screen Geometry',
    options: [
      { value: 'dot', label: 'Round Dot' },
      { value: 'diamond', label: 'Diamond' },
      { value: 'square', label: 'Square / Pixel' },
      { value: 'cross', label: 'Cross (+)' },
      { value: 'ellipse', label: 'Ellipse' },
      { value: 'line', label: 'Line Engraving' },
      { value: 'wave', label: 'Guilloché Wave' },
      { value: 'crosshatch', label: 'Crosshatch' },
      { value: 'radial', label: 'Radial Bullseye' },
      { value: 'cmyk', label: 'CMYK 4-Plate Rosette' },
      { value: 'duotone', label: 'Duotone 2-Plate' },
      { value: 'tritone', label: 'Tritone 3-Plate' },
      { value: 'mezzotint', label: 'Mezzotint Stipple' },
    ],
  },
  dotSize: {
    type: 'slider',
    group: 'Screen',
    label: 'Dot / Line Pitch',
    min: 3,
    max: 32,
    step: 1,
    unit: 'px',
  },
  angle: {
    type: 'slider',
    group: 'Screen',
    label: 'Screen Angle',
    min: 0,
    max: 90,
    step: 1,
    unit: '°',
    visibleWhen: (p) =>
      p.mode !== 'cmyk' && p.mode !== 'mezzotint' && p.mode !== 'radial',
  },
  angleSpread: {
    type: 'slider',
    group: 'Screen',
    label: 'Plate Angle Spread',
    min: 5,
    max: 90,
    step: 1,
    unit: '°',
    visibleWhen: (p) =>
      p.mode === 'crosshatch' || p.mode === 'duotone' || p.mode === 'tritone',
  },
  waveAmp: {
    type: 'slider',
    group: 'Screen',
    label: 'Wave Amplitude',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
    visibleWhen: (p) => p.mode === 'wave',
  },
  centerX: {
    type: 'slider',
    group: 'Screen',
    label: 'Radial Center X',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.mode === 'radial',
  },
  centerY: {
    type: 'slider',
    group: 'Screen',
    label: 'Radial Center Y',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    visibleWhen: (p) => p.mode === 'radial',
  },
  contrast: {
    type: 'slider',
    group: 'Tone & Print',
    label: 'Tonal Contrast',
    min: 50,
    max: 220,
    step: 5,
    unit: '%',
  },
  edgeBoost: {
    type: 'slider',
    group: 'Tone & Print',
    label: 'Edge Boost',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  dotGain: {
    type: 'slider',
    group: 'Tone & Print',
    label: 'Dot Gain / Ink Bleed',
    min: -30,
    max: 50,
    step: 2,
    unit: '%',
  },
  misregistration: {
    type: 'slider',
    group: 'Tone & Print',
    label: 'Plate Misregistration',
    min: 0,
    max: 12,
    step: 0.5,
    unit: 'px',
    visibleWhen: (p) =>
      p.mode === 'cmyk' || p.mode === 'duotone' || p.mode === 'tritone',
  },
  paperGrain: {
    type: 'slider',
    group: 'Tone & Print',
    label: 'Paper Tooth & Grain',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  invert: {
    type: 'toggle',
    group: 'Tone & Print',
    label: 'Invert / Knockout Dots',
  },
  colorMode: {
    type: 'segmented',
    group: 'Ink & Paper',
    label: 'Color Mode',
    visibleWhen: (p) =>
      p.mode !== 'cmyk' && p.mode !== 'duotone' && p.mode !== 'tritone',
    options: [
      { value: 'mono', label: 'Mono Ink' },
      { value: 'color', label: 'Source Color' },
    ],
  },
  inkColor: {
    type: 'color',
    group: 'Ink & Paper',
    label: 'Primary Ink',
    visibleWhen: (p) =>
      p.mode !== 'cmyk' &&
      (p.colorMode === 'mono' || p.mode === 'duotone' || p.mode === 'tritone'),
    swatches: [
      { value: '#18181b', label: 'INK' },
      { value: '#0284c7', label: 'CYAN' },
      { value: '#dc2626', label: 'RED' },
      { value: '#fafafa', label: 'WHITE' },
    ],
  },
  inkColor2: {
    type: 'color',
    group: 'Ink & Paper',
    label: 'Plate 2 Ink',
    visibleWhen: (p) => p.mode === 'duotone' || p.mode === 'tritone',
    swatches: [
      { value: '#e11d48', label: 'ROSE' },
      { value: '#f97316', label: 'ORANGE' },
      { value: '#22c55e', label: 'GREEN' },
      { value: '#7c3aed', label: 'VIOLET' },
    ],
  },
  inkColor3: {
    type: 'color',
    group: 'Ink & Paper',
    label: 'Plate 3 Ink',
    visibleWhen: (p) => p.mode === 'tritone',
    swatches: [
      { value: '#0284c7', label: 'CYAN' },
      { value: '#eab308', label: 'YELLOW' },
      { value: '#14b8a6', label: 'TEAL' },
      { value: '#ec4899', label: 'MAGENTA' },
    ],
  },
  paperColor: {
    type: 'color',
    group: 'Ink & Paper',
    label: 'Paper Stock',
    swatches: [
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#dcdcdc', label: 'STONE' },
      { value: '#09090b', label: 'VOID' },
    ],
  },
  mix: {
    type: 'slider',
    group: 'Ink & Paper',
    label: 'Effect Mix',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const HALFTONE_PRESETS: ReadonlyArray<EffectPreset<HalftoneParams>> = [
  {
    id: 'newsprint',
    label: 'Classic Newsprint',
    subtitle: '45° round dot screen',
    params: {
      mode: 'dot',
      dotSize: 9,
      angle: 45,
      contrast: 120,
      dotGain: 4,
      paperGrain: 15,
      invert: false,
      colorMode: 'mono',
      inkColor: '#18181b',
      paperColor: '#f4f4f0',
      mix: 100,
    },
  },
  {
    id: 'cmykOffset',
    label: 'CMYK Offset',
    subtitle: '4-plate rosette with physical misregistration',
    params: {
      mode: 'cmyk',
      dotSize: 8,
      contrast: 112,
      dotGain: 8,
      misregistration: 2.5,
      paperGrain: 25,
      invert: false,
      paperColor: '#faf8f2',
      mix: 100,
    },
  },
  {
    id: 'duotonePoster',
    label: 'Duotone Gig Poster',
    subtitle: '2-plate overprint with rotated screens',
    params: {
      mode: 'duotone',
      dotSize: 10,
      angle: 20,
      angleSpread: 30,
      contrast: 125,
      dotGain: 6,
      misregistration: 2,
      paperGrain: 20,
      invert: false,
      inkColor: '#0f172a',
      inkColor2: '#e11d48',
      paperColor: '#f4f4f0',
      mix: 100,
    },
  },
  {
    id: 'tritoneRiso',
    label: 'Tritone Riso Screen',
    subtitle: '3-plate risograph ink overlap',
    params: {
      mode: 'tritone',
      dotSize: 9,
      angle: 15,
      angleSpread: 30,
      contrast: 120,
      dotGain: 10,
      misregistration: 3,
      paperGrain: 30,
      invert: false,
      inkColor: '#1d4ed8',
      inkColor2: '#e11d48',
      inkColor3: '#eab308',
      paperColor: '#faf7f0',
      mix: 100,
    },
  },
  {
    id: 'guillocheWave',
    label: 'Guilloché Wave',
    subtitle: 'Banknote-style sine-modulated engraving',
    params: {
      mode: 'wave',
      dotSize: 8,
      angle: 15,
      waveAmp: 60,
      contrast: 125,
      edgeBoost: 20,
      dotGain: 0,
      paperGrain: 10,
      invert: false,
      colorMode: 'mono',
      inkColor: '#18181b',
      paperColor: '#f4f4f0',
      mix: 100,
    },
  },
  {
    id: 'radialBullseye',
    label: 'Radial Bullseye',
    subtitle: 'Concentric rings radiating from center',
    params: {
      mode: 'radial',
      dotSize: 10,
      centerX: 50,
      centerY: 50,
      contrast: 130,
      dotGain: 0,
      paperGrain: 0,
      invert: false,
      colorMode: 'mono',
      inkColor: '#18181b',
      paperColor: '#f4f4f0',
      mix: 100,
    },
  },
  {
    id: 'swissCrosshatch',
    label: 'Swiss Crosshatch',
    subtitle: 'Dual perpendicular engraved line screens',
    params: {
      mode: 'crosshatch',
      dotSize: 7,
      angle: 30,
      angleSpread: 60,
      contrast: 130,
      edgeBoost: 30,
      dotGain: 0,
      paperGrain: 10,
      invert: false,
      colorMode: 'mono',
      inkColor: '#18181b',
      paperColor: '#dcdcdc',
      mix: 100,
    },
  },
  {
    id: 'knockoutVoid',
    label: 'Knockout Void',
    subtitle: 'Inverted white diamond highlights on void black',
    params: {
      mode: 'diamond',
      dotSize: 10,
      angle: 45,
      contrast: 130,
      dotGain: 4,
      paperGrain: 0,
      invert: true,
      colorMode: 'mono',
      inkColor: '#fafafa',
      paperColor: '#09090b',
      mix: 100,
    },
  },
  {
    id: 'mezzotint',
    label: 'Mezzotint Grain',
    subtitle: 'Stochastic stipple etching',
    params: {
      mode: 'mezzotint',
      dotSize: 4,
      contrast: 125,
      dotGain: 0,
      paperGrain: 15,
      invert: false,
      colorMode: 'mono',
      inkColor: '#18181b',
      paperColor: '#f4f4f0',
      mix: 100,
    },
  },
];

const HALFTONE_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_mode;
// 0=dot, 1=diamond, 2=square, 3=cross, 4=ellipse, 5=line, 6=wave, 7=crosshatch, 8=radial, 9=cmyk, 10=duotone, 11=tritone, 12=mezzotint
uniform float u_dotSize;
uniform float u_angleRad;
uniform float u_spreadRad;
uniform float u_waveAmp;
uniform vec2 u_center;
uniform float u_contrast;
uniform float u_edgeBoost;
uniform float u_dotGain;
uniform float u_misreg;
uniform float u_paperGrain;
uniform float u_invert;
uniform float u_colorMode;
uniform vec3 u_inkColor;
uniform vec3 u_inkColor2;
uniform vec3 u_inkColor3;
uniform vec3 u_paperColor;
uniform float u_mix;
uniform float u_seed;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + u_seed * 0.013);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 rotate2d(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c) * p;
}

float applyGain(float coverage) {
  return clamp(coverage + u_dotGain * 0.55 * coverage * (1.0 - coverage * 0.35), 0.0, 1.0);
}

float dotPattern(vec2 px, float angle, float pitch, float coverage) {
  vec2 rp = rotate2d(px, angle) / pitch;
  vec2 cell = fract(rp) - 0.5;
  float dist = length(cell);
  float radius = sqrt(applyGain(coverage)) * 0.72;
  float aa = (1.25 + max(0.0, u_dotGain) * 1.5) / pitch;
  return 1.0 - smoothstep(radius - aa, radius + aa, dist);
}

float diamondPattern(vec2 px, float angle, float pitch, float coverage) {
  vec2 rp = rotate2d(px, angle) / pitch;
  vec2 cell = abs(fract(rp) - 0.5);
  float dist = cell.x + cell.y;
  float radius = sqrt(applyGain(coverage)) * 0.96;
  float aa = 1.4 / pitch;
  return 1.0 - smoothstep(radius - aa, radius + aa, dist);
}

float squarePattern(vec2 px, float angle, float pitch, float coverage) {
  vec2 rp = rotate2d(px, angle) / pitch;
  vec2 cell = abs(fract(rp) - 0.5);
  float dist = max(cell.x, cell.y);
  float halfSide = sqrt(applyGain(coverage)) * 0.52;
  float aa = 1.2 / pitch;
  return 1.0 - smoothstep(halfSide - aa, halfSide + aa, dist);
}

float crossPattern(vec2 px, float angle, float pitch, float coverage) {
  vec2 rp = rotate2d(px, angle) / pitch;
  vec2 cell = abs(fract(rp) - 0.5);
  float c = applyGain(coverage);
  float armW = c * 0.32;
  float armL = 0.25 + c * 0.26;
  float dMin = min(max(cell.y - armW, cell.x - armL), max(cell.x - armW, cell.y - armL));
  float aa = 1.2 / pitch;
  return 1.0 - smoothstep(-aa, aa, dMin);
}

float ellipsePattern(vec2 px, float angle, float pitch, float coverage) {
  vec2 rp = rotate2d(px, angle) / pitch;
  vec2 cell = fract(rp) - 0.5;
  cell.x *= 0.65;
  cell.y *= 1.35;
  float dist = length(cell);
  float radius = sqrt(applyGain(coverage)) * 0.72;
  float aa = 1.25 / pitch;
  return 1.0 - smoothstep(radius - aa, radius + aa, dist);
}

float linePattern(vec2 px, float angle, float pitch, float coverage) {
  vec2 rp = rotate2d(px, angle) / pitch;
  float dist = abs(fract(rp.y) - 0.5);
  float halfW = applyGain(coverage) * 0.52;
  float aa = 1.1 / pitch;
  return 1.0 - smoothstep(halfW - aa, halfW + aa, dist);
}

float wavePattern(vec2 px, float angle, float pitch, float coverage) {
  vec2 rp = rotate2d(px, angle) / pitch;
  float wave = sin(rp.x * 3.14159 * 0.75) * (u_waveAmp * 0.38);
  float dist = abs(fract(rp.y + wave) - 0.5);
  float halfW = applyGain(coverage) * 0.52;
  float aa = 1.15 / pitch;
  return 1.0 - smoothstep(halfW - aa, halfW + aa, dist);
}

float radialPattern(vec2 px, float pitch, float coverage) {
  vec2 delta = px - u_center * u_resolution;
  float r = length(delta) / pitch;
  float dist = abs(fract(r) - 0.5);
  float halfW = applyGain(coverage) * 0.52;
  float aa = 1.15 / pitch;
  return 1.0 - smoothstep(halfW - aa, halfW + aa, dist);
}

vec3 sampleAdjusted(vec2 uv) {
  vec3 c = texture(u_image, clamp(uv, 0.0, 1.0)).rgb;
  if (u_edgeBoost > 0.001) {
    vec2 texel = 1.5 / u_resolution;
    vec3 blur = (
      texture(u_image, clamp(uv + vec2(texel.x, 0.0), 0.0, 1.0)).rgb +
      texture(u_image, clamp(uv - vec2(texel.x, 0.0), 0.0, 1.0)).rgb +
      texture(u_image, clamp(uv + vec2(0.0, texel.y), 0.0, 1.0)).rgb +
      texture(u_image, clamp(uv - vec2(0.0, texel.y), 0.0, 1.0)).rgb
    ) * 0.25;
    c = clamp(c + (c - blur) * (u_edgeBoost * 2.2), 0.0, 1.0);
  }
  return clamp((c - 0.5) * u_contrast + 0.5, 0.0, 1.0);
}

void main() {
  vec4 src = texture(u_image, v_uv);
  vec3 adjusted = sampleAdjusted(v_uv);
  vec2 px = v_uv * u_resolution;
  vec2 pxInv = 1.0 / u_resolution;

  vec3 outRgb = adjusted;
  int mode = int(u_mode + 0.5);
  int colorMode = int(u_colorMode + 0.5);

  if (mode == 9) {
    // CMYK 4-plate rosette with optional misregistration
    vec3 adjC = sampleAdjusted(v_uv + vec2(u_misreg, 0.0) * pxInv);
    vec3 adjM = sampleAdjusted(v_uv + vec2(-u_misreg * 0.7, u_misreg * 0.7) * pxInv);
    vec3 adjY = sampleAdjusted(v_uv + vec2(0.0, -u_misreg) * pxInv);
    vec3 adjK = adjusted;

    float k = 1.0 - max(adjK.r, max(adjK.g, adjK.b));
    float c = (1.0 - adjC.r - k) / max(1.0 - k, 0.001);
    float m = (1.0 - adjM.g - k) / max(1.0 - k, 0.001);
    float y = (1.0 - adjY.b - k) / max(1.0 - k, 0.001);

    if (u_invert > 0.5) {
      c = 1.0 - c;
      m = 1.0 - m;
      y = 1.0 - y;
      k = 1.0 - k;
    }

    float cDot = dotPattern(px + vec2(u_misreg, 0.0), radians(15.0), u_dotSize, c);
    float mDot = dotPattern(px + vec2(-u_misreg * 0.7, u_misreg * 0.7), radians(75.0), u_dotSize, m);
    float yDot = dotPattern(px + vec2(0.0, -u_misreg), radians(0.0), u_dotSize, y);
    float kDot = dotPattern(px, radians(45.0), u_dotSize, k);

    vec3 cmykColor = u_paperColor;
    cmykColor *= mix(vec3(1.0), vec3(0.0, 0.85, 0.95), cDot);
    cmykColor *= mix(vec3(1.0), vec3(0.95, 0.05, 0.65), mDot);
    cmykColor *= mix(vec3(1.0), vec3(0.98, 0.92, 0.05), yDot);
    cmykColor *= mix(vec3(1.0), vec3(0.12, 0.12, 0.14), kDot);
    outRgb = cmykColor;
  } else if (mode == 10 || mode == 11) {
    // Duotone 2-Plate / Tritone 3-Plate multiply overprint
    float lum1 = dot(adjusted, vec3(0.299, 0.587, 0.114));
    vec3 adj2 = sampleAdjusted(v_uv + vec2(u_misreg, -u_misreg * 0.5) * pxInv);
    float lum2 = dot(adj2, vec3(0.299, 0.587, 0.114));

    float ink1Cov = (u_invert > 0.5) ? lum1 : (1.0 - lum1);
    float ink2Cov = clamp(((u_invert > 0.5) ? lum2 : (1.0 - lum2)) * 1.15 - 0.1, 0.0, 1.0);

    float p1 = dotPattern(px, u_angleRad, u_dotSize, ink1Cov);
    float p2 = dotPattern(px + vec2(u_misreg, -u_misreg * 0.5), u_angleRad + u_spreadRad, u_dotSize, ink2Cov);

    vec3 col = u_paperColor;
    col *= mix(vec3(1.0), max(vec3(0.05), u_inkColor), p1);
    col *= mix(vec3(1.0), max(vec3(0.05), u_inkColor2), p2);

    if (mode == 11) {
      vec3 adj3 = sampleAdjusted(v_uv + vec2(-u_misreg * 0.6, u_misreg) * pxInv);
      float lum3 = dot(adj3, vec3(0.299, 0.587, 0.114));
      float ink3Cov = clamp(((u_invert > 0.5) ? lum3 : (1.0 - lum3)) * 1.3 - 0.25, 0.0, 1.0);
      float p3 = dotPattern(px + vec2(-u_misreg * 0.6, u_misreg), u_angleRad + u_spreadRad * 2.0, u_dotSize, ink3Cov);
      col *= mix(vec3(1.0), max(vec3(0.05), u_inkColor3), p3);
    }

    outRgb = col;
  } else {
    float lum = dot(adjusted, vec3(0.299, 0.587, 0.114));
    float inkAmt = (u_invert > 0.5) ? lum : (1.0 - lum);
    float screen = 0.0;

    if (mode == 0) {
      screen = dotPattern(px, u_angleRad, u_dotSize, inkAmt);
    } else if (mode == 1) {
      screen = diamondPattern(px, u_angleRad, u_dotSize, inkAmt);
    } else if (mode == 2) {
      screen = squarePattern(px, u_angleRad, u_dotSize, inkAmt);
    } else if (mode == 3) {
      screen = crossPattern(px, u_angleRad, u_dotSize, inkAmt);
    } else if (mode == 4) {
      screen = ellipsePattern(px, u_angleRad, u_dotSize, inkAmt);
    } else if (mode == 5) {
      screen = linePattern(px, u_angleRad, u_dotSize, inkAmt);
    } else if (mode == 6) {
      screen = wavePattern(px, u_angleRad, u_dotSize, inkAmt);
    } else if (mode == 7) {
      float l1 = linePattern(px, u_angleRad, u_dotSize, inkAmt);
      float l2 = linePattern(px, u_angleRad + u_spreadRad, u_dotSize, max(0.0, inkAmt * 1.15 - 0.25));
      screen = max(l1, l2);
    } else if (mode == 8) {
      screen = radialPattern(px, u_dotSize, inkAmt);
    } else {
      vec2 grid = floor(px / max(1.0, u_dotSize * 0.45));
      float n = hash12(grid);
      screen = step(n, applyGain(inkAmt));
    }

    vec3 fg = (colorMode == 1) ? adjusted : u_inkColor;
    outRgb = mix(u_paperColor, fg, screen);
  }

  // Paper tooth / fiber grain
  if (u_paperGrain > 0.001) {
    float n = (hash12(px * 0.85) - 0.5) * u_paperGrain * 0.14;
    outRgb = clamp(outRgb + n, 0.0, 1.0);
  }

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  vec3 finalRgb = mix(src.rgb, outRgb, u_mix * maskVal);
  fragColor = vec4(finalRgb, src.a);
}
`;

export const halftoneEffect: Effect<HalftoneParams> = {
  id: 'halftone',
  name: 'Halftone',
  category: 'pixel',
  params: HALFTONE_SCHEMA,
  defaults: HALFTONE_DEFAULTS,
  presets: HALFTONE_PRESETS,

  render(ctx: EffectContext<HalftoneParams>): void {
    const { params } = ctx;
    const modeMap: Record<HalftoneMode, number> = {
      dot: 0,
      diamond: 1,
      square: 2,
      cross: 3,
      ellipse: 4,
      line: 5,
      wave: 6,
      crosshatch: 7,
      radial: 8,
      cmyk: 9,
      duotone: 10,
      tritone: 11,
      mezzotint: 12,
    };

    runFragmentShader({
      source: ctx.source,
      fragmentSource: HALFTONE_FRAG,
      out: ctx.out,
      mask: ctx.mask,
      scope: ctx.scope,
      uniforms: {
        u_mode: modeMap[params.mode] ?? 0,
        u_dotSize: params.dotSize,
        u_angleRad: (params.angle * Math.PI) / 180,
        u_spreadRad: (params.angleSpread * Math.PI) / 180,
        u_waveAmp: params.waveAmp / 100,
        u_center: [params.centerX / 100, params.centerY / 100],
        u_contrast: params.contrast / 100,
        u_edgeBoost: params.edgeBoost / 100,
        u_dotGain: params.dotGain / 100,
        u_misreg: params.misregistration,
        u_paperGrain: params.paperGrain / 100,
        u_invert: params.invert ? 1 : 0,
        u_colorMode: params.colorMode === 'color' ? 1 : 0,
        u_inkColor: hexToRgb01(params.inkColor),
        u_inkColor2: hexToRgb01(params.inkColor2),
        u_inkColor3: hexToRgb01(params.inkColor3),
        u_paperColor: hexToRgb01(params.paperColor),
        u_mix: params.mix / 100,
        u_seed: ctx.rng() * 1000,
      },
    });
  },
};
