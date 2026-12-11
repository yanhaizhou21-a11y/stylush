#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_image;
uniform sampler2D u_mask;
uniform int u_hasMask;
uniform sampler2D u_extra;
uniform vec2 u_resolution;

uniform float uUseMask;
uniform float uMode;
uniform float uExposure;
uniform float uContrast;
uniform float uBleach;
uniform float uGrainIntensity;
uniform float uGrainScale;
uniform float uPooling;
uniform float uBorderEnabled;
uniform float uBorderShape;
uniform float uBorderMargin;
uniform float uBorderRoughness;
uniform float uUvBloom;
uniform float uSeed;
uniform float uRenderPass;

const vec3 C_DEEP  = vec3(0.0392, 0.1373, 0.2588); // #0A2342 Deep shadow
const vec3 C_MID   = vec3(0.1686, 0.3569, 0.5176); // #2B5B84 Midtone ferric wash
const vec3 C_LIGHT = vec3(0.5608, 0.7137, 0.8510); // #8FB6D9 Light translucent blue
const vec3 C_PAPER = vec3(0.9569, 0.9608, 0.9412); // #F4F5F0 Unexposed paper highlight

float hash12(vec2 p, float seed) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031 + seed * 0.0173);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p, float seed) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i, seed);
  float b = hash12(i + vec2(1.0, 0.0), seed);
  float c = hash12(i + vec2(0.0, 1.0), seed);
  float d = hash12(i + vec2(1.0, 1.0), seed);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p, float seed) {
  float value = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    value += amp * valueNoise(p, seed + float(i) * 19.37);
    p = rot * p * 2.03 + vec2(11.7, 7.3);
    amp *= 0.5;
  }
  return value;
}

float poolingNoise(vec2 uv, float aspect) {
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 3.2;
  vec2 q = vec2(
    fbm(p + vec2(1.7, 9.2), uSeed + 3.1),
    fbm(p + vec2(8.3, 2.8), uSeed + 17.4)
  );
  return fbm(p + 2.2 * q + vec2(4.1, 6.5), uSeed + 31.7);
}

float cottonPaper(vec2 px, float scale) {
  vec2 sp = px / max(0.35, scale);
  float fiberH = fbm(sp * vec2(0.11, 0.42) + vec2(3.1, 7.9), uSeed + 5.3);
  float fiberV = fbm(sp * vec2(0.42, 0.11) + vec2(19.4, 2.7), uSeed + 13.7);
  float tooth = valueNoise(sp * 0.72 + vec2(41.2, 13.8), uSeed + 23.9);
  float clump = valueNoise(sp * 0.18 + vec2(7.5, 29.1), uSeed + 41.1);
  return (fiberH * 0.36 + fiberV * 0.36 + tooth * 0.18 + clump * 0.10) - 0.5;
}

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec3 mapPrussianRamp(float t) {
  float x = clamp(t, 0.0, 1.0);
  if (x < 0.38) {
    return mix(C_DEEP, C_MID, smoothstep(0.0, 0.38, x));
  } else if (x < 0.72) {
    return mix(C_MID, C_LIGHT, smoothstep(0.38, 0.72, x));
  } else {
    return mix(C_LIGHT, C_PAPER, smoothstep(0.72, 1.0, x));
  }
}

void main() {
  vec4 src = texture(u_image, v_uv);
  vec2 res = max(u_resolution, vec2(1.0));
  float aspect = res.x / res.y;
  vec2 px = v_uv * res;

  // 1. Sample input luminance + optional segmentation mask
  float lum = dot(src.rgb, vec3(0.2126, 0.7152, 0.0722));
  float segMask = (uUseMask > 0.5)
    ? smoothstep(0.18, 0.82, texture(u_extra, v_uv).r)
    : 1.0;

  // Optional 8-tap radial UV contact-lift halo along high-contrast edges
  float bloomLift = 0.0;
  if (uUvBloom > 0.001) {
    vec2 stepUv = (3.5 / res);
    float sumNbr = 0.0;
    sumNbr += dot(texture(u_image, clamp(v_uv + vec2( 1.0,  0.0) * stepUv, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    sumNbr += dot(texture(u_image, clamp(v_uv + vec2(-1.0,  0.0) * stepUv, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    sumNbr += dot(texture(u_image, clamp(v_uv + vec2( 0.0,  1.0) * stepUv, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    sumNbr += dot(texture(u_image, clamp(v_uv + vec2( 0.0, -1.0) * stepUv, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    sumNbr += dot(texture(u_image, clamp(v_uv + vec2( 0.707,  0.707) * stepUv, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    sumNbr += dot(texture(u_image, clamp(v_uv + vec2(-0.707,  0.707) * stepUv, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    sumNbr += dot(texture(u_image, clamp(v_uv + vec2( 0.707, -0.707) * stepUv, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    sumNbr += dot(texture(u_image, clamp(v_uv + vec2(-0.707, -0.707) * stepUv, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
    float avgNbr = sumNbr * 0.125;
    if (uMode < 0.5) {
      bloomLift = max(0.0, avgNbr - lum);
    } else {
      bloomLift = max(0.0, lum - avgNbr);
    }
  }

  // 2. Exposure mode tonal mapping
  float tonal;
  if (uMode < 0.5) {
    // positive
    tonal = lum;
    if (uUseMask > 0.5) {
      tonal = mix(0.05, tonal, segMask);
    }
  } else if (uMode < 1.5) {
    // photogram (inverted contact print)
    tonal = 1.0 - lum;
    if (uUseMask > 0.5) {
      tonal = mix(0.04, tonal, segMask);
    }
  } else {
    // segmented (subject cutout over solid coated Prussian emulsion)
    float fgTonal = mix(0.32, 0.96, 1.0 - lum * 0.75);
    tonal = mix(0.04, fgTonal, segMask);
  }

  // 3. Exposure, S-curve contrast, bleach, UV bloom, and chemical pooling
  tonal = clamp(tonal * pow(2.0, uExposure), 0.0, 1.0);
  float sCurve = smoothstep(0.0, 1.0, tonal);
  tonal = clamp(mix(tonal, sCurve, 0.45), 0.0, 1.0);
  tonal = clamp((tonal - 0.5) * uContrast + 0.5, 0.0, 1.0);
  tonal = clamp(tonal + uBleach * 0.22 * smoothstep(0.35, 1.0, tonal), 0.0, 1.0);
  tonal = clamp(tonal + bloomLift * uUvBloom * 0.35, 0.0, 1.0);

  float poolingVal = poolingNoise(v_uv, aspect);
  float poolMod = (poolingVal - 0.5) * 0.34 * uPooling * (1.0 - tonal * 0.65);
  tonal = clamp(tonal + poolMod, 0.0, 1.0);

  // 4. 4-stop Prussian blue ramp
  vec3 emulsionCol = mapPrussianRamp(tonal);

  // 5. Cotton-rag paper fiber grain modulated by midtone luminance
  float paperFiber = cottonPaper(px, uGrainScale);
  float grainWeight = 0.45 + 0.55 * (1.0 - abs(tonal - 0.5) * 1.3);
  emulsionCol = clamp(emulsionCol + paperFiber * uGrainIntensity * 0.16 * grainWeight, 0.0, 1.0);

  // 6. Procedural hand-coated brush border SDF
  vec2 centered = (v_uv - 0.5) * vec2(aspect, 1.0);
  float halfW = max(0.05, (0.5 - uBorderMargin) * aspect);
  float halfH = max(0.05, 0.5 - uBorderMargin);
  float sdf = (uBorderShape > 0.5)
    ? (length(centered / vec2(halfW, halfH)) - 1.0) * min(halfW, halfH)
    : sdBox(centered, vec2(halfW, halfH));

  float bristleMacro = (fbm(centered * vec2(2.6, 11.5) + vec2(4.2, 8.7), uSeed + 51.3) - 0.5);
  float bristleMicro = (fbm(centered * 28.0 + vec2(17.1, 3.9), uSeed + 79.1) - 0.5);
  float perturb = (bristleMacro * 0.72 + bristleMicro * 0.28) * (0.095 * uBorderRoughness);
  float perturbedSdf = sdf + perturb;

  float feather = 0.004 + 0.006 * uBorderRoughness;
  float borderMask = (uBorderEnabled > 0.5)
    ? (1.0 - smoothstep(-feather, feather, perturbedSdf))
    : 1.0;

  // Wet-edge ferric pooling darkening right inside brush stroke edge
  if (uBorderEnabled > 0.5 && uPooling > 0.001) {
    float edgePool = smoothstep(-0.04, 0.0, perturbedSdf) * borderMask * uPooling * 0.25;
    emulsionCol = mix(emulsionCol, C_DEEP, clamp(edgePool, 0.0, 0.45));
  }

  vec3 paperMarginCol = clamp(C_PAPER + paperFiber * uGrainIntensity * 0.05, 0.0, 1.0);

  // 7. Render pass routing
  if (uRenderPass > 1.5) {
    fragColor = vec4(vec3(borderMask), 1.0);
    return;
  }

  if (uRenderPass > 0.5) {
    fragColor = vec4(emulsionCol, src.a);
    return;
  }

  vec3 finalCol = mix(paperMarginCol, emulsionCol, borderMask);
  float scopeMask = (u_hasMask == 1) ? texture(u_mask, v_uv).r : 1.0;
  fragColor = vec4(mix(src.rgb, finalCol, scopeMask), src.a);
}
