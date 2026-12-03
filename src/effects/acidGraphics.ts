import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { generateBarcodeBars, generateStarburstPoints } from './brutalistPoster';
import { pickContrastInk } from './swissGrid';

export type AcidSurfaceMode = 'rave-poster' | 'windowed' | 'thermal-photo' | 'overlay';
export type AcidPaletteMode = 'toxic-lime' | 'ultraviolet' | 'cyber-chrome' | 'infrared';
export type AcidSigilStyle = 'spiky-star' | 'tribal-ring' | 'chrome-cross' | 'none';
export type AcidFrameStyle = 'pill-cut' | 'melted-grid' | 'bracket-hud' | 'none';
export type AcidHeadlineFont = 'Clash Grotesk' | 'Switzer' | 'IBM Plex Mono';

export interface AcidGraphicsParams extends Record<string, unknown> {
  // Acid Surface & Pass
  surfaceMode: AcidSurfaceMode;
  paletteMode: AcidPaletteMode;
  bgColor: string;
  accentColor: string;
  secondaryColor: string;
  photoInvert: boolean;

  // Holographic & Mesh Field
  orbCount: number;
  orbIntensity: number;
  showWireframeGlobe: boolean;
  globeScale: number;

  // Cyber Sigils & Spikes
  sigilStyle: AcidSigilStyle;
  sigilCount: number;
  frameStyle: AcidFrameStyle;

  // Stretched Rave Typography
  showHeadline: boolean;
  headline: string;
  headlineFont: AcidHeadlineFont;
  headlineSize: number;
  stretchX: number;
  chromeOutline: boolean;

  // Lineup & Barcode Metadata
  showLineup: boolean;
  lineupText: string;
  showBarcode: boolean;
  showPills: boolean;

  // Noise & Margin
  scanlineOpacity: number;
  margin: number;
}

const DEFAULT_LINEUP = [
  'SECTOR 09 // 23:00 - 06:00',
  'WAREHOUSE B // AUDIO VISUAL',
  'NO FLASH // LIVE SYNTH',
].join('\n');

export const ACID_GRAPHICS_DEFAULTS: AcidGraphicsParams = {
  surfaceMode: 'windowed',
  paletteMode: 'toxic-lime',
  bgColor: '#06060A',
  accentColor: '#C8FF00',
  secondaryColor: '#A855F7',
  photoInvert: true,

  orbCount: 4,
  orbIntensity: 75,
  showWireframeGlobe: true,
  globeScale: 32,

  sigilStyle: 'spiky-star',
  sigilCount: 5,
  frameStyle: 'pill-cut',

  showHeadline: true,
  headline: 'ACID\nSYSTEMS',
  headlineFont: 'Clash Grotesk',
  headlineSize: 112,
  stretchX: 135,
  chromeOutline: true,

  showLineup: true,
  lineupText: DEFAULT_LINEUP,
  showBarcode: true,
  showPills: true,

  scanlineOpacity: 12,
  margin: 28,
};

export const ACID_GRAPHICS_SCHEMA: ParamSchema<AcidGraphicsParams> = {
  // Acid Surface & Pass
  surfaceMode: {
    type: 'segmented',
    group: 'Acid Surface & Pass',
    label: 'Surface Mode',
    options: [
      { value: 'rave-poster', label: 'Poster' },
      { value: 'windowed', label: 'Window' },
      { value: 'thermal-photo', label: 'Acid' },
      { value: 'overlay', label: 'Overlay' },
    ],
  },
  paletteMode: {
    type: 'segmented',
    group: 'Acid Surface & Pass',
    label: 'Color Mood',
    options: [
      { value: 'toxic-lime', label: 'Toxic' },
      { value: 'ultraviolet', label: 'UV' },
      { value: 'cyber-chrome', label: 'Chrome' },
      { value: 'infrared', label: 'IR' },
    ],
  },
  bgColor: {
    type: 'color',
    group: 'Acid Surface & Pass',
    label: 'Void Ground',
    swatches: [
      { value: '#06060A', label: 'VOID' },
      { value: '#120726', label: 'ULTRAVIOLET' },
      { value: '#022C22', label: 'TOXIC DARK' },
      { value: '#F4F4F5', label: 'SILVER' },
    ],
  },
  accentColor: {
    type: 'color',
    group: 'Acid Surface & Pass',
    label: 'Neon Accent',
    swatches: [
      { value: '#C8FF00', label: 'ACID LIME' },
      { value: '#FF2A85', label: 'HYPER PINK' },
      { value: '#38BDF8', label: 'CYBER CYAN' },
      { value: '#FF4500', label: 'INFRARED' },
    ],
  },
  secondaryColor: {
    type: 'color',
    group: 'Acid Surface & Pass',
    label: 'Mesh Glow',
    swatches: [
      { value: '#A855F7', label: 'PURPLE' },
      { value: '#22D3EE', label: 'ICE' },
      { value: '#FACC15', label: 'VOLT' },
      { value: '#FB7185', label: 'PLASMA' },
    ],
  },
  photoInvert: {
    type: 'toggle',
    group: 'Acid Surface & Pass',
    label: 'Solarize Photo',
    visibleWhen: (p) => p.surfaceMode !== 'rave-poster',
  },

  // Holographic & Mesh Field
  orbCount: {
    type: 'slider',
    group: 'Holographic & Mesh Field',
    label: 'Aura Orbs',
    min: 0,
    max: 8,
    step: 1,
  },
  orbIntensity: {
    type: 'slider',
    group: 'Holographic & Mesh Field',
    label: 'Glow Intensity',
    min: 10,
    max: 100,
    step: 5,
    unit: '%',
    visibleWhen: (p) => Number(p.orbCount ?? 0) > 0,
  },
  showWireframeGlobe: {
    type: 'toggle',
    group: 'Holographic & Mesh Field',
    label: 'Wireframe Globe',
  },
  globeScale: {
    type: 'slider',
    group: 'Holographic & Mesh Field',
    label: 'Globe Scale',
    min: 18,
    max: 55,
    step: 1,
    unit: '%',
    visibleWhen: (p) => Boolean(p.showWireframeGlobe),
  },

  // Cyber Sigils & Spikes
  sigilStyle: {
    type: 'segmented',
    group: 'Cyber Sigils & Spikes',
    label: 'Sigil Style',
    options: [
      { value: 'spiky-star', label: 'Spikes' },
      { value: 'tribal-ring', label: 'Rings' },
      { value: 'chrome-cross', label: 'Cross' },
      { value: 'none', label: 'None' },
    ],
  },
  sigilCount: {
    type: 'slider',
    group: 'Cyber Sigils & Spikes',
    label: 'Sigil Count',
    min: 0,
    max: 10,
    step: 1,
    visibleWhen: (p) => p.sigilStyle !== 'none',
  },
  frameStyle: {
    type: 'segmented',
    group: 'Cyber Sigils & Spikes',
    label: 'Frame Chrome',
    options: [
      { value: 'pill-cut', label: 'Pill' },
      { value: 'melted-grid', label: 'Grid' },
      { value: 'bracket-hud', label: 'HUD' },
      { value: 'none', label: 'None' },
    ],
  },

  // Stretched Rave Typography
  showHeadline: {
    type: 'toggle',
    group: 'Stretched Rave Typography',
    label: 'Show Headline',
  },
  headline: {
    type: 'text',
    group: 'Stretched Rave Typography',
    label: 'Flyer Title',
    multiline: true,
    rows: 2,
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineFont: {
    type: 'segmented',
    group: 'Stretched Rave Typography',
    label: 'Typeface',
    options: [
      { value: 'Clash Grotesk', label: 'Clash' },
      { value: 'Switzer', label: 'Switzer' },
      { value: 'IBM Plex Mono', label: 'Mono' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineSize: {
    type: 'slider',
    group: 'Stretched Rave Typography',
    label: 'Display Size',
    min: 40,
    max: 180,
    step: 4,
    unit: 'px',
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  stretchX: {
    type: 'slider',
    group: 'Stretched Rave Typography',
    label: 'Horizontal Warp',
    min: 80,
    max: 180,
    step: 5,
    unit: '%',
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  chromeOutline: {
    type: 'toggle',
    group: 'Stretched Rave Typography',
    label: 'Chrome Stroke',
    visibleWhen: (p) => Boolean(p.showHeadline),
  },

  // Lineup & Barcode Metadata
  showLineup: {
    type: 'toggle',
    group: 'Lineup & Barcode Metadata',
    label: 'Lineup Pills',
  },
  lineupText: {
    type: 'text',
    group: 'Lineup & Barcode Metadata',
    label: 'Lineup Copy',
    multiline: true,
    rows: 3,
    visibleWhen: (p) => Boolean(p.showLineup),
  },
  showBarcode: {
    type: 'toggle',
    group: 'Lineup & Barcode Metadata',
    label: 'Rave Barcode',
  },
  showPills: {
    type: 'toggle',
    group: 'Lineup & Barcode Metadata',
    label: 'Badge Pills',
  },

  // Noise & Margin
  scanlineOpacity: {
    type: 'slider',
    group: 'Noise & Margin',
    label: 'CRT Scanlines',
    min: 0,
    max: 40,
    step: 2,
    unit: '%',
  },
  margin: {
    type: 'slider',
    group: 'Noise & Margin',
    label: 'Outer Margin',
    min: 12,
    max: 64,
    step: 4,
    unit: 'px',
  },
};

export const ACID_GRAPHICS_PRESETS: ReadonlyArray<EffectPreset<AcidGraphicsParams>> = [
  {
    id: 'toxic-rave',
    label: 'Toxic Rave',
    subtitle: 'Acid lime & ultraviolet orbs with solarized photo pill window',
    params: {
      surfaceMode: 'windowed',
      paletteMode: 'toxic-lime',
      bgColor: '#06060A',
      accentColor: '#C8FF00',
      secondaryColor: '#A855F7',
      photoInvert: true,
      orbCount: 4,
      showWireframeGlobe: true,
      sigilStyle: 'spiky-star',
      sigilCount: 5,
      frameStyle: 'pill-cut',
      headline: 'ACID\nSYSTEMS',
      stretchX: 135,
    },
  },
  {
    id: 'ultraviolet-club',
    label: 'Ultraviolet Club',
    subtitle: 'Deep purple cyber club flyer with pink hyper-neon typography',
    params: {
      surfaceMode: 'windowed',
      paletteMode: 'ultraviolet',
      bgColor: '#120726',
      accentColor: '#FF2A85',
      secondaryColor: '#22D3EE',
      photoInvert: false,
      orbCount: 6,
      orbIntensity: 85,
      sigilStyle: 'tribal-ring',
      sigilCount: 6,
      frameStyle: 'bracket-hud',
      headline: 'CLUB\nHYPERION',
      stretchX: 145,
    },
  },
  {
    id: 'cyber-chrome',
    label: 'Cyber Chrome',
    subtitle: 'Silver Y2K metallic stock with cyan wireframe globe and crosses',
    params: {
      surfaceMode: 'rave-poster',
      paletteMode: 'cyber-chrome',
      bgColor: '#F4F4F5',
      accentColor: '#38BDF8',
      secondaryColor: '#A855F7',
      orbCount: 5,
      orbIntensity: 60,
      showWireframeGlobe: true,
      globeScale: 38,
      sigilStyle: 'chrome-cross',
      sigilCount: 6,
      frameStyle: 'melted-grid',
      headline: 'Y2K // NET\nCHROME',
      headlineFont: 'IBM Plex Mono',
      headlineSize: 92,
      stretchX: 120,
    },
  },
  {
    id: 'infrared-flyer',
    label: 'Infrared Flyer',
    subtitle: 'Thermal acid-tinted source photography under fiery orange rays',
    params: {
      surfaceMode: 'thermal-photo',
      paletteMode: 'infrared',
      bgColor: '#06060A',
      accentColor: '#FF4500',
      secondaryColor: '#FACC15',
      photoInvert: true,
      orbCount: 3,
      sigilStyle: 'spiky-star',
      sigilCount: 4,
      frameStyle: 'bracket-hud',
      headline: 'THERMAL\nFREQUENCY',
      stretchX: 130,
    },
  },
  {
    id: 'wireframe-void',
    label: 'Wireframe Void',
    subtitle: 'Minimal dark vector telemetry with large centered globe',
    params: {
      surfaceMode: 'rave-poster',
      paletteMode: 'toxic-lime',
      bgColor: '#06060A',
      accentColor: '#C8FF00',
      secondaryColor: '#22D3EE',
      orbCount: 2,
      orbIntensity: 45,
      showWireframeGlobe: true,
      globeScale: 46,
      sigilStyle: 'chrome-cross',
      sigilCount: 4,
      frameStyle: 'bracket-hud',
      headline: 'ORBITAL\n2099',
      headlineSize: 120,
      stretchX: 150,
    },
  },
  {
    id: 'overlay-acid',
    label: 'Overlay Acid',
    subtitle: 'Full-bleed source photo wrapped in cyber sigils and stretched type',
    params: {
      surfaceMode: 'overlay',
      paletteMode: 'toxic-lime',
      bgColor: '#06060A',
      accentColor: '#C8FF00',
      secondaryColor: '#FF2A85',
      photoInvert: false,
      orbCount: 3,
      orbIntensity: 55,
      showWireframeGlobe: true,
      sigilStyle: 'spiky-star',
      sigilCount: 5,
      frameStyle: 'bracket-hud',
      headline: 'RAVE\nSIGNAL',
      stretchX: 140,
    },
  },
];

export interface AcidSigil {
  x: number;
  y: number;
  radius: number;
  spikes: number;
  rotation: number;
}

export interface WireframeMeridian {
  rx: number;
  ry: number;
  latY: number | null;
  latRx: number;
}

/**
 * Generates deterministic acid cyber sigil placements.
 */
export function generateAcidSigils(
  width: number,
  height: number,
  margin: number,
  count: number,
  rng: () => number,
): AcidSigil[] {
  const safeCount = Math.max(0, Math.min(10, Math.round(count)));
  const sigils: AcidSigil[] = [];
  for (let i = 0; i < safeCount; i++) {
    sigils.push({
      x: margin + rng() * Math.max(20, width - margin * 2),
      y: margin + rng() * Math.max(20, height - margin * 2),
      radius: (18 + rng() * 34) * (width / 900),
      spikes: 8 + Math.floor(rng() * 8),
      rotation: rng() * Math.PI,
    });
  }
  return sigils;
}

/**
 * Generates meridian ellipse radii and latitude chords for a Y2K wireframe globe.
 */
export function generateWireframeMeridians(
  cx: number,
  cy: number,
  radius: number,
  meridians: number,
  parallels: number,
): WireframeMeridian[] {
  const list: WireframeMeridian[] = [];
  const safeM = Math.max(2, Math.round(meridians));
  const safeP = Math.max(2, Math.round(parallels));

  for (let i = 0; i < safeM; i++) {
    const frac = (i + 1) / (safeM + 1);
    list.push({ rx: radius * frac, ry: radius, latY: null, latRx: 0 });
  }
  for (let j = 1; j <= safeP; j++) {
    const t = (j / (safeP + 1)) * 2 - 1;
    const latY = cy + t * radius;
    const latRx = radius * Math.sqrt(Math.max(0, 1 - t * t));
    list.push({ rx: 0, ry: 0, latY, latRx });
  }
  void cx;
  return list;
}

function drawCoverImage(
  ctx: OffscreenCanvasRenderingContext2D,
  source: ImageBitmap,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const srcRatio = source.width / Math.max(1, source.height);
  const dstRatio = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let sw = source.width;
  let sh = source.height;
  if (srcRatio > dstRatio) {
    sw = source.height * dstRatio;
    sx = (source.width - sw) * 0.5;
  } else {
    sh = source.width / dstRatio;
    sy = (source.height - sh) * 0.5;
  }
  ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawAcidPhoto(
  ctx: OffscreenCanvasRenderingContext2D,
  source: ImageBitmap,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  invert: boolean,
  acidTint: boolean,
  accentHex: string,
): void {
  const pw = Math.max(1, Math.round(dw));
  const ph = Math.max(1, Math.round(dh));
  if (!invert && !acidTint) {
    drawCoverImage(ctx, source, dx, dy, dw, dh);
    return;
  }
  const scratch = new OffscreenCanvas(pw, ph);
  const sCtx = scratch.getContext('2d');
  if (!sCtx) {
    drawCoverImage(ctx, source, dx, dy, dw, dh);
    return;
  }
  drawCoverImage(sCtx, source, 0, 0, pw, ph);
  const img = sCtx.getImageData(0, 0, pw, ph);
  const d = img.data;
  const clean = accentHex.replace('#', '');
  const ar = parseInt(clean.slice(0, 2) || 'c8', 16);
  const ag = parseInt(clean.slice(2, 4) || 'ff', 16);
  const ab = parseInt(clean.slice(4, 6) || '00', 16);

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];
    if (invert) {
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      const sol = lum > 0.5 ? 255 - lum * 255 : lum * 2 * 255;
      r = sol;
      g = sol;
      b = sol;
    }
    if (acidTint) {
      const t = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      d[i] = Math.round(ar * t);
      d[i + 1] = Math.round(ag * t);
      d[i + 2] = Math.round(ab * (1 - t * 0.4));
    } else {
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
  }
  sCtx.putImageData(img, 0, 0);
  ctx.drawImage(scratch, dx, dy, dw, dh);
}

export const acidGraphicsEffect: Effect<AcidGraphicsParams> = {
  id: 'acidGraphics',
  name: 'Acid Graphics',
  category: 'overlay',
  params: ACID_GRAPHICS_SCHEMA,
  defaults: ACID_GRAPHICS_DEFAULTS,
  presets: ACID_GRAPHICS_PRESETS,
  render(ctx: EffectContext<AcidGraphicsParams>): void {
    const { width, height } = ctx.out;
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const p = ctx.params;
    const scale = width / 900;
    const margin = Math.max(8, p.margin * scale);
    const innerW = Math.max(40, width - margin * 2);
    const innerH = Math.max(40, height - margin * 2);

    outCtx.clearRect(0, 0, width, height);

    // 1. Base Ground / Full-bleed Photo
    if (p.surfaceMode === 'overlay' || p.surfaceMode === 'thermal-photo') {
      drawAcidPhoto(
        outCtx,
        ctx.source,
        0,
        0,
        width,
        height,
        p.photoInvert,
        p.surfaceMode === 'thermal-photo',
        p.accentColor,
      );
    } else {
      outCtx.fillStyle = p.bgColor;
      outCtx.fillRect(0, 0, width, height);
    }

    // 2. Holographic Aura Orbs
    if (p.orbCount > 0) {
      outCtx.save();
      const alpha = (p.orbIntensity / 100) * 0.65;
      for (let i = 0; i < p.orbCount; i++) {
        const ox = margin + ctx.rng() * innerW;
        const oy = margin + ctx.rng() * innerH;
        const rad = (140 + ctx.rng() * 200) * scale;
        const color = i % 2 === 0 ? p.accentColor : p.secondaryColor;
        const grad = outCtx.createRadialGradient(ox, oy, 0, ox, oy, rad);
        grad.addColorStop(0, color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        outCtx.globalAlpha = alpha;
        outCtx.fillStyle = grad;
        outCtx.beginPath();
        outCtx.arc(ox, oy, rad, 0, Math.PI * 2);
        outCtx.fill();
      }
      outCtx.restore();
    }

    // 3. Y2K Wireframe Globe
    if (p.showWireframeGlobe) {
      const gx = width * 0.72;
      const gy = height * 0.34;
      const gr = Math.min(innerW, innerH) * (p.globeScale / 100) * 0.55;
      const specs = generateWireframeMeridians(gx, gy, gr, 4, 5);
      outCtx.save();
      outCtx.strokeStyle = p.accentColor;
      outCtx.lineWidth = Math.max(1.2, 1.8 * scale);
      outCtx.globalAlpha = 0.72;
      outCtx.beginPath();
      outCtx.arc(gx, gy, gr, 0, Math.PI * 2);
      outCtx.stroke();
      for (const s of specs) {
        if (s.latY === null) {
          outCtx.beginPath();
          outCtx.ellipse(gx, gy, s.rx, s.ry, 0, 0, Math.PI * 2);
          outCtx.stroke();
        } else {
          outCtx.beginPath();
          outCtx.moveTo(gx - s.latRx, s.latY);
          outCtx.lineTo(gx + s.latRx, s.latY);
          outCtx.stroke();
        }
      }
      outCtx.restore();
    }

    // 4. Windowed Pill Photo Cutout
    if (p.surfaceMode === 'windowed') {
      const wx = margin + innerW * 0.08;
      const wy = margin + innerH * 0.28;
      const ww = innerW * 0.66;
      const wh = innerH * 0.44;
      const rad = p.frameStyle === 'pill-cut' ? Math.min(ww, wh) * 0.35 : 8 * scale;

      outCtx.save();
      outCtx.beginPath();
      outCtx.roundRect(wx, wy, ww, wh, rad);
      outCtx.clip();
      drawAcidPhoto(outCtx, ctx.source, wx, wy, ww, wh, p.photoInvert, true, p.accentColor);
      outCtx.restore();

      outCtx.save();
      outCtx.strokeStyle = p.accentColor;
      outCtx.lineWidth = Math.max(2, 3 * scale);
      outCtx.beginPath();
      outCtx.roundRect(wx, wy, ww, wh, rad);
      outCtx.stroke();
      outCtx.restore();
    }

    // 5. Frame Chrome (Melted Grid / HUD Brackets)
    if (p.frameStyle === 'melted-grid') {
      outCtx.save();
      outCtx.strokeStyle = p.secondaryColor;
      outCtx.globalAlpha = 0.45;
      outCtx.lineWidth = Math.max(1, 1.5 * scale);
      const step = 48 * scale;
      for (let x = margin; x <= width - margin; x += step) {
        outCtx.beginPath();
        for (let y = margin; y <= height - margin; y += 16 * scale) {
          const wave = Math.sin(y * 0.015 + x * 0.01) * 10 * scale;
          if (y === margin) outCtx.moveTo(x + wave, y);
          else outCtx.lineTo(x + wave, y);
        }
        outCtx.stroke();
      }
      outCtx.restore();
    } else if (p.frameStyle === 'bracket-hud') {
      outCtx.save();
      outCtx.strokeStyle = p.accentColor;
      outCtx.lineWidth = Math.max(2, 3 * scale);
      const arm = 36 * scale;
      const corners: ReadonlyArray<[number, number, number, number]> = [
        [margin, margin, 1, 1],
        [margin + innerW, margin, -1, 1],
        [margin, margin + innerH, 1, -1],
        [margin + innerW, margin + innerH, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        outCtx.beginPath();
        outCtx.moveTo(cx, cy + dy * arm);
        outCtx.lineTo(cx, cy);
        outCtx.lineTo(cx + dx * arm, cy);
        outCtx.stroke();
      }
      outCtx.restore();
    }

    // 6. Cyber Sigils
    if (p.sigilStyle !== 'none' && p.sigilCount > 0) {
      const sigils = generateAcidSigils(width, height, margin, p.sigilCount, ctx.rng);
      outCtx.save();
      for (const s of sigils) {
        outCtx.save();
        outCtx.translate(s.x, s.y);
        outCtx.rotate(s.rotation);

        if (p.sigilStyle === 'spiky-star') {
          const pts = generateStarburstPoints(0, 0, s.radius * 1.3, s.radius * 0.25, s.spikes);
          outCtx.beginPath();
          pts.forEach((pt, idx) => (idx === 0 ? outCtx.moveTo(pt.x, pt.y) : outCtx.lineTo(pt.x, pt.y)));
          outCtx.closePath();
          outCtx.fillStyle = p.accentColor;
          outCtx.fill();
        } else if (p.sigilStyle === 'tribal-ring') {
          outCtx.strokeStyle = p.accentColor;
          outCtx.lineWidth = Math.max(2, 3 * scale);
          outCtx.beginPath();
          outCtx.arc(0, 0, s.radius, 0, Math.PI * 1.5);
          outCtx.stroke();
          outCtx.beginPath();
          outCtx.ellipse(0, 0, s.radius * 1.35, s.radius * 0.4, 0.35, 0, Math.PI * 2);
          outCtx.stroke();
        } else {
          outCtx.strokeStyle = p.secondaryColor;
          outCtx.lineWidth = Math.max(2, 3.5 * scale);
          outCtx.beginPath();
          outCtx.moveTo(-s.radius, 0);
          outCtx.lineTo(s.radius, 0);
          outCtx.moveTo(0, -s.radius);
          outCtx.lineTo(0, s.radius);
          outCtx.stroke();
        }
        outCtx.restore();
      }
      outCtx.restore();
    }

    // 7. Stretched Rave Display Typography
    if (p.showHeadline && p.headline.trim()) {
      const lines = p.headline.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length > 0) {
        outCtx.save();
        const fontStack =
          p.headlineFont === 'IBM Plex Mono'
            ? '"IBM Plex Mono", monospace'
            : `"${p.headlineFont}", "Switzer", system-ui, sans-serif`;
        const stretch = Math.max(0.8, Math.min(1.8, p.stretchX / 100));
        const fontPx = Math.max(22, p.headlineSize * scale);
        outCtx.font = `800 ${fontPx}px ${fontStack}`;

        const widest = Math.max(...lines.map((l) => outCtx.measureText(l).width * stretch));
        const fit = widest > innerW * 0.96 ? (innerW * 0.96) / widest : 1;
        const finalPx = fontPx * fit;
        outCtx.font = `800 ${finalPx}px ${fontStack}`;
        outCtx.textBaseline = 'top';
        outCtx.textAlign = 'left';

        lines.forEach((line, idx) => {
          outCtx.save();
          outCtx.translate(margin, margin + idx * finalPx * 0.88);
          outCtx.scale(stretch, 1);
          if (p.chromeOutline) {
            outCtx.strokeStyle = p.secondaryColor;
            outCtx.lineWidth = Math.max(2, 4 * scale);
            outCtx.strokeText(line, 0, 0);
          }
          outCtx.fillStyle = p.accentColor;
          outCtx.fillText(line, 0, 0);
          outCtx.restore();
        });
        outCtx.restore();
      }
    }

    // 8. Lineup Pills & Barcode
    if (p.showLineup && p.lineupText.trim()) {
      const rows = p.lineupText.split('\n').map((r) => r.trim()).filter(Boolean);
      const pillPx = Math.max(9, Math.round(11 * scale));
      const pillH = pillPx * 2.1;
      const startY = height - margin - rows.length * (pillH + 6 * scale);
      outCtx.save();
      outCtx.font = `700 ${pillPx}px "IBM Plex Mono", monospace`;
      outCtx.textBaseline = 'middle';
      outCtx.textAlign = 'left';

      rows.forEach((row, idx) => {
        const py = startY + idx * (pillH + 6 * scale);
        const tw = outCtx.measureText(row).width + 20 * scale;
        if (p.showPills) {
          outCtx.fillStyle = idx === 0 ? p.accentColor : p.bgColor;
          outCtx.beginPath();
          outCtx.roundRect(margin, py, Math.min(innerW * 0.65, tw), pillH, pillH * 0.5);
          outCtx.fill();
          outCtx.strokeStyle = p.accentColor;
          outCtx.lineWidth = Math.max(1, 1.5 * scale);
          outCtx.stroke();
          outCtx.fillStyle = idx === 0 ? pickContrastInk(p.accentColor) : p.accentColor;
        } else {
          outCtx.fillStyle = p.accentColor;
        }
        outCtx.fillText(row, margin + 10 * scale, py + pillH * 0.5);
      });
      outCtx.restore();
    }

    if (p.showBarcode) {
      const bcW = Math.min(innerW * 0.28, 180 * scale);
      const bcH = 44 * scale;
      const bcX = width - margin - bcW;
      const bcY = height - margin - bcH;
      outCtx.fillStyle = p.accentColor;
      outCtx.fillRect(bcX, bcY, bcW, bcH);
      const bars = generateBarcodeBars(p.headline, 24, ctx.rng);
      const totalW = bars.reduce((a, b) => a + b.weight, 0);
      let cursor = bcX + 6 * scale;
      const barArea = bcW - 12 * scale;
      outCtx.fillStyle = '#06060A';
      for (const b of bars) {
        const bw = (b.weight / totalW) * barArea;
        if (b.filled) outCtx.fillRect(cursor, bcY + 6 * scale, Math.max(1, bw), bcH - 12 * scale);
        cursor += bw;
      }
    }

    // 9. CRT Scanlines
    if (p.scanlineOpacity > 0) {
      outCtx.save();
      outCtx.fillStyle = '#000000';
      outCtx.globalAlpha = (p.scanlineOpacity / 100) * 0.55;
      const step = Math.max(2, Math.round(4 * scale));
      for (let y = 0; y < height; y += step) {
        outCtx.fillRect(0, y, width, Math.max(1, step * 0.4));
      }
      outCtx.restore();
    }
  },
};
