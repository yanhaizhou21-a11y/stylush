import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { pickContrastInk } from './swissGrid';

export type ConstructivistSurfaceMode = 'poster' | 'photomontage' | 'duotone-collage' | 'overlay';
export type ConstructivistComposition = 'megaphone' | 'diagonal-wedge' | 'sunburst-axis' | 'tower';
export type ConstructivistPhotoMask = 'circle' | 'triangle' | 'diagonal-band' | 'diamond';
export type ConstructivistHeadlineFont = 'Clash Grotesk' | 'Switzer' | 'IBM Plex Mono';
export type ConstructivistBannerStyle = 'diagonal-bar' | 'wedge-beam' | 'stacked-raw';

export interface ConstructivistParams extends Record<string, unknown> {
  // Agitprop Surface
  surfaceMode: ConstructivistSurfaceMode;
  composition: ConstructivistComposition;
  paperColor: string;
  paperGrain: number;
  axisAngle: number;

  // Agitprop Ink Palette
  crimsonColor: string;
  inkColor: string;
  accentColor: string;
  useThirdInk: boolean;

  // Geometric Collage & Rays
  showSunburst: boolean;
  rayCount: number;
  shapeCount: number;
  photoMaskShape: ConstructivistPhotoMask;

  // Diagonal Banner Typography
  showHeadline: boolean;
  headline: string;
  headlineFont: ConstructivistHeadlineFont;
  headlineSize: number;
  bannerStyle: ConstructivistBannerStyle;

  // Slogan & Technical Marks
  showSlogan: boolean;
  sloganText: string;
  showArrows: boolean;
  showFrameRules: boolean;

  // Layout & Margin
  margin: number;
}

export const CONSTRUCTIVIST_DEFAULTS: ConstructivistParams = {
  surfaceMode: 'photomontage',
  composition: 'diagonal-wedge',
  paperColor: '#ECE3CE',
  paperGrain: 14,
  axisAngle: -20,

  crimsonColor: '#C81D11',
  inkColor: '#141413',
  accentColor: '#D99B26',
  useThirdInk: false,

  showSunburst: true,
  rayCount: 12,
  shapeCount: 4,
  photoMaskShape: 'circle',

  showHeadline: true,
  headline: 'BUILD\nTHE NEW',
  headlineFont: 'Clash Grotesk',
  headlineSize: 104,
  bannerStyle: 'diagonal-bar',

  showSlogan: true,
  sloganText: 'ART INTO PRODUCTION // 1924',
  showArrows: true,
  showFrameRules: true,

  margin: 32,
};

export const CONSTRUCTIVIST_SCHEMA: ParamSchema<ConstructivistParams> = {
  // Agitprop Surface
  surfaceMode: {
    type: 'segmented',
    group: 'Agitprop Surface',
    label: 'Surface Mode',
    options: [
      { value: 'poster', label: 'Poster' },
      { value: 'photomontage', label: 'Montage' },
      { value: 'duotone-collage', label: 'Duotone' },
      { value: 'overlay', label: 'Overlay' },
    ],
  },
  composition: {
    type: 'segmented',
    group: 'Agitprop Surface',
    label: 'Archetype',
    options: [
      { value: 'diagonal-wedge', label: 'Wedge' },
      { value: 'megaphone', label: 'Horn' },
      { value: 'sunburst-axis', label: 'Sunburst' },
      { value: 'tower', label: 'Tower' },
    ],
  },
  paperColor: {
    type: 'color',
    group: 'Agitprop Surface',
    label: 'Paper Stock',
    swatches: [
      { value: '#ECE3CE', label: 'AGING CREAM' },
      { value: '#F5F0E1', label: 'ARCHIVAL' },
      { value: '#D99B26', label: 'OCHRE' },
      { value: '#141413', label: 'CARBON' },
    ],
    visibleWhen: (p) => p.surfaceMode !== 'overlay',
  },
  paperGrain: {
    type: 'slider',
    group: 'Agitprop Surface',
    label: 'Print Grain',
    min: 0,
    max: 40,
    step: 2,
    unit: '%',
  },
  axisAngle: {
    type: 'slider',
    group: 'Agitprop Surface',
    label: 'Diagonal Axis',
    min: -45,
    max: 45,
    step: 5,
    unit: 'deg',
  },

  // Agitprop Ink Palette
  crimsonColor: {
    type: 'color',
    group: 'Agitprop Ink Palette',
    label: 'Revolution Red',
    swatches: [
      { value: '#C81D11', label: 'CRIMSON' },
      { value: '#E11D48', label: 'CARNATION' },
      { value: '#EA580C', label: 'VERMILION' },
      { value: '#1D4ED8', label: 'COBALT' },
    ],
  },
  inkColor: {
    type: 'color',
    group: 'Agitprop Ink Palette',
    label: 'Structure Ink',
    swatches: [
      { value: '#141413', label: 'SOOT BLACK' },
      { value: '#ECE3CE', label: 'CREAM' },
      { value: '#1E293B', label: 'SLATE' },
    ],
  },
  accentColor: {
    type: 'color',
    group: 'Agitprop Ink Palette',
    label: 'Third Ink',
    swatches: [
      { value: '#D99B26', label: 'OCHRE' },
      { value: '#38BDF8', label: 'BLUE' },
      { value: '#ECE3CE', label: 'PARCHMENT' },
    ],
    visibleWhen: (p) => Boolean(p.useThirdInk),
  },
  useThirdInk: {
    type: 'toggle',
    group: 'Agitprop Ink Palette',
    label: 'Enable Third Ink',
  },

  // Geometric Collage & Rays
  showSunburst: {
    type: 'toggle',
    group: 'Geometric Collage & Rays',
    label: 'Sunburst Rays',
  },
  rayCount: {
    type: 'slider',
    group: 'Geometric Collage & Rays',
    label: 'Ray Count',
    min: 4,
    max: 24,
    step: 2,
    visibleWhen: (p) => Boolean(p.showSunburst),
  },
  shapeCount: {
    type: 'slider',
    group: 'Geometric Collage & Rays',
    label: 'Collage Wedges',
    min: 1,
    max: 8,
    step: 1,
  },
  photoMaskShape: {
    type: 'segmented',
    group: 'Geometric Collage & Rays',
    label: 'Photo Cutout',
    options: [
      { value: 'circle', label: 'Circle' },
      { value: 'triangle', label: 'Wedge' },
      { value: 'diagonal-band', label: 'Slash' },
      { value: 'diamond', label: 'Diamond' },
    ],
    visibleWhen: (p) =>
      p.surfaceMode === 'photomontage' || p.surfaceMode === 'duotone-collage',
  },

  // Diagonal Banner Typography
  showHeadline: {
    type: 'toggle',
    group: 'Diagonal Banner Typography',
    label: 'Show Headline',
  },
  headline: {
    type: 'text',
    group: 'Diagonal Banner Typography',
    label: 'Banner Text',
    multiline: true,
    rows: 2,
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineFont: {
    type: 'segmented',
    group: 'Diagonal Banner Typography',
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
    group: 'Diagonal Banner Typography',
    label: 'Headline Scale',
    min: 44,
    max: 180,
    step: 4,
    unit: 'px',
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  bannerStyle: {
    type: 'segmented',
    group: 'Diagonal Banner Typography',
    label: 'Banner Form',
    options: [
      { value: 'diagonal-bar', label: 'Bar' },
      { value: 'wedge-beam', label: 'Beam' },
      { value: 'stacked-raw', label: 'Stacked' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },

  // Slogan & Technical Marks
  showSlogan: {
    type: 'toggle',
    group: 'Slogan & Technical Marks',
    label: 'Slogan Ribbon',
  },
  sloganText: {
    type: 'text',
    group: 'Slogan & Technical Marks',
    label: 'Slogan Copy',
    multiline: false,
    visibleWhen: (p) => Boolean(p.showSlogan),
  },
  showArrows: {
    type: 'toggle',
    group: 'Slogan & Technical Marks',
    label: 'Vector Arrows',
  },
  showFrameRules: {
    type: 'toggle',
    group: 'Slogan & Technical Marks',
    label: 'Heavy Frame Rules',
  },

  // Layout & Margin
  margin: {
    type: 'slider',
    group: 'Layout & Margin',
    label: 'Outer Margin',
    min: 12,
    max: 72,
    step: 4,
    unit: 'px',
  },
};

export const CONSTRUCTIVIST_PRESETS: ReadonlyArray<EffectPreset<ConstructivistParams>> = [
  {
    id: 'rodchenko-wedge',
    label: 'Rodchenko Wedge',
    subtitle: 'Crimson & black diagonal wedges with circular photomontage',
    params: {
      surfaceMode: 'photomontage',
      composition: 'diagonal-wedge',
      paperColor: '#ECE3CE',
      axisAngle: -20,
      crimsonColor: '#C81D11',
      inkColor: '#141413',
      showSunburst: true,
      rayCount: 12,
      photoMaskShape: 'circle',
      headline: 'BUILD\nTHE NEW',
      bannerStyle: 'diagonal-bar',
    },
  },
  {
    id: 'lissitzky-circle',
    label: 'Beat The Whites',
    subtitle: 'El Lissitzky red wedge piercing geometric circle on archival cream',
    params: {
      surfaceMode: 'poster',
      composition: 'diagonal-wedge',
      paperColor: '#F5F0E1',
      axisAngle: -25,
      crimsonColor: '#C81D11',
      inkColor: '#141413',
      showSunburst: false,
      shapeCount: 5,
      headline: 'RED WEDGE\n1919',
      bannerStyle: 'wedge-beam',
      showArrows: true,
    },
  },
  {
    id: 'megaphone-rays',
    label: 'Megaphone Rays',
    subtitle: 'Radiating sunburst megaphone beams with duotone photo collage',
    params: {
      surfaceMode: 'duotone-collage',
      composition: 'megaphone',
      paperColor: '#ECE3CE',
      axisAngle: -15,
      crimsonColor: '#C81D11',
      inkColor: '#141413',
      showSunburst: true,
      rayCount: 16,
      photoMaskShape: 'triangle',
      headline: 'BROADCAST\nSIGNAL',
      bannerStyle: 'wedge-beam',
    },
  },
  {
    id: 'bauhaus-tower',
    label: 'Bauhaus Tower',
    subtitle: 'Three-ink vertical architectural stack on soot black ground',
    params: {
      surfaceMode: 'photomontage',
      composition: 'tower',
      paperColor: '#141413',
      axisAngle: 0,
      crimsonColor: '#EA580C',
      inkColor: '#ECE3CE',
      accentColor: '#D99B26',
      useThirdInk: true,
      showSunburst: false,
      photoMaskShape: 'diamond',
      headline: 'CONSTRUCT\nTOWER 04',
      bannerStyle: 'stacked-raw',
    },
  },
  {
    id: 'ochre-manifesto',
    label: 'Ochre Manifesto',
    subtitle: 'Warm ochre poster stock with bold soot black propaganda bars',
    params: {
      surfaceMode: 'poster',
      composition: 'sunburst-axis',
      paperColor: '#D99B26',
      axisAngle: 15,
      crimsonColor: '#C81D11',
      inkColor: '#141413',
      showSunburst: true,
      rayCount: 10,
      headline: 'PRINT\nMANIFESTO',
      bannerStyle: 'diagonal-bar',
    },
  },
  {
    id: 'red-overlay',
    label: 'Red Overlay',
    subtitle: 'Full-bleed photography sliced by constructivist bars and arrows',
    params: {
      surfaceMode: 'overlay',
      composition: 'diagonal-wedge',
      axisAngle: -20,
      crimsonColor: '#C81D11',
      inkColor: '#141413',
      showSunburst: true,
      rayCount: 8,
      headline: 'ACTION\nFRAME',
      bannerStyle: 'diagonal-bar',
    },
  },
];

export interface SunburstRay {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ConstructivistShape {
  kind: 'triangle' | 'bar' | 'circle';
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  tone: 'crimson' | 'ink' | 'accent';
}

/**
 * Generates alternating sunburst ray triangles radiating from (cx, cy).
 */
export function generateSunburstRays(
  cx: number,
  cy: number,
  radius: number,
  rayCount: number,
  startAngleRad: number,
): SunburstRay[] {
  const safeCount = Math.max(4, Math.round(rayCount));
  const step = (Math.PI * 2) / safeCount;
  const rays: SunburstRay[] = [];
  for (let i = 0; i < safeCount; i += 2) {
    const a0 = startAngleRad + i * step;
    const a1 = a0 + step * 0.85;
    rays.push({
      x1: cx + Math.cos(a0) * radius,
      y1: cy + Math.sin(a0) * radius,
      x2: cx + Math.cos(a1) * radius,
      y2: cy + Math.sin(a1) * radius,
    });
  }
  return rays;
}

/**
 * Generates deterministic constructivist geometric shapes (triangles, bars, circles).
 */
export function generateConstructivistShapes(
  width: number,
  height: number,
  margin: number,
  count: number,
  composition: ConstructivistComposition,
  rng: () => number,
): ConstructivistShape[] {
  const safeCount = Math.max(0, Math.min(8, Math.round(count)));
  const innerW = Math.max(40, width - margin * 2);
  const innerH = Math.max(40, height - margin * 2);
  const tones: ReadonlyArray<ConstructivistShape['tone']> = ['crimson', 'ink', 'accent'];
  const kinds: ReadonlyArray<ConstructivistShape['kind']> =
    composition === 'tower'
      ? ['bar', 'circle', 'bar']
      : ['triangle', 'bar', 'circle'];

  const shapes: ConstructivistShape[] = [];
  for (let i = 0; i < safeCount; i++) {
    shapes.push({
      kind: kinds[i % kinds.length],
      x: margin + innerW * (0.12 + rng() * 0.72),
      y: margin + innerH * (0.15 + rng() * 0.7),
      w: innerW * (0.2 + rng() * 0.45),
      h: innerH * (0.08 + rng() * 0.24),
      angle: composition === 'tower' ? 0 : (rng() - 0.5) * 0.8,
      tone: tones[i % tones.length],
    });
  }
  return shapes;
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

function drawHighContrastPhoto(
  ctx: OffscreenCanvasRenderingContext2D,
  source: ImageBitmap,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  duotone: boolean,
  inkHex: string,
  crimsonHex: string,
  paperHex: string,
): void {
  const pw = Math.max(1, Math.round(dw));
  const ph = Math.max(1, Math.round(dh));
  const scratch = new OffscreenCanvas(pw, ph);
  const sCtx = scratch.getContext('2d');
  if (!sCtx) {
    drawCoverImage(ctx, source, dx, dy, dw, dh);
    return;
  }
  drawCoverImage(sCtx, source, 0, 0, pw, ph);
  const img = sCtx.getImageData(0, 0, pw, ph);
  const d = img.data;

  const parse = (hex: string): [number, number, number] => {
    const c = hex.replace('#', '');
    return [
      parseInt(c.slice(0, 2) || '14', 16),
      parseInt(c.slice(2, 4) || '14', 16),
      parseInt(c.slice(4, 6) || '13', 16),
    ];
  };
  const [ir, ig, ib] = parse(inkHex);
  const [cr, cg, cb] = parse(duotone ? crimsonHex : paperHex);

  for (let i = 0; i < d.length; i += 4) {
    const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
    const t = Math.max(0, Math.min(1, (lum - 0.15) * 1.45));
    d[i] = Math.round(ir + (cr - ir) * t);
    d[i + 1] = Math.round(ig + (cg - ig) * t);
    d[i + 2] = Math.round(ib + (cb - ib) * t);
  }
  sCtx.putImageData(img, 0, 0);
  ctx.drawImage(scratch, dx, dy, dw, dh);
}

export const constructivistEffect: Effect<ConstructivistParams> = {
  id: 'constructivist',
  name: 'Constructivist',
  category: 'overlay',
  params: CONSTRUCTIVIST_SCHEMA,
  defaults: CONSTRUCTIVIST_DEFAULTS,
  presets: CONSTRUCTIVIST_PRESETS,
  render(ctx: EffectContext<ConstructivistParams>): void {
    const { width, height } = ctx.out;
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const p = ctx.params;
    const scale = width / 900;
    const margin = Math.max(8, p.margin * scale);
    const innerW = Math.max(40, width - margin * 2);
    const innerH = Math.max(40, height - margin * 2);
    const axisRad = (p.axisAngle * Math.PI) / 180;

    outCtx.clearRect(0, 0, width, height);

    // 1. Base Ground or Full-Bleed Overlay
    if (p.surfaceMode === 'overlay') {
      drawHighContrastPhoto(
        outCtx,
        ctx.source,
        0,
        0,
        width,
        height,
        false,
        p.inkColor,
        p.crimsonColor,
        '#ECE3CE',
      );
    } else {
      outCtx.fillStyle = p.paperColor;
      outCtx.fillRect(0, 0, width, height);
    }

    // 2. Sunburst Rays
    const focalX = p.composition === 'megaphone' ? margin + innerW * 0.16 : width * 0.52;
    const focalY = p.composition === 'megaphone' ? height * 0.72 : height * 0.48;
    if (p.showSunburst) {
      const rays = generateSunburstRays(
        focalX,
        focalY,
        Math.hypot(width, height),
        p.rayCount,
        axisRad,
      );
      outCtx.save();
      outCtx.beginPath();
      outCtx.rect(margin, margin, innerW, innerH);
      outCtx.clip();
      outCtx.fillStyle = p.useThirdInk ? p.accentColor : p.crimsonColor;
      outCtx.globalAlpha = p.surfaceMode === 'overlay' ? 0.28 : 0.18;
      for (const ray of rays) {
        outCtx.beginPath();
        outCtx.moveTo(focalX, focalY);
        outCtx.lineTo(ray.x1, ray.y1);
        outCtx.lineTo(ray.x2, ray.y2);
        outCtx.closePath();
        outCtx.fill();
      }
      outCtx.restore();
    }

    // 3. Geometric Photomontage Mask
    if (p.surfaceMode === 'photomontage' || p.surfaceMode === 'duotone-collage') {
      const cx = width * 0.52;
      const cy = height * 0.48;
      const rad = Math.min(innerW, innerH) * 0.34;

      outCtx.save();
      outCtx.beginPath();
      if (p.photoMaskShape === 'circle') {
        outCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      } else if (p.photoMaskShape === 'triangle') {
        outCtx.moveTo(cx, cy - rad * 1.15);
        outCtx.lineTo(cx + rad * 1.1, cy + rad * 0.9);
        outCtx.lineTo(cx - rad * 1.1, cy + rad * 0.9);
        outCtx.closePath();
      } else if (p.photoMaskShape === 'diamond') {
        outCtx.moveTo(cx, cy - rad * 1.15);
        outCtx.lineTo(cx + rad * 1.05, cy);
        outCtx.lineTo(cx, cy + rad * 1.15);
        outCtx.lineTo(cx - rad * 1.05, cy);
        outCtx.closePath();
      } else {
        outCtx.translate(cx, cy);
        outCtx.rotate(axisRad);
        outCtx.rect(-innerW * 0.6, -rad * 0.65, innerW * 1.2, rad * 1.3);
      }
      outCtx.clip();
      drawHighContrastPhoto(
        outCtx,
        ctx.source,
        cx - rad * 1.3,
        cy - rad * 1.3,
        rad * 2.6,
        rad * 2.6,
        p.surfaceMode === 'duotone-collage',
        p.inkColor,
        p.crimsonColor,
        p.paperColor,
      );
      outCtx.restore();
    }

    // 4. Constructivist Geometric Wedges, Bars & Circles
    const shapes = generateConstructivistShapes(
      width,
      height,
      margin,
      p.shapeCount,
      p.composition,
      ctx.rng,
    );
    outCtx.save();
    for (const s of shapes) {
      outCtx.save();
      outCtx.translate(s.x, s.y);
      outCtx.rotate(s.angle + axisRad * 0.5);
      const fill =
        s.tone === 'crimson'
          ? p.crimsonColor
          : s.tone === 'accent' && p.useThirdInk
            ? p.accentColor
            : p.inkColor;
      outCtx.fillStyle = fill;
      outCtx.globalAlpha = p.surfaceMode === 'overlay' ? 0.88 : 0.94;

      if (s.kind === 'triangle') {
        outCtx.beginPath();
        outCtx.moveTo(-s.w * 0.5, s.h * 0.5);
        outCtx.lineTo(s.w * 0.5, 0);
        outCtx.lineTo(-s.w * 0.5, -s.h * 0.5);
        outCtx.closePath();
        outCtx.fill();
      } else if (s.kind === 'circle') {
        outCtx.beginPath();
        outCtx.arc(0, 0, Math.min(s.w, s.h) * 0.45, 0, Math.PI * 2);
        outCtx.fill();
      } else {
        outCtx.fillRect(-s.w * 0.5, -s.h * 0.28, s.w, s.h * 0.56);
      }
      outCtx.restore();
    }
    outCtx.restore();

    // 5. Vector Arrows
    if (p.showArrows) {
      outCtx.save();
      outCtx.translate(width * 0.72, height * 0.76);
      outCtx.rotate(axisRad);
      outCtx.fillStyle = p.crimsonColor;
      const len = 140 * scale;
      const shaftH = 18 * scale;
      outCtx.fillRect(-len * 0.6, -shaftH * 0.5, len * 0.7, shaftH);
      outCtx.beginPath();
      outCtx.moveTo(len * 0.1, -shaftH * 1.4);
      outCtx.lineTo(len * 0.55, 0);
      outCtx.lineTo(len * 0.1, shaftH * 1.4);
      outCtx.closePath();
      outCtx.fill();
      outCtx.restore();
    }

    // 6. Diagonal Banner Typography
    if (p.showHeadline && p.headline.trim()) {
      const lines = p.headline.split('\n').map((l) => l.trim()).filter(Boolean);
      if (lines.length > 0) {
        outCtx.save();
        const fontStack =
          p.headlineFont === 'IBM Plex Mono'
            ? '"IBM Plex Mono", monospace'
            : `"${p.headlineFont}", "Switzer", system-ui, sans-serif`;
        const fontPx = Math.max(22, p.headlineSize * scale);
        outCtx.font = `800 ${fontPx}px ${fontStack}`;

        const widest = Math.max(...lines.map((l) => outCtx.measureText(l).width));
        const fit = widest > innerW * 0.88 ? (innerW * 0.88) / widest : 1;
        const finalPx = fontPx * fit;
        outCtx.font = `800 ${finalPx}px ${fontStack}`;

        if (p.bannerStyle === 'diagonal-bar' || p.bannerStyle === 'wedge-beam') {
          outCtx.translate(width * 0.5, margin + innerH * 0.24);
          outCtx.rotate(axisRad * 0.65);
          outCtx.textAlign = 'center';
          outCtx.textBaseline = 'middle';

          lines.forEach((line, idx) => {
            const tw = outCtx.measureText(line).width + 36 * scale;
            const bh = finalPx * 1.08;
            const by = (idx - (lines.length - 1) * 0.5) * (bh + 8 * scale);
            const barFill = idx % 2 === 0 ? p.inkColor : p.crimsonColor;

            outCtx.fillStyle = barFill;
            if (p.bannerStyle === 'wedge-beam') {
              outCtx.beginPath();
              outCtx.moveTo(-tw * 0.55, by - bh * 0.5);
              outCtx.lineTo(tw * 0.55, by - bh * 0.36);
              outCtx.lineTo(tw * 0.5, by + bh * 0.5);
              outCtx.lineTo(-tw * 0.5, by + bh * 0.38);
              outCtx.closePath();
              outCtx.fill();
            } else {
              outCtx.fillRect(-tw * 0.5, by - bh * 0.5, tw, bh);
            }

            outCtx.fillStyle = pickContrastInk(barFill);
            outCtx.fillText(line, 0, by);
          });
        } else {
          outCtx.textAlign = 'left';
          outCtx.textBaseline = 'top';
          lines.forEach((line, idx) => {
            outCtx.fillStyle = idx % 2 === 0 ? p.inkColor : p.crimsonColor;
            outCtx.fillText(line, margin + 8 * scale, margin + 8 * scale + idx * finalPx * 0.92);
          });
        }
        outCtx.restore();
      }
    }

    // 7. Slogan Ribbon & Heavy Frame Rules
    if (p.showSlogan && p.sloganText.trim()) {
      outCtx.save();
      const sPx = Math.max(10, Math.round(13 * scale));
      const ribH = sPx * 2.1;
      const ribY = height - margin - ribH;
      outCtx.fillStyle = p.inkColor;
      outCtx.fillRect(margin, ribY, innerW, ribH);
      outCtx.fillStyle = pickContrastInk(p.inkColor);
      outCtx.font = `700 ${sPx}px "IBM Plex Mono", monospace`;
      outCtx.textAlign = 'center';
      outCtx.textBaseline = 'middle';
      outCtx.fillText(p.sloganText.trim().toUpperCase(), width * 0.5, ribY + ribH * 0.5);
      outCtx.restore();
    }

    if (p.showFrameRules) {
      outCtx.save();
      outCtx.strokeStyle = p.inkColor;
      outCtx.lineWidth = Math.max(2.5, 4 * scale);
      outCtx.strokeRect(margin, margin, innerW, innerH);
      outCtx.restore();
    }

    // 8. Archival Print Grain
    if (p.paperGrain > 0 && p.surfaceMode !== 'overlay') {
      outCtx.save();
      const count = Math.round(((width * height) / 800) * (p.paperGrain / 40) * 1.4);
      outCtx.fillStyle = pickContrastInk(p.paperColor);
      outCtx.globalAlpha = (p.paperGrain / 100) * 0.28;
      const dot = Math.max(1, scale);
      for (let i = 0; i < count; i++) {
        outCtx.fillRect(ctx.rng() * width, ctx.rng() * height, dot, dot);
      }
      outCtx.restore();
    }
  },
};
