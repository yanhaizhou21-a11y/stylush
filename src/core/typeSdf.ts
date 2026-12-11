export type StudioTypeFont =
  | 'Clash Grotesk'
  | 'Switzer'
  | 'IBM Plex Mono'
  | 'Inter'
  | 'JetBrains Mono';

export const STUDIO_FONT_OPTIONS: ReadonlyArray<{
  value: StudioTypeFont;
  label: string;
}> = [
  { value: 'Clash Grotesk', label: 'Clash' },
  { value: 'Switzer', label: 'Switzer' },
  { value: 'IBM Plex Mono', label: 'IBM Mono' },
  { value: 'Inter', label: 'Inter' },
  { value: 'JetBrains Mono', label: 'JB Mono' },
];

export function resolveStudioFontStack(
  fontFamily: string,
  weight: string | number,
  pxSize: number,
): string {
  const size = Math.max(8, pxSize);
  switch (fontFamily) {
    case 'Clash Grotesk':
      return `${weight} ${size}px "Clash Grotesk", "Switzer", system-ui, sans-serif`;
    case 'Switzer':
      return `${weight} ${size}px "Switzer", "Inter", system-ui, sans-serif`;
    case 'IBM Plex Mono':
      return `${weight} ${size}px "IBM Plex Mono", "JetBrains Mono", ui-monospace, monospace`;
    case 'JetBrains Mono':
      return `${weight} ${size}px "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace`;
    default:
      return `${weight} ${size}px "Inter", "Switzer", system-ui, sans-serif`;
  }
}

export function measureTrackedLineWidth(
  ctx: OffscreenCanvasRenderingContext2D,
  line: string,
  trackingPx: number,
): number {
  if (!line) return 0;
  if (Math.abs(trackingPx) < 0.01 || line.length <= 1) {
    return ctx.measureText(line).width;
  }
  const chars = Array.from(line);
  let total = 0;
  for (let i = 0; i < chars.length; i++) {
    total += ctx.measureText(chars[i]).width;
  }
  return total + trackingPx * (chars.length - 1);
}

export function drawTrackedTextLine(
  ctx: OffscreenCanvasRenderingContext2D,
  line: string,
  anchorX: number,
  y: number,
  trackingPx: number,
  align: 'left' | 'center' | 'right',
  mode: 'fill' | 'stroke',
): void {
  if (!line) return;
  const chars = Array.from(line);
  if (Math.abs(trackingPx) < 0.01 || chars.length <= 1) {
    ctx.save();
    ctx.textAlign = align;
    if (mode === 'stroke') ctx.strokeText(line, anchorX, y);
    else ctx.fillText(line, anchorX, y);
    ctx.restore();
    return;
  }

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + trackingPx * (chars.length - 1);

  let cursorX = anchorX;
  if (align === 'center') cursorX = anchorX - totalWidth * 0.5;
  else if (align === 'right') cursorX = anchorX - totalWidth;

  ctx.save();
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    if (mode === 'stroke') ctx.strokeText(chars[i], cursorX, y);
    else ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + trackingPx;
  }
  ctx.restore();
}

export function fitMultilineTextSize(
  ctx: OffscreenCanvasRenderingContext2D,
  lines: ReadonlyArray<string>,
  fontFamily: string,
  fontWeight: string | number,
  basePx: number,
  trackingPx: number,
  maxWidth: number,
): number {
  if (lines.length === 0 || maxWidth <= 0) return basePx;
  ctx.font = resolveStudioFontStack(fontFamily, fontWeight, basePx);
  let widest = 0;
  for (let i = 0; i < lines.length; i++) {
    const w = measureTrackedLineWidth(ctx, lines[i], trackingPx);
    if (w > widest) widest = w;
  }
  if (widest > maxWidth && widest > 0) {
    return Math.max(12, basePx * (maxWidth / widest));
  }
  return basePx;
}

const INF_DIST = 1e12;

/**
 * 1D Felzenszwalb & Huttenlocher squared Euclidean distance transform in O(n).
 */
function edt1D(
  f: Float32Array,
  d: Float32Array,
  v: Int32Array,
  z: Float32Array,
  n: number,
): void {
  let k = 0;
  v[0] = 0;
  z[0] = -INF_DIST;
  z[1] = INF_DIST;

  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (k > 0 && s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = INF_DIST;
  }

  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const dx = q - v[k];
    d[q] = dx * dx + f[v[k]];
  }
}

/**
 * Computes exact 2D Euclidean distance transform to the nearest `1` bit in `targetMask`.
 */
export function computeEuclideanDistance2D(
  targetMask: Uint8Array,
  width: number,
  height: number,
): Float32Array {
  const n = width * height;
  const grid = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    grid[i] = targetMask[i] ? 0 : INF_DIST;
  }

  const maxDim = Math.max(width, height);
  const f = new Float32Array(maxDim);
  const d = new Float32Array(maxDim);
  const v = new Int32Array(maxDim);
  const z = new Float32Array(maxDim + 1);

  // Columns
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) f[y] = grid[y * width + x];
    edt1D(f, d, v, z, height);
    for (let y = 0; y < height; y++) grid[y * width + x] = d[y];
  }

  // Rows
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) f[x] = grid[row + x];
    edt1D(f, d, v, z, width);
    for (let x = 0; x < width; x++) grid[row + x] = Math.sqrt(Math.max(0, d[x]));
  }

  return grid;
}

export interface TypeSdfOptions {
  width: number;
  height: number;
  text: string;
  fontFamily: string;
  fontWeight?: string | number;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
  align?: 'left' | 'center' | 'right';
  uppercase?: boolean;
  strokeOnly?: boolean;
  strokeWidth?: number;
  autoFit?: boolean;
  bevelRadiusPx?: number;
  spreadPx?: number;
}

interface TypeSdfCacheEntry {
  key: string;
  canvas: OffscreenCanvas;
}

let typeSdfCache: TypeSdfCacheEntry | null = null;

export function clearTypeSdfCache(): void {
  if (typeSdfCache) {
    typeSdfCache.canvas.width = 0;
    typeSdfCache.canvas.height = 0;
    typeSdfCache = null;
  }
}

/**
 * Builds a 2x-supersampled Euclidean SDF texture for crisp GPU type shaders:
 * - R: 2x supersampled anti-aliased glyph coverage [0..1]
 * - G: normalized interior bevel height [0 at boundary -> 1 at glyph spine]
 * - B: normalized exterior distance glow/shadow falloff [1 at boundary -> 0 at spread]
 * - A: signed distance field [0.5 at exact edge, >0.5 inside, <0.5 outside]
 */
export function buildSupersampledTypeSdf(opts: TypeSdfOptions): OffscreenCanvas {
  const {
    width,
    height,
    text,
    fontFamily,
    fontWeight = '800',
    fontSize,
    lineHeight,
    letterSpacing,
    align = 'center',
    uppercase = false,
    strokeOnly = false,
    strokeWidth = 2,
    autoFit = true,
    bevelRadiusPx = 12,
    spreadPx = 24,
  } = opts;

  const key = [
    width,
    height,
    text,
    fontFamily,
    fontWeight,
    fontSize,
    lineHeight,
    letterSpacing,
    align,
    uppercase ? 1 : 0,
    strokeOnly ? 1 : 0,
    strokeWidth,
    autoFit ? 1 : 0,
    bevelRadiusPx,
    spreadPx,
  ].join('|');

  if (typeSdfCache && typeSdfCache.key === key) {
    return typeSdfCache.canvas;
  }

  const lines = text
    .split('\n')
    .map((l) => (uppercase ? l.trim().toUpperCase() : l.trim()))
    .filter(Boolean);

  // Step 1: Render 2x supersampled coverage canvas (capped at 1600px max dim for speed)
  const hiScale = Math.min(2, 1600 / Math.max(1, width, height));
  const hiW = Math.max(16, Math.round(width * hiScale));
  const hiH = Math.max(16, Math.round(height * hiScale));
  const hiCanvas = new OffscreenCanvas(hiW, hiH);
  const hiCtx = hiCanvas.getContext('2d', { willReadFrequently: true });

  const outCanvas = new OffscreenCanvas(width, height);
  const outCtx = outCanvas.getContext('2d');
  if (!hiCtx || !outCtx) return outCanvas;

  if (lines.length === 0) {
    outCtx.clearRect(0, 0, width, height);
    typeSdfCache = { key, canvas: outCanvas };
    return outCanvas;
  }

  const baseScale = hiW / 900;
  let pxSize = Math.max(16, fontSize * baseScale);
  let trackingPx = letterSpacing * baseScale;

  if (autoFit) {
    const fitted = fitMultilineTextSize(
      hiCtx,
      lines,
      fontFamily,
      fontWeight,
      pxSize,
      trackingPx,
      hiW * 0.88,
    );
    if (fitted < pxSize) {
      trackingPx *= fitted / pxSize;
      pxSize = fitted;
    }
  }

  const lineH = pxSize * lineHeight;
  const startY = hiH * 0.5 - ((lines.length - 1) * lineH) * 0.5;
  const anchorX =
    align === 'left' ? hiW * 0.08 : align === 'right' ? hiW * 0.92 : hiW * 0.5;

  hiCtx.clearRect(0, 0, hiW, hiH);
  hiCtx.font = resolveStudioFontStack(fontFamily, fontWeight, pxSize);
  hiCtx.textBaseline = 'middle';

  if (strokeOnly) {
    hiCtx.strokeStyle = '#ffffff';
    hiCtx.lineWidth = Math.max(1.5, strokeWidth * baseScale);
    hiCtx.lineJoin = 'round';
    hiCtx.miterLimit = 2;
    for (let i = 0; i < lines.length; i++) {
      drawTrackedTextLine(
        hiCtx,
        lines[i],
        anchorX,
        startY + i * lineH,
        trackingPx,
        align,
        'stroke',
      );
    }
  } else {
    hiCtx.fillStyle = '#ffffff';
    for (let i = 0; i < lines.length; i++) {
      drawTrackedTextLine(
        hiCtx,
        lines[i],
        anchorX,
        startY + i * lineH,
        trackingPx,
        align,
        'fill',
      );
    }
  }

  // Step 2: Downsample crisp 2x coverage to target resolution
  const covCanvas = new OffscreenCanvas(width, height);
  const covCtx = covCanvas.getContext('2d', { willReadFrequently: true });
  if (!covCtx) return outCanvas;
  covCtx.imageSmoothingEnabled = true;
  covCtx.imageSmoothingQuality = 'high';
  covCtx.drawImage(hiCanvas, 0, 0, width, height);
  const covData = covCtx.getImageData(0, 0, width, height).data;

  // Step 3: Compute Euclidean SDF on working EDT grid (max dim 720 for <12ms latency)
  const edtScale = Math.min(1, 720 / Math.max(1, width, height));
  const ew = Math.max(16, Math.round(width * edtScale));
  const eh = Math.max(16, Math.round(height * edtScale));

  const edtCovCanvas = new OffscreenCanvas(ew, eh);
  const eCtx = edtCovCanvas.getContext('2d', { willReadFrequently: true });
  if (!eCtx) return outCanvas;
  eCtx.drawImage(hiCanvas, 0, 0, ew, eh);
  const eData = eCtx.getImageData(0, 0, ew, eh).data;

  const en = ew * eh;
  const fgMask = new Uint8Array(en);
  const bgMask = new Uint8Array(en);
  for (let i = 0; i < en; i++) {
    const inside = (eData[i * 4 + 3] ?? 0) >= 128;
    fgMask[i] = inside ? 1 : 0;
    bgMask[i] = inside ? 0 : 1;
  }

  const distToBg = computeEuclideanDistance2D(bgMask, ew, eh);
  const distToFg = computeEuclideanDistance2D(fgMask, ew, eh);

  const scaledFactor = ew / 900;
  const bevelMax = Math.max(1.5, bevelRadiusPx * scaledFactor);
  const spreadMax = Math.max(2.0, spreadPx * scaledFactor);

  // Step 4: Pack RGBA channels with bilinear lookup from EDT grid
  const packed = outCtx.createImageData(width, height);
  const dst = packed.data;

  const sampleBilinear = (arr: Float32Array, gx: number, gy: number): number => {
    const x0 = Math.max(0, Math.min(ew - 1, Math.floor(gx)));
    const y0 = Math.max(0, Math.min(eh - 1, Math.floor(gy)));
    const x1 = Math.min(ew - 1, x0 + 1);
    const y1 = Math.min(eh - 1, y0 + 1);
    const fx = gx - x0;
    const fy = gy - y0;
    const v00 = arr[y0 * ew + x0];
    const v10 = arr[y0 * ew + x1];
    const v01 = arr[y1 * ew + x0];
    const v11 = arr[y1 * ew + x1];
    return (v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy;
  };

  for (let y = 0; y < height; y++) {
    const gy = (y / Math.max(1, height - 1)) * (eh - 1);
    for (let x = 0; x < width; x++) {
      const gx = (x / Math.max(1, width - 1)) * (ew - 1);
      const pIdx = (y * width + x) * 4;
      const covByte = covData[pIdx + 3] ?? 0;

      const dIn = sampleBilinear(distToBg, gx, gy);
      const dOut = sampleBilinear(distToFg, gx, gy);

      // Signed distance normalized around 0.5
      const signed = (dIn - dOut) / spreadMax;
      const sdfNorm = Math.max(0, Math.min(1, 0.5 + signed * 0.5));
      const bevelNorm = Math.max(0, Math.min(1, dIn / bevelMax));
      const haloNorm = Math.max(0, Math.min(1, 1 - dOut / spreadMax));

      dst[pIdx] = covByte;
      dst[pIdx + 1] = Math.round(bevelNorm * 255);
      dst[pIdx + 2] = Math.round(haloNorm * 255);
      dst[pIdx + 3] = Math.round(sdfNorm * 255);
    }
  }

  outCtx.putImageData(packed, 0, 0);
  typeSdfCache = { key, canvas: outCanvas };
  return outCanvas;
}
