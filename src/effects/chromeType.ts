import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { runFragmentShader } from '../core/webgl2';

export interface ChromeTypeParams extends Record<string, unknown> {
  text: string;
  fontSize: number;
  bevel: number;
  chromeTint: 'silver' | 'cyan' | 'gold' | 'iridescent';
  gloss: number;
  bgOpacity: number;
}

export const CHROME_TYPE_DEFAULTS: ChromeTypeParams = {
  text: 'CHROME\n2000',
  fontSize: 144,
  bevel: 4,
  chromeTint: 'silver',
  gloss: 85,
  bgOpacity: 100,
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
  bevel: {
    type: 'slider',
    group: 'Metal',
    label: 'Liquid Bevel Radius',
    min: 1,
    max: 8,
    step: 0.5,
    unit: 'px',
  },
  chromeTint: {
    type: 'segmented',
    group: 'Reflection',
    label: 'Chrome Finish',
    options: [
      { value: 'silver', label: 'Silver' },
      { value: 'iridescent', label: 'Iridescent' },
      { value: 'cyan', label: 'Ice' },
      { value: 'gold', label: 'Gold' },
    ],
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
  bgOpacity: {
    type: 'slider',
    group: 'Reflection',
    label: 'Photo Backdrop Opacity',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
};

export const CHROME_TYPE_PRESETS: ReadonlyArray<EffectPreset<ChromeTypeParams>> = [
  {
    id: 'liquidSilver',
    label: 'Liquid Silver',
    subtitle: 'Studio horizon chrome',
    params: { fontSize: 144, bevel: 4, chromeTint: 'silver', gloss: 85, bgOpacity: 100 },
  },
  {
    id: 'cyberIridescent',
    label: 'Cyber Iridescent',
    subtitle: 'Y2K oil-slick foil',
    params: { fontSize: 148, bevel: 5, chromeTint: 'iridescent', gloss: 95, bgOpacity: 90 },
  },
  {
    id: 'liquidGold',
    label: '24K Liquid Gold',
    subtitle: 'Warm bullion shine',
    params: { fontSize: 144, bevel: 4.5, chromeTint: 'gold', gloss: 90, bgOpacity: 100 },
  },
  {
    id: 'iceChrome',
    label: 'Ice Chrome',
    subtitle: 'Zero-backdrop darkroom',
    params: { fontSize: 152, bevel: 5, chromeTint: 'cyan', gloss: 90, bgOpacity: 0 },
  },
];

function renderBevelHeightCanvas(
  width: number,
  height: number,
  text: string,
  fontSize: number,
  bevel: number,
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
  const lineH = pxSize * 0.94;
  const startY = height * 0.5 - ((lines.length - 1) * lineH) * 0.5;

  ctx.clearRect(0, 0, width, height);
  ctx.font = `700 ${pxSize}px "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Build soft height gradient inside the letterforms via blurred shadow + crisp fill
  ctx.save();
  ctx.filter = `blur(${Math.max(1, bevel * scaleFactor * 1.4)}px)`;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], width * 0.5, startY + i * lineH);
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
uniform float u_tint;  // 0=silver, 1=cyan, 2=gold, 3=iridescent
uniform float u_gloss;
uniform float u_bgOpacity;

vec3 chromeEnv(vec2 n, float tintMode) {
  // Studio horizon reflection band
  float horizon = smoothstep(-0.25, 0.25, n.y);
  float band = sin(n.y * 9.0 + n.x * 3.5) * 0.5 + 0.5;
  vec3 sky = vec3(0.88, 0.92, 0.98);
  vec3 ground = vec3(0.10, 0.11, 0.14);
  vec3 base = mix(ground, sky, horizon);
  base = mix(base, vec3(0.98), pow(band, 3.0) * 0.45);

  if (tintMode > 0.5 && tintMode < 1.5) {
    base *= vec3(0.75, 0.94, 1.12);
  } else if (tintMode >= 1.5 && tintMode < 2.5) {
    base *= vec3(1.12, 0.92, 0.56);
  } else if (tintMode >= 2.5) {
    vec3 irid = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + n.x * 3.5 + n.y * 4.0);
    base = mix(base, irid * 1.15, 0.48);
  }
  return clamp(base, 0.0, 1.0);
}

void main() {
  vec4 bg = texture(u_image, v_uv);
  vec3 base = mix(vec3(0.035, 0.035, 0.045), bg.rgb, u_bgOpacity);

  vec2 px = (u_bevel * 1.2) / u_resolution;
  float c = texture(u_extra, v_uv).a;
  float hL = texture(u_extra, clamp(v_uv - vec2(px.x, 0.0), 0.0, 1.0)).a;
  float hR = texture(u_extra, clamp(v_uv + vec2(px.x, 0.0), 0.0, 1.0)).a;
  float hU = texture(u_extra, clamp(v_uv - vec2(0.0, px.y), 0.0, 1.0)).a;
  float hD = texture(u_extra, clamp(v_uv + vec2(0.0, px.y), 0.0, 1.0)).a;

  vec3 normal = normalize(vec3((hL - hR) * 3.5, (hU - hD) * 3.5, 0.45));
  vec3 lightDir = normalize(vec3(-0.45, -0.65, 0.6));
  float spec = pow(max(0.0, dot(reflect(-lightDir, normal), vec3(0.0, 0.0, 1.0))), 18.0) * u_gloss;
  float rim = pow(1.0 - max(0.0, normal.z), 2.2) * 0.45;

  vec3 metal = chromeEnv(normal.xy, u_tint) + vec3(spec) + vec3(rim * 0.35);
  float alpha = smoothstep(0.32, 0.48, c);

  // Subtle drop shadow behind chrome letters
  float shadow = smoothstep(0.32, 0.55, texture(u_extra, clamp(v_uv - vec2(0.008, 0.012), 0.0, 1.0)).a);
  vec3 withShadow = mix(base, base * 0.25, shadow * 0.65 * (1.0 - alpha));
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
    );
    const tintIdx =
      params.chromeTint === 'silver'
        ? 0
        : params.chromeTint === 'cyan'
          ? 1
          : params.chromeTint === 'gold'
            ? 2
            : 3;

    runFragmentShader({
      source: ctx.source,
      fragmentSource: CHROME_FRAG,
      out,
      mask: ctx.mask,
      scope: ctx.scope,
      extraTexture: heightMap,
      uniforms: {
        u_bevel: params.bevel,
        u_tint: tintIdx,
        u_gloss: params.gloss / 100,
        u_bgOpacity: params.bgOpacity / 100,
      },
    });
  },
};
