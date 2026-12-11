import { clamp } from '../core/colorUtils';
import {
  buildSupersampledTypeSdf,
  STUDIO_FONT_OPTIONS,
  type StudioTypeFont,
} from '../core/typeSdf';
import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { hexToRgb01, runFragmentShader } from '../core/webgl2';

export type BevelProfile = 'dome' | 'chisel' | 'liquid' | 'ridge';

export interface ChromeTypeParams extends Record<string, unknown> {
  text: string;
  fontSize: number;
  fontFamily: StudioTypeFont;
  lineHeight: number;
  letterSpacing: number;
  bevel: number;
  bevelProfile: BevelProfile;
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
  bevelProfile: 'dome',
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
    options: STUDIO_FONT_OPTIONS,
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
  bevelProfile: {
    type: 'segmented',
    group: 'Metal',
    label: 'Bevel Profile',
    options: [
      { value: 'dome', label: 'Dome' },
      { value: 'chisel', label: 'Chisel' },
      { value: 'liquid', label: 'Liquid' },
      { value: 'ridge', label: 'Ridge' },
    ],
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

const BEVEL_PROFILE_INDEX: Record<BevelProfile, number> = {
  dome: 0,
  chisel: 1,
  liquid: 2,
  ridge: 3,
};

export interface ChromeUniforms extends Record<
  string,
  number | [number, number, number]
> {
  u_bevel: number;
  u_bevelProfile: number;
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
    u_bevel: clamp(params.bevel, 1, 8),
    u_bevelProfile: BEVEL_PROFILE_INDEX[params.bevelProfile] ?? 0,
    u_envMap: ENV_MAP_INDEX[params.envMap] ?? 0,
    u_tint: CHROME_TINT_INDEX[params.chromeTint] ?? 0,
    u_gloss: clamp(params.gloss / 100, 0, 1),
    u_bgOpacity: clamp(params.bgOpacity / 100, 0, 1),
    u_lightAngleRad: (params.lightAngle * Math.PI) / 180,
    u_roughness: clamp(params.roughness / 100, 0, 1),
    u_contrast: clamp(params.metallicContrast / 100, 0.5, 2),
    u_iridescence: clamp(params.iridescence / 100, 0, 1),
    u_bloom: clamp(params.bloom / 100, 0, 1),
    u_shadowOpacity: clamp(params.shadowOpacity / 100, 0, 1),
    u_bgColor: hexToRgb01(params.bgColor),
  };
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
uniform float u_bevelProfile;  // 0=dome, 1=chisel, 2=liquid, 3=ridge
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

float shapeBevel(float h, float profile) {
  float x = clamp(h, 0.0, 1.0);
  if (profile > 0.5 && profile < 1.5) return x; // chisel
  if (profile >= 1.5 && profile < 2.5) return smoothstep(0.0, 1.0, x); // liquid
  if (profile >= 2.5) return pow(sin(x * 1.570796), 0.7); // ridge
  return sqrt(max(0.0, 1.0 - (1.0 - x) * (1.0 - x))); // dome
}

float sampleHeight(vec2 uv) {
  return shapeBevel(texture(u_extra, clamp(uv, 0.0, 1.0)).g, u_bevelProfile);
}

vec3 acesFilmic(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec3 sampleEnvMap(vec2 n, float envMode) {
  vec2 envN = rotate2D(n, u_lightAngleRad);

  if (envMode > 0.5 && envMode < 1.5) {
    float stripe = sin(envN.y * 22.0 + envN.x * 8.0) * 0.5 + 0.5;
    float sharp = smoothstep(0.36, 0.64, stripe);
    return mix(vec3(0.03, 0.035, 0.05), vec3(1.05, 1.08, 1.12), sharp);
  }

  if (envMode >= 1.5 && envMode < 2.5) {
    vec2 photoUv = clamp(v_uv + n * 0.24, 0.0, 1.0);
    return clamp(texture(u_image, photoUv).rgb * 1.25, 0.0, 1.4);
  }

  if (envMode >= 2.5) {
    float horizon = smoothstep(-0.3, 0.35, envN.y);
    vec3 duskGround = vec3(0.06, 0.04, 0.11);
    vec3 horizonGlow = vec3(1.18, 0.52, 0.24);
    vec3 duskSky = vec3(0.26, 0.18, 0.56);
    vec3 upper = mix(horizonGlow, duskSky, smoothstep(0.0, 0.68, envN.y));
    vec3 sunsetEnv = mix(duskGround, upper, horizon);
    float sunBand = sin(envN.y * 12.0 - envN.x * 2.5) * 0.5 + 0.5;
    sunsetEnv = mix(sunsetEnv, vec3(1.2, 0.92, 0.68), pow(max(sunBand, 0.0001), 5.0) * 0.42);
    return sunsetEnv;
  }

  // 0 = crisp multi-band Studio Horizon HDR
  float horizon = smoothstep(-0.18, 0.18, envN.y);
  float keyBand = smoothstep(0.55, 0.92, sin(envN.y * 11.0 + envN.x * 3.8) * 0.5 + 0.5);
  vec3 sky = mix(vec3(0.74, 0.80, 0.90), vec3(1.15, 1.18, 1.24), smoothstep(0.1, 0.8, envN.y));
  vec3 ground = vec3(0.07, 0.08, 0.11);
  vec3 studioEnv = mix(ground, sky, horizon);
  studioEnv = mix(studioEnv, vec3(1.32), keyBand * 0.48);
  return studioEnv;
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

  vec4 sdfTex = texture(u_extra, v_uv);
  float alpha = sdfTex.r;
  float haloField = sdfTex.b;

  // 3x3 Sobel gradient over analytical Euclidean SDF bevel height
  vec2 px = max(vec2(1.0), vec2(u_bevel * 0.65)) / max(u_resolution, vec2(1.0));
  float tl = sampleHeight(v_uv + vec2(-px.x, -px.y));
  float tc = sampleHeight(v_uv + vec2(0.0, -px.y));
  float tr = sampleHeight(v_uv + vec2(px.x, -px.y));
  float ml = sampleHeight(v_uv + vec2(-px.x, 0.0));
  float mr = sampleHeight(v_uv + vec2(px.x, 0.0));
  float bl = sampleHeight(v_uv + vec2(-px.x, px.y));
  float bc = sampleHeight(v_uv + vec2(0.0, px.y));
  float br = sampleHeight(v_uv + vec2(px.x, px.y));

  float gx = (-tl + tr - 2.0 * ml + 2.0 * mr - bl + br) * 0.25;
  float gy = (-tl - 2.0 * tc - tr + bl + 2.0 * bc + br) * 0.25;
  vec3 normal = normalize(vec3(-gx * 4.2, -gy * 4.2, 0.38));

  vec2 rotLight = rotate2D(vec2(0.0, -0.78), u_lightAngleRad);
  vec3 lightDir = normalize(vec3(rotLight, 0.62));
  vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));

  float specExp = mix(72.0, 6.0, clamp(u_roughness, 0.0, 1.0));
  float specDot = max(dot(normal, halfVec), 0.0001);
  float spec = pow(specDot, specExp) * u_gloss * 1.15;

  float fresnel = pow(max(1.0 - max(0.0, normal.z), 0.0001), 2.4);
  float rim = fresnel * 0.55;

  // Subtle grazing-angle RGB dispersion inside environment lookup
  vec2 disp = normal.xy * (0.04 + fresnel * 0.09);
  vec3 env = vec3(
    sampleEnvMap(normal.xy + disp, u_envMap).r,
    sampleEnvMap(normal.xy, u_envMap).g,
    sampleEnvMap(normal.xy - disp, u_envMap).b
  );
  env = max(vec3(0.0), (env - 0.5) * u_contrast + 0.5);

  if (u_tint > 0.5 && u_tint < 1.5) {
    env *= vec3(0.75, 0.94, 1.15);
  } else if (u_tint >= 1.5 && u_tint < 2.5) {
    env *= vec3(1.16, 0.92, 0.54);
  } else if (u_tint >= 3.5 && u_tint < 4.5) {
    env *= vec3(1.14, 0.80, 0.90);
  } else if (u_tint >= 4.5) {
    env *= vec3(0.30, 0.32, 0.40);
  }

  vec3 iridColor = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + normal.x * 3.8 + normal.y * 4.2 + fresnel * 3.5);
  if (u_tint >= 2.5 && u_tint < 3.5) {
    float iridAmount = max(0.48, u_iridescence);
    env = mix(env, iridColor * 1.15, iridAmount);
  } else if (u_iridescence > 0.001) {
    env = mix(env, iridColor * 1.15, u_iridescence * (0.35 + 0.65 * fresnel));
  }

  vec3 metal = acesFilmic(env + vec3(spec) + vec3(rim * 0.4));

  // Crisp SDF-based drop shadow + smooth exterior bloom halo
  vec2 shadowUv = clamp(v_uv - vec2(0.009, 0.013), 0.0, 1.0);
  float shadowCov = smoothstep(0.15, 0.85, texture(u_extra, shadowUv).b);
  vec3 withShadow = mix(base, base * 0.18, shadowCov * u_shadowOpacity * (1.0 - alpha));

  float halo = pow(haloField, 1.7) * (1.0 - alpha);
  vec3 glowColor = tintGlowColor(u_tint, iridColor, env);
  withShadow = clamp(withShadow + glowColor * halo * u_bloom * 0.72, 0.0, 1.0);

  vec3 outRgb = mix(withShadow, metal, alpha);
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
    const sdfTex = buildSupersampledTypeSdf({
      width: out.width,
      height: out.height,
      text: params.text,
      fontFamily: params.fontFamily,
      fontWeight: '800',
      fontSize: params.fontSize,
      lineHeight: params.lineHeight,
      letterSpacing: params.letterSpacing,
      align: 'center',
      autoFit: true,
      bevelRadiusPx: Math.max(6, params.bevel * 4.5),
      spreadPx: 28,
    });

    runFragmentShader({
      source: ctx.source,
      fragmentSource: CHROME_FRAG,
      out,
      mask: ctx.mask,
      scope: ctx.scope,
      extraTexture: sdfTex,
      uniforms: buildChromeUniforms(params),
    });
  },
};
