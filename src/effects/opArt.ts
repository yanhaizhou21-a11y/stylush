import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';
import { pickContrastInk } from './swissGrid';

export type OpSurfaceMode = 'poster' | 'image-driven' | 'masked' | 'overlay';
export type OpPatternType =
  | 'riley-wave'
  | 'vasarely-sphere'
  | 'moire-rings'
  | 'checker-warp'
  | 'vortex-tunnel';
export type OpHeadlineFont = 'Switzer' | 'Clash Grotesk' | 'IBM Plex Mono';
export type OpHeadlinePosition = 'bottom-bar' | 'top-bar' | 'center-band';

export interface OpArtParams extends Record<string, unknown> {
  // Pattern & Mode
  surfaceMode: OpSurfaceMode;
  patternType: OpPatternType;
  imageInfluence: number;
  invertPattern: boolean;

  // Optical Geometry
  frequency: number;
  warpAmplitude: number;
  phaseShift: number;
  moireOffset: number;
  sphereRadius: number;

  // Ink & Vibration Palette
  inkPrimary: string;
  inkSecondary: string;
  useAccent: boolean;
  accentColor: string;
  strokeWeight: number;

  // Poster Framing
  margin: number;
  frameColor: string;
  showBorder: boolean;
  showCrosshairs: boolean;

  // Kinetic Typography
  showHeadline: boolean;
  headline: string;
  headlineFont: OpHeadlineFont;
  headlineSize: number;
  headlinePosition: OpHeadlinePosition;

  // Print Finish
  paperGrain: number;
}

export const OP_ART_DEFAULTS: OpArtParams = {
  surfaceMode: 'poster',
  patternType: 'riley-wave',
  imageInfluence: 55,
  invertPattern: false,

  frequency: 18,
  warpAmplitude: 45,
  phaseShift: 0,
  moireOffset: 24,
  sphereRadius: 36,

  inkPrimary: '#09090B',
  inkSecondary: '#F7F6F2',
  useAccent: false,
  accentColor: '#E11D48',
  strokeWeight: 50,

  margin: 32,
  frameColor: '#F7F6F2',
  showBorder: true,
  showCrosshairs: false,

  showHeadline: true,
  headline: 'OP ART // 65',
  headlineFont: 'Switzer',
  headlineSize: 48,
  headlinePosition: 'bottom-bar',

  paperGrain: 6,
};

export const OP_ART_SCHEMA: ParamSchema<OpArtParams> = {
  // Pattern & Mode
  surfaceMode: {
    type: 'segmented',
    group: 'Pattern & Mode',
    label: 'Surface Mode',
    options: [
      { value: 'poster', label: 'Poster' },
      { value: 'image-driven', label: 'Driven' },
      { value: 'masked', label: 'Masked' },
      { value: 'overlay', label: 'Overlay' },
    ],
  },
  patternType: {
    type: 'segmented',
    group: 'Pattern & Mode',
    label: 'Optical Field',
    options: [
      { value: 'riley-wave', label: 'Wave' },
      { value: 'vasarely-sphere', label: 'Sphere' },
      { value: 'moire-rings', label: 'Moire' },
      { value: 'checker-warp', label: 'Checker' },
      { value: 'vortex-tunnel', label: 'Tunnel' },
    ],
  },
  imageInfluence: {
    type: 'slider',
    group: 'Pattern & Mode',
    label: 'Image Warp',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
    visibleWhen: (p) => p.surfaceMode !== 'poster',
  },
  invertPattern: {
    type: 'toggle',
    group: 'Pattern & Mode',
    label: 'Invert Polarity',
  },

  // Optical Geometry
  frequency: {
    type: 'slider',
    group: 'Optical Geometry',
    label: 'Frequency',
    min: 4,
    max: 40,
    step: 2,
  },
  warpAmplitude: {
    type: 'slider',
    group: 'Optical Geometry',
    label: 'Distortion',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  phaseShift: {
    type: 'slider',
    group: 'Optical Geometry',
    label: 'Phase Angle',
    min: 0,
    max: 360,
    step: 15,
    unit: 'deg',
  },
  moireOffset: {
    type: 'slider',
    group: 'Optical Geometry',
    label: 'Moire Offset',
    min: 0,
    max: 80,
    step: 4,
    visibleWhen: (p) => p.patternType === 'moire-rings',
  },
  sphereRadius: {
    type: 'slider',
    group: 'Optical Geometry',
    label: 'Focal Radius',
    min: 20,
    max: 48,
    step: 2,
    unit: '%',
    visibleWhen: (p) => p.patternType === 'vasarely-sphere' || p.patternType === 'vortex-tunnel',
  },

  // Ink & Vibration Palette
  inkPrimary: {
    type: 'color',
    group: 'Ink & Vibration Palette',
    label: 'Primary Ink',
    swatches: [
      { value: '#09090B', label: 'CARBON' },
      { value: '#1D4ED8', label: 'KLEIN' },
      { value: '#14532D', label: 'PINE' },
      { value: '#4C1D95', label: 'VIOLET' },
    ],
  },
  inkSecondary: {
    type: 'color',
    group: 'Ink & Vibration Palette',
    label: 'Ground Ink',
    swatches: [
      { value: '#F7F6F2', label: 'CHALK' },
      { value: '#FACC15', label: 'YELLOW' },
      { value: '#FF4D00', label: 'ORANGE' },
      { value: '#38BDF8', label: 'CYAN' },
    ],
  },
  useAccent: {
    type: 'toggle',
    group: 'Ink & Vibration Palette',
    label: 'Accent Band',
  },
  accentColor: {
    type: 'color',
    group: 'Ink & Vibration Palette',
    label: 'Accent Color',
    swatches: [
      { value: '#E11D48', label: 'CRIMSON' },
      { value: '#38BDF8', label: 'CYAN' },
      { value: '#FACC15', label: 'YELLOW' },
    ],
    visibleWhen: (p) => Boolean(p.useAccent),
  },
  strokeWeight: {
    type: 'slider',
    group: 'Ink & Vibration Palette',
    label: 'Duty Cycle',
    min: 20,
    max: 80,
    step: 5,
    unit: '%',
  },

  // Poster Framing
  margin: {
    type: 'slider',
    group: 'Poster Framing',
    label: 'Outer Margin',
    min: 0,
    max: 80,
    step: 4,
    unit: 'px',
  },
  frameColor: {
    type: 'color',
    group: 'Poster Framing',
    label: 'Frame Stock',
    swatches: [
      { value: '#F7F6F2', label: 'ARCHIVAL' },
      { value: '#09090B', label: 'BLACK' },
      { value: '#EAE5D9', label: 'NEWSPRINT' },
    ],
    visibleWhen: (p) => Number(p.margin ?? 0) > 0,
  },
  showBorder: {
    type: 'toggle',
    group: 'Poster Framing',
    label: 'Crisp Inner Border',
  },
  showCrosshairs: {
    type: 'toggle',
    group: 'Poster Framing',
    label: 'Optical Crosshairs',
  },

  // Kinetic Typography
  showHeadline: {
    type: 'toggle',
    group: 'Kinetic Typography',
    label: 'Show Title Bar',
  },
  headline: {
    type: 'text',
    group: 'Kinetic Typography',
    label: 'Title Copy',
    multiline: false,
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineFont: {
    type: 'segmented',
    group: 'Kinetic Typography',
    label: 'Typeface',
    options: [
      { value: 'Switzer', label: 'Switzer' },
      { value: 'Clash Grotesk', label: 'Clash' },
      { value: 'IBM Plex Mono', label: 'Mono' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineSize: {
    type: 'slider',
    group: 'Kinetic Typography',
    label: 'Title Scale',
    min: 20,
    max: 120,
    step: 4,
    unit: 'px',
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlinePosition: {
    type: 'segmented',
    group: 'Kinetic Typography',
    label: 'Placement',
    options: [
      { value: 'bottom-bar', label: 'Bottom' },
      { value: 'top-bar', label: 'Top' },
      { value: 'center-band', label: 'Band' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },

  // Print Finish
  paperGrain: {
    type: 'slider',
    group: 'Print Finish',
    label: 'Paper Grain',
    min: 0,
    max: 30,
    step: 2,
    unit: '%',
  },
};

export const OP_ART_PRESETS: ReadonlyArray<EffectPreset<OpArtParams>> = [
  {
    id: 'riley-wave',
    label: 'Riley Wave',
    subtitle: 'Undulating Bridget Riley optical ribbons on archival stock',
    params: {
      surfaceMode: 'poster',
      patternType: 'riley-wave',
      frequency: 18,
      warpAmplitude: 45,
      phaseShift: 0,
      inkPrimary: '#09090B',
      inkSecondary: '#F7F6F2',
      useAccent: false,
      strokeWeight: 50,
      margin: 32,
      frameColor: '#F7F6F2',
      showHeadline: true,
      headline: 'OP ART // 65',
      headlinePosition: 'bottom-bar',
    },
  },
  {
    id: 'vasarely-sphere',
    label: 'Vasarely Sphere',
    subtitle: 'Bulging 3D spherical checker illusion with crimson accent',
    params: {
      surfaceMode: 'poster',
      patternType: 'vasarely-sphere',
      frequency: 16,
      warpAmplitude: 75,
      sphereRadius: 38,
      inkPrimary: '#09090B',
      inkSecondary: '#F7F6F2',
      useAccent: true,
      accentColor: '#E11D48',
      strokeWeight: 50,
      margin: 36,
      frameColor: '#09090B',
      showCrosshairs: true,
      headline: 'VEGA // ZETT',
      headlineFont: 'Clash Grotesk',
      headlinePosition: 'bottom-bar',
    },
  },
  {
    id: 'moire-interference',
    label: 'Moire Interference',
    subtitle: 'Dual offset concentric ring lattices creating kinetic beat waves',
    params: {
      surfaceMode: 'poster',
      patternType: 'moire-rings',
      frequency: 24,
      warpAmplitude: 30,
      moireOffset: 28,
      inkPrimary: '#1D4ED8',
      inkSecondary: '#FACC15',
      useAccent: false,
      strokeWeight: 50,
      margin: 28,
      frameColor: '#F7F6F2',
      showCrosshairs: true,
      headline: 'MOIRE FIELD',
      headlinePosition: 'top-bar',
    },
  },
  {
    id: 'checker-warp',
    label: 'Checker Warp',
    subtitle: 'Sinuous chessboard distortion with bold center typographic band',
    params: {
      surfaceMode: 'poster',
      patternType: 'checker-warp',
      frequency: 14,
      warpAmplitude: 60,
      phaseShift: 45,
      inkPrimary: '#09090B',
      inkSecondary: '#FF4D00',
      useAccent: true,
      accentColor: '#F7F6F2',
      strokeWeight: 50,
      margin: 24,
      frameColor: '#09090B',
      headline: 'KINETIC',
      headlineSize: 72,
      headlinePosition: 'center-band',
    },
  },
  {
    id: 'kinetic-tunnel',
    label: 'Kinetic Tunnel',
    subtitle: 'Spiraling optical vortex pulling toward focal horizon',
    params: {
      surfaceMode: 'poster',
      patternType: 'vortex-tunnel',
      frequency: 20,
      warpAmplitude: 65,
      sphereRadius: 32,
      inkPrimary: '#4C1D95',
      inkSecondary: '#38BDF8',
      useAccent: true,
      accentColor: '#FACC15',
      strokeWeight: 50,
      margin: 32,
      frameColor: '#09090B',
      headline: 'VORTEX 68',
      headlineFont: 'IBM Plex Mono',
      headlinePosition: 'bottom-bar',
    },
  },
  {
    id: 'photo-op-matrix',
    label: 'Photo Op Matrix',
    subtitle: 'Source image luminance physically modulates optical wave thickness',
    params: {
      surfaceMode: 'image-driven',
      patternType: 'riley-wave',
      imageInfluence: 75,
      frequency: 26,
      warpAmplitude: 55,
      inkPrimary: '#09090B',
      inkSecondary: '#F7F6F2',
      useAccent: false,
      strokeWeight: 50,
      margin: 28,
      frameColor: '#F7F6F2',
      headline: 'OPTICAL SCAN',
      headlinePosition: 'bottom-bar',
    },
  },
];

/**
 * Computes radial sphere-bulge displacement for Vasarely optical illusions.
 */
export function sampleRadialWarp(
  dx: number,
  dy: number,
  radius: number,
  strength: number,
): [number, number] {
  const dist = Math.hypot(dx, dy);
  if (dist >= radius || dist < 1e-5 || radius <= 0) {
    return [dx, dy];
  }
  const t = dist / radius;
  const bulge = Math.sin(t * Math.PI * 0.5);
  const factor = 1 - strength * 0.55 * (1 - bulge);
  return [dx * factor, dy * factor];
}

/**
 * Evaluates normalized optical pattern intensity in [0, 1] at (u, v) in [0, 1]^2.
 */
export function evaluateOpField(
  u: number,
  v: number,
  patternType: OpPatternType,
  frequency: number,
  warpAmp: number,
  phaseRad: number,
  moireOffsetNorm: number,
  sphereR: number,
  luma: number,
): number {
  const amp = warpAmp / 100;
  const dx = u - 0.5;
  const dy = v - 0.5;

  if (patternType === 'riley-wave') {
    const wave =
      Math.sin(v * Math.PI * 3.5 + phaseRad) * amp * 0.14 +
      Math.cos(v * Math.PI * 1.5 - phaseRad * 0.5) * amp * 0.06;
    const coord = (u + wave + (luma - 0.5) * amp * 0.12) * frequency;
    return coord - Math.floor(coord);
  }

  if (patternType === 'vasarely-sphere') {
    const [wx, wy] = sampleRadialWarp(dx, dy, sphereR, amp);
    const gx = (wx + 0.5) * frequency;
    const gy = (wy + 0.5) * frequency;
    const cell = (Math.floor(gx) + Math.floor(gy)) & 1;
    return cell === 0 ? 0.15 : 0.85;
  }

  if (patternType === 'moire-rings') {
    const d1 = Math.hypot(dx - moireOffsetNorm * 0.5, dy);
    const d2 = Math.hypot(dx + moireOffsetNorm * 0.5, dy);
    const r1 = Math.sin(d1 * frequency * Math.PI * 2 + phaseRad);
    const r2 = Math.sin(d2 * frequency * Math.PI * 2 - phaseRad);
    return r1 * r2 > 0 ? 0.9 : 0.1;
  }

  if (patternType === 'checker-warp') {
    const wx = u + Math.sin(v * Math.PI * 2.5 + phaseRad) * amp * 0.16;
    const wy = v + Math.cos(u * Math.PI * 2.5 - phaseRad) * amp * 0.16;
    const cell = (Math.floor(wx * frequency) + Math.floor(wy * frequency)) & 1;
    return cell === 0 ? 0.12 : 0.88;
  }

  // vortex-tunnel
  const dist = Math.max(0.015, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);
  const depth = (sphereR / dist) * (frequency * 0.18) + phaseRad;
  const sector = Math.floor(((angle + Math.PI) / (Math.PI * 2)) * Math.max(6, frequency));
  const ring = Math.floor(depth + amp * Math.sin(angle * 3));
  return ((sector + ring) & 1) === 0 ? 0.1 : 0.9;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [9, 9, 11];
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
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

export const opArtEffect: Effect<OpArtParams> = {
  id: 'opArt',
  name: 'Op Art',
  category: 'distort',
  params: OP_ART_SCHEMA,
  defaults: OP_ART_DEFAULTS,
  presets: OP_ART_PRESETS,
  render(ctx: EffectContext<OpArtParams>): void {
    const { width, height } = ctx.out;
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const p = ctx.params;
    const scale = width / 900;
    const margin = Math.max(0, Math.round(p.margin * scale));
    const innerW = Math.max(4, width - margin * 2);
    const innerH = Math.max(4, height - margin * 2);

    outCtx.clearRect(0, 0, width, height);

    // 1. Frame stock
    if (p.surfaceMode === 'overlay') {
      drawCoverImage(outCtx, ctx.source, 0, 0, width, height);
    } else {
      outCtx.fillStyle = p.frameColor;
      outCtx.fillRect(0, 0, width, height);
    }

    // 2. Sample source luminance if image-driven or masked
    let lumaBuf: Uint8ClampedArray | null = null;
    if (p.surfaceMode !== 'poster') {
      const sampleCanvas = new OffscreenCanvas(innerW, innerH);
      const sCtx = sampleCanvas.getContext('2d');
      if (sCtx) {
        drawCoverImage(sCtx, ctx.source, 0, 0, innerW, innerH);
        lumaBuf = sCtx.getImageData(0, 0, innerW, innerH).data;
      }
    }

    // 3. Render optical field into inner frame via ImageData
    const fieldCanvas = new OffscreenCanvas(innerW, innerH);
    const fCtx = fieldCanvas.getContext('2d');
    if (fCtx) {
      const imgData = fCtx.createImageData(innerW, innerH);
      const data = imgData.data;
      const [r1, g1, b1] = hexToRgb(p.inkPrimary);
      const [r2, g2, b2] = hexToRgb(p.inkSecondary);
      const [ra, ga, ba] = hexToRgb(p.accentColor);

      const phaseRad = (p.phaseShift * Math.PI) / 180;
      const moireNorm = (p.moireOffset / 100) * 0.28;
      const sphereR = p.sphereRadius / 100;
      const duty = p.strokeWeight / 100;
      const influence = p.surfaceMode === 'poster' ? 0 : p.imageInfluence / 100;

      for (let py = 0; py < innerH; py++) {
        const v = py / Math.max(1, innerH - 1);
        for (let px = 0; px < innerW; px++) {
          const u = px / Math.max(1, innerW - 1);
          const idx = (py * innerW + px) * 4;

          let luma = 0.5;
          if (lumaBuf) {
            luma =
              (0.299 * lumaBuf[idx] + 0.587 * lumaBuf[idx + 1] + 0.114 * lumaBuf[idx + 2]) / 255;
          }

          const fieldVal = evaluateOpField(
            u,
            v,
            p.patternType,
            p.frequency,
            p.warpAmplitude,
            phaseRad,
            moireNorm,
            sphereR,
            0.5 + (luma - 0.5) * influence * 1.5,
          );

          const threshold =
            p.surfaceMode === 'image-driven'
              ? Math.max(0.15, Math.min(0.85, duty + (0.5 - luma) * influence * 0.55))
              : duty;

          let on = fieldVal < threshold;
          if (p.invertPattern) on = !on;

          const inAccentBand =
            p.useAccent &&
            ((p.patternType === 'vasarely-sphere' && Math.hypot(u - 0.5, v - 0.5) < sphereR * 0.45) ||
              (p.patternType !== 'vasarely-sphere' && v > 0.42 && v < 0.58));

          if (p.surfaceMode === 'masked' && lumaBuf && luma < 0.42) {
            data[idx] = lumaBuf[idx];
            data[idx + 1] = lumaBuf[idx + 1];
            data[idx + 2] = lumaBuf[idx + 2];
            data[idx + 3] = 255;
          } else if (on) {
            data[idx] = inAccentBand && p.useAccent ? ra : r1;
            data[idx + 1] = inAccentBand && p.useAccent ? ga : g1;
            data[idx + 2] = inAccentBand && p.useAccent ? ba : b1;
            data[idx + 3] = p.surfaceMode === 'overlay' ? 185 : 255;
          } else {
            data[idx] = r2;
            data[idx + 1] = g2;
            data[idx + 2] = b2;
            data[idx + 3] = p.surfaceMode === 'overlay' ? 40 : 255;
          }
        }
      }

      fCtx.putImageData(imgData, 0, 0);
      outCtx.drawImage(fieldCanvas, margin, margin);
    }

    // 4. Inner Border & Optical Crosshairs
    if (p.showBorder && margin > 0) {
      outCtx.save();
      outCtx.strokeStyle = p.inkPrimary;
      outCtx.lineWidth = Math.max(1.5, 2.5 * scale);
      outCtx.strokeRect(margin, margin, innerW, innerH);
      outCtx.restore();
    }

    if (p.showCrosshairs) {
      outCtx.save();
      outCtx.strokeStyle = p.useAccent ? p.accentColor : p.inkPrimary;
      outCtx.lineWidth = Math.max(1.5, 2 * scale);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const arm = 24 * scale;
      outCtx.beginPath();
      outCtx.moveTo(cx - arm, cy);
      outCtx.lineTo(cx + arm, cy);
      outCtx.moveTo(cx, cy - arm);
      outCtx.lineTo(cx, cy + arm);
      outCtx.arc(cx, cy, arm * 0.65, 0, Math.PI * 2);
      outCtx.stroke();
      outCtx.restore();
    }

    // 5. Kinetic Title Bar
    if (p.showHeadline && p.headline.trim()) {
      outCtx.save();
      const fontStack =
        p.headlineFont === 'IBM Plex Mono'
          ? '"IBM Plex Mono", monospace'
          : `"${p.headlineFont}", "Switzer", system-ui, sans-serif`;
      const fontPx = Math.max(14, p.headlineSize * scale);
      outCtx.font = `700 ${fontPx}px ${fontStack}`;

      if (p.headlinePosition === 'center-band') {
        const bandH = fontPx * 1.45;
        const bandY = (height - bandH) * 0.5;
        outCtx.fillStyle = p.useAccent ? p.accentColor : p.inkSecondary;
        outCtx.fillRect(margin, bandY, innerW, bandH);
        outCtx.strokeStyle = p.inkPrimary;
        outCtx.lineWidth = Math.max(1.5, 2 * scale);
        outCtx.strokeRect(margin, bandY, innerW, bandH);
        outCtx.fillStyle = pickContrastInk(outCtx.fillStyle);
        outCtx.textAlign = 'center';
        outCtx.textBaseline = 'middle';
        outCtx.fillText(p.headline.trim().toUpperCase(), width * 0.5, height * 0.5);
      } else {
        const isTop = p.headlinePosition === 'top-bar';
        const barH = Math.max(fontPx * 1.25, margin);
        const barY = isTop ? 0 : height - barH;
        outCtx.fillStyle = p.frameColor;
        outCtx.fillRect(margin, barY, innerW, barH);
        outCtx.fillStyle = pickContrastInk(p.frameColor);
        outCtx.textAlign = 'left';
        outCtx.textBaseline = 'middle';
        outCtx.fillText(p.headline.trim().toUpperCase(), margin + 8 * scale, barY + barH * 0.5);
        outCtx.textAlign = 'right';
        outCtx.font = `600 ${Math.max(9, Math.round(11 * scale))}px "IBM Plex Mono", monospace`;
        outCtx.fillText(`${p.frequency}HZ // ${p.patternType.toUpperCase()}`, margin + innerW - 8 * scale, barY + barH * 0.5);
      }
      outCtx.restore();
    }

    // 6. Paper Grain
    if (p.paperGrain > 0) {
      outCtx.save();
      const count = Math.round(((width * height) / 900) * (p.paperGrain / 30) * 1.2);
      outCtx.fillStyle = pickContrastInk(p.frameColor);
      outCtx.globalAlpha = (p.paperGrain / 100) * 0.24;
      const dot = Math.max(1, scale);
      for (let i = 0; i < count; i++) {
        outCtx.fillRect(ctx.rng() * width, ctx.rng() * height, dot, dot);
      }
      outCtx.restore();
    }
  },
};
