import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export interface ChromeTypeParams extends Record<string, unknown> {
  text: string;
  fontSize: number;
  fontFamily: 'Inter' | 'JetBrains Mono';
  lineHeight: number;
  letterSpacing: number;
  bevel: number;
  envMap: 'studio' | 'zebra' | 'photo' | 'sunset';
  chromeTint: 'silver' | 'iridescent' | 'cyan' | 'gold' | 'rose' | 'obsidian';
  lightAngle: number;
  roughness: number;
  metallicContrast: number;
  iridescence: number;
  bloom: number;
  gloss: number;
  shadowOpacity: number;
  bgOpacity: number;
  bgColor: string;
}

export const CHROME_TYPE_DEFAULTS: ChromeTypeParams = {
  text: 'CHROME\n2000',
  fontSize: 144,
  fontFamily: 'Inter',
  lineHeight: 0.95,
  letterSpacing: 0,
  bevel: 4,
  envMap: 'studio',
  chromeTint: 'silver',
  lightAngle: 315,
  roughness: 20,
  metallicContrast: 120,
  iridescence: 0,
  bloom: 25,
  gloss: 85,
  shadowOpacity: 65,
  bgOpacity: 100,
  bgColor: '#09090b',
};

export const CHROME_TYPE_SCHEMA: ParamSchema<ChromeTypeParams> = {
  text: {
    type: 'text',
    group: 'Metal',
    label: 'Headline Text',
    multiline: true,
    rows: 3,
  },
  fontSize: {
    type: 'slider',
    group: 'Metal',
    label: 'Font Size',
    min: 52,
    max: 210,
    step: 2,
    unit: 'px',
  },
  fontFamily: {
    type: 'segmented',
    group: 'Metal',
    label: 'Typeface',
    options: [
      { value: 'Inter', label: 'Inter' },
      { value: 'JetBrains Mono', label: 'JetBrains Mono' },
    ],
  },
  lineHeight: {
    type: 'slider',
    group: 'Metal',
    label: 'Line Height',
    min: 0.75,
    max: 1.4,
    step: 0.05,
  },
  letterSpacing: {
    type: 'slider',
    group: 'Metal',
    label: 'Letter Spacing',
    min: -8,
    max: 30,
    step: 1,
    unit: 'px',
  },
  bevel: {
    type: 'slider',
    group: 'Metal',
    label: 'Liquid Bevel Radius',
    min: 1,
    max: 8,
    step: 0.5,
    unit: 'px',
  },
  envMap: {
    type: 'select',
    group: 'Reflection',
    label: 'Environment Map',
    options: [
      { value: 'studio', label: 'Studio Horizon' },
      { value: 'zebra', label: 'Y2K Zebra' },
      { value: 'photo', label: 'Photo Mirror' },
      { value: 'sunset', label: 'Cyber Sunset' },
    ],
  },
  chromeTint: {
    type: 'select',
    group: 'Reflection',
    label: 'Chrome Finish',
    options: [
      { value: 'silver', label: 'Silver' },
      { value: 'iridescent', label: 'Iridescent' },
      { value: 'cyan', label: 'Ice Cyan' },
      { value: 'gold', label: '24K Gold' },
      { value: 'rose', label: 'Rose Chrome' },
      { value: 'obsidian', label: 'Obsidian' },
    ],
  },
  lightAngle: {
    type: 'slider',
    group: 'Reflection',
    label: 'Light Angle',
    min: 0,
    max: 360,
    step: 5,
    unit: '°',
  },
  roughness: {
    type: 'slider',
    group: 'Reflection',
    label: 'Surface Roughness',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  metallicContrast: {
    type: 'slider',
    group: 'Reflection',
    label: 'Metallic Contrast',
    min: 50,
    max: 200,
    step: 5,
    unit: '%',
  },
  iridescence: {
    type: 'slider',
    group: 'Reflection',
    label: 'Thin-Film Iridescence',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  bloom: {
    type: 'slider',
    group: 'Reflection',
    label: 'Cyber Bloom',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  gloss: {
    type: 'slider',
    group: 'Reflection',
    label: 'Specular Gloss',
    min: 20,
    max: 100,
    step: 1,
    unit: '%',
  },
  shadowOpacity: {
    type: 'slider',
    group: 'Backdrop',
    label: 'Drop Shadow',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  bgOpacity: {
    type: 'slider',
    group: 'Backdrop',
    label: 'Photo Backdrop Opacity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  bgColor: {
    type: 'color',
    group: 'Backdrop',
    label: 'Backdrop Color',
    visibleWhen: (p) => Number(p.bgOpacity) < 100,
  },
};

export const CHROME_TYPE_PRESETS: ReadonlyArray<EffectPreset<ChromeTypeParams>> = [
  {
    id: 'liquidSilver',
    label: 'Liquid Silver',
    subtitle: 'Studio horizon chrome',
    params: {
      fontSize: 144,
      bevel: 4,
      envMap: 'studio',
      chromeTint: 'silver',
      lightAngle: 315,
      roughness: 20,
      metallicContrast: 120,
      iridescence: 0,
      bloom: 25,
      gloss: 85,
      bgOpacity: 100,
    },
  },
  {
    id: 'cyberIridescent',
    label: 'Cyber Iridescent',
    subtitle: 'Y2K oil-slick foil',
    params: {
      fontSize: 148,
      bevel: 5,
      envMap: 'studio',
      chromeTint: 'iridescent',
      lightAngle: 300,
      roughness: 15,
      metallicContrast: 135,
      iridescence: 75,
      bloom: 45,
      gloss: 95,
      bgOpacity: 90,
    },
  },
  {
    id: 'photoMirrorChrome',
    label: 'Photo Mirror',
    subtitle: 'Refracted source reflection',
    params: {
      fontSize: 148,
      bevel: 4.5,
      envMap: 'photo',
      chromeTint: 'silver',
      lightAngle: 315,
      roughness: 10,
      metallicContrast: 130,
      iridescence: 15,
      bloom: 20,
      gloss: 92,
      bgOpacity: 100,
    },
  },
  {
    id: 'y2kZebraMercury',
    label: 'Y2K Zebra Mercury',
    subtitle: 'High-contrast liquid stripes',
    params: {
      fontFamily: 'Inter',
      fontSize: 150,
      bevel: 5,
      envMap: 'zebra',
      chromeTint: 'cyan',
      lightAngle: 330,
      roughness: 10,
      metallicContrast: 150,
      iridescence: 20,
      bloom: 35,
      gloss: 95,
      bgOpacity: 0,
      bgColor: '#09090b',
    },
  },
  {
    id: 'liquidGold',
    label: '24K Liquid Gold',
    subtitle: 'Warm bullion shine',
    params: {
      fontSize: 144,
      bevel: 4.5,
      envMap: 'sunset',
      chromeTint: 'gold',
      lightAngle: 310,
      roughness: 20,
      metallicContrast: 125,
      iridescence: 0,
      bloom: 30,
      gloss: 90,
      bgOpacity: 100,
    },
  },
  {
    id: 'obsidianGlow',
    label: 'Obsidian Glow',
    subtitle: 'Smoked darkroom chrome',
    params: {
      fontFamily: 'JetBrains Mono',
      fontSize: 136,
      bevel: 4,
      envMap: 'studio',
      chromeTint: 'obsidian',
      lightAngle: 315,
      roughness: 25,
      metallicContrast: 145,
      iridescence: 30,
      bloom: 65,
      gloss: 90,
      shadowOpacity: 80,
      bgOpacity: 0,
      bgColor: '#09090b',
    },
  },
];

const ENV_MAP_INDEX: Record<ChromeTypeParams['envMap'], number> = {
  studio: 0,
  zebra: 1,
  photo: 2,
  sunset: 3,
};

const CHROME_TINT_INDEX: Record<ChromeTypeParams['chromeTint'], number> = {
  silver: 0,
  cyan: 1,
  gold: 2,
  iridescent: 3,
  rose: 4,
  obsidian: 5,
};

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export interface ChromeUniforms extends Record<
  string,
  number | [number, number, number]
> {
  u_bevel: number;
  u_envMap: number;
  u_tint: number;
  u_gloss: number;
  u_bgOpacity: number;
  u_lightAngleRad: number;
  u_roughness: number;
  u_contrast: number;
  u_iridescence: number;
  u_bloom: number;
  u_shadowOpacity: number;
  u_bgColor: [number, number, number];
}

export function buildChromeUniforms(params: ChromeTypeParams): ChromeUniforms {
  return {
    u_bevel: clampNumber(params.bevel, 1, 8),
    u_envMap: ENV_MAP_INDEX[params.envMap] ?? 0,
    u_tint: CHROME_TINT_INDEX[params.chromeTint] ?? 0,
    u_gloss: clampNumber(params.gloss / 100, 0, 1),
    u_bgOpacity: clampNumber(params.bgOpacity / 100, 0, 1),
    u_lightAngleRad: (params.lightAngle * Math.PI) / 180,
    u_roughness: clampNumber(params.roughness / 100, 0, 1),
    u_contrast: clampNumber(params.metallicContrast / 100, 0.5, 2),
    u_iridescence: clampNumber(params.iridescence / 100, 0, 1),
    u_bloom: clampNumber(params.bloom / 100, 0, 1),
    u_shadowOpacity: clampNumber(params.shadowOpacity / 100, 0, 1),
    u_bgColor: hexToRgb01(params.bgColor),
  };
}

function drawTrackedLine(
  ctx: OffscreenCanvasRenderingContext2D,
  line: string,
  centerX: number,
  y: number,
  trackingPx: number,
): void {
  if (trackingPx === 0 || line.length <= 1) {
    ctx.textAlign = 'center';
    ctx.fillText(line, centerX, y);
    return;
  }

  const chars = Array.from(line);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + trackingPx * (chars.length - 1);

  ctx.textAlign = 'left';
  let x = centerX - totalWidth * 0.5;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y);
    x += widths[i] + trackingPx;
  }
}

function renderBevelHeightCanvas(
  width: number,
  height: number,
  text: string,
  fontSize: number,
  bevel: number,
  fontFamily: ChromeTypeParams['fontFamily'],
  lineHeight: number,
  letterSpacing: number,
): OffscreenCanvas {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const scaleFactor = width / 900;
  const pxSize = Math.max(16, fontSize * scaleFactor);
  const lineH = pxSize * lineHeight;
  const trackingPx = letterSpacing * scaleFactor;
  const startY = height * 0.5 - ((lines.length - 1) * lineH) * 0.5;

  const fontStack =
    fontFamily === 'JetBrains Mono'
      ? '"JetBrains Mono", ui-monospace, monospace'
      : '"Inter", system-ui, sans-serif';

  ctx.clearRect(0, 0, width, height);
  ctx.font = `700 ${pxSize}px ${fontStack}`;
  ctx.textBaseline = 'middle';

  // Build soft height gradient inside the letterforms via blurred fill
  ctx.save();
  ctx.filter = `blur(${Math.max(1, bevel * scaleFactor * 1.4)}px)`;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < lines.length; i++) {
    drawTrackedLine(ctx, lines[i], width * 0.5, startY + i * lineH, trackingPx);
  }
  ctx.restore();

  return canvas;
}

const CHROME_FRAG = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_extra;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform vec2 u_resolution;

uniform float u_bevel;
uniform float u_envMap;        // 0=studio, 1=zebra, 2=photo, 3=sunset
uniform float u_tint;          // 0=silver, 1=cyan, 2=gold, 3=iridescent, 4=rose, 5=obsidian
uniform float u_gloss;
uniform float u_bgOpacity;
uniform float u_lightAngleRad;
uniform float u_roughness;
uniform float u_contrast;
uniform float u_iridescence;
uniform float u_bloom;
uniform float u_shadowOpacity;
uniform vec3 u_bgColor;

vec2 rotate2D(vec2 v, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
}

vec3 sampleEnvMap(vec2 n, float envMode) {
  vec2 envN = rotate2D(n, u_lightAngleRad);

  if (envMode > 0.5 && envMode < 1.5) {
    // 1 = zebra
    float stripe = sin(envN.y * 18.0 + envN.x * 7.0) * 0.5 + 0.5;
    float sharp = smoothstep(0.32, 0.68, stripe);
    return mix(vec3(0.04, 0.045, 0.06), vec3(0.96, 0.98, 1.0), sharp);
  }

  if (envMode >= 1.5 && envMode < 2.5) {
    // 2 = photo
    vec2 photoUv = clamp(v_uv + n * 0.22, 0.0, 1.0);
    return clamp(texture(u_image, photoUv).rgb * 1.15, 0.0, 1.0);
  }

  if (envMode >= 2.5) {
    // 3 = sunset
    float horizon = smoothstep(-0.35, 0.45, envN.y);
    vec3 duskGround = vec3(0.08, 0.05, 0.12);
    vec3 horizonGlow = vec3(1.0, 0.48, 0.22);
    vec3 duskSky = vec3(0.28, 0.18, 0.55);
    vec3 upper = mix(horizonGlow, duskSky, smoothstep(0.0, 0.7, envN.y));
    vec3 sunsetEnv = mix(duskGround, upper, horizon);
    float sunBand = sin(envN.y * 10.0 - envN.x * 2.5) * 0.5 + 0.5;
    sunsetEnv = mix(sunsetEnv, vec3(1.0, 0.85, 0.65), pow(max(sunBand, 0.0001), 4.0) * 0.35);
    return clamp(sunsetEnv, 0.0, 1.0);
  }

  // 0 = studio
  float horizon = smoothstep(-0.25, 0.25, envN.y);
  float band = sin(envN.y * 9.0 + envN.x * 3.5) * 0.5 + 0.5;
  vec3 sky = vec3(0.88, 0.92, 0.98);
  vec3 ground = vec3(0.10, 0.11, 0.14);
  vec3 studioEnv = mix(ground, sky, horizon);
  studioEnv = mix(studioEnv, vec3(0.98), pow(max(band, 0.0001), 3.0) * 0.45);
  return clamp(studioEnv, 0.0, 1.0);
}

vec3 tintGlowColor(float tintMode, vec3 iridColor, vec3 envColor) {
  if (tintMode > 0.5 && tintMode < 1.5) return vec3(0.45, 0.90, 1.0);
  if (tintMode >= 1.5 && tintMode < 2.5) return vec3(1.0, 0.82, 0.38);
  if (tintMode >= 2.5 && tintMode < 3.5) return iridColor;
  if (tintMode >= 3.5 && tintMode < 4.5) return vec3(1.0, 0.62, 0.78);
  if (tintMode >= 4.5) return vec3(0.55, 0.58, 0.72);
  return mix(vec3(0.75, 0.85, 1.0), envColor, 0.45);
}

void main() {
  vec4 bg = texture(u_image, v_uv);
  vec3 base = mix(u_bgColor, bg.rgb, u_bgOpacity);

  vec2 px = (u_bevel * 1.2) / u_resolution;
  float c = texture(u_extra, v_uv).a;
  float hL = texture(u_extra, clamp(v_uv - vec2(px.x, 0.0), 0.0, 1.0)).a;
  float hR = texture(u_extra, clamp(v_uv + vec2(px.x, 0.0), 0.0, 1.0)).a;
  float hU = texture(u_extra, clamp(v_uv - vec2(0.0, px.y), 0.0, 1.0)).a;
  float hD = texture(u_extra, clamp(v_uv + vec2(0.0, px.y), 0.0, 1.0)).a;

  vec3 normal = normalize(vec3((hL - hR) * 3.5, (hU - hD) * 3.5, 0.45));
  vec2 rotLight = rotate2D(vec2(0.0, -0.78), u_lightAngleRad);
  vec3 lightDir = normalize(vec3(rotLight, 0.6));

  float specExp = mix(44.0, 5.0, clamp(u_roughness, 0.0, 1.0));
  float specDot = max(dot(reflect(-lightDir, normal), vec3(0.0, 0.0, 1.0)), 0.0001);
  float spec = pow(specDot, specExp) * u_gloss;

  float fresnel = pow(max(1.0 - max(0.0, normal.z), 0.0001), 2.2);
  float rim = fresnel * 0.45;

  vec3 env = sampleEnvMap(normal.xy, u_envMap);
  env = clamp((env - 0.5) * u_contrast + 0.5, 0.0, 1.0);

  if (u_tint > 0.5 && u_tint < 1.5) {
    env *= vec3(0.75, 0.94, 1.12);
  } else if (u_tint >= 1.5 && u_tint < 2.5) {
    env *= vec3(1.12, 0.92, 0.56);
  } else if (u_tint >= 3.5 && u_tint < 4.5) {
    env *= vec3(1.12, 0.80, 0.88);
  } else if (u_tint >= 4.5) {
    env *= vec3(0.32, 0.34, 0.42);
  }

  vec3 iridColor = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + normal.x * 3.5 + normal.y * 4.0 + fresnel * 3.0);
  if (u_tint >= 2.5 && u_tint < 3.5) {
    float iridAmount = max(0.48, u_iridescence);
    env = mix(env, iridColor * 1.15, iridAmount);
  } else if (u_iridescence > 0.001) {
    env = mix(env, iridColor * 1.15, u_iridescence * (0.35 + 0.65 * fresnel));
  }

  vec3 metal = clamp(env, 0.0, 1.0) + vec3(spec) + vec3(rim * 0.35);
  float alpha = smoothstep(0.32, 0.48, c);

  // Drop shadow behind chrome letters
  float shadow = smoothstep(0.32, 0.55, texture(u_extra, clamp(v_uv - vec2(0.008, 0.012), 0.0, 1.0)).a);
  vec3 withShadow = mix(base, base * 0.25, shadow * u_shadowOpacity * (1.0 - alpha));

  // Single-pass cyber-glow halo from blurred height map c
  float halo = smoothstep(0.02, 0.36, c) * (1.0 - alpha);
  vec3 glowColor = tintGlowColor(u_tint, iridColor, env);
  withShadow = clamp(withShadow + glowColor * halo * u_bloom * 0.85, 0.0, 1.0);

  vec3 outRgb = mix(withShadow, clamp(metal, 0.0, 1.0), alpha);

  float maskVal = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(bg.rgb, outRgb, maskVal), bg.a);
}
`;

export const chromeTypeEffect: Effect<ChromeTypeParams> = {
  id: 'chromeType',
  name: 'Y2K Chrome',
  category: 'type',
  params: CHROME_TYPE_SCHEMA,
  defaults: CHROME_TYPE_DEFAULTS,
  presets: CHROME_TYPE_PRESETS,

  render(ctx: EffectContext<ChromeTypeParams>): void {
    const { params, out } = ctx;
    const heightMap = renderBevelHeightCanvas(
      out.width,
      out.height,
      params.text,
      params.fontSize,
      params.bevel,
      params.fontFamily,
      params.lineHeight,
      params.letterSpacing,
    );

    runFragmentShader({
      source: ctx.source,
      fragmentSource: CHROME_FRAG,
      out,
      mask: ctx.mask,
      scope: ctx.scope,
      extraTexture: heightMap,
      uniforms: buildChromeUniforms(params),
    });
  },
};
