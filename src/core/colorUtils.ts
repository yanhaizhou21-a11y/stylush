export interface HsvColor {
  h: number;
  s: number;
  v: number;
}

/**
 * Normalizes a hex color string (#rgb, rgb, #rrggbb, rrggbb) to lowercase #rrggbb,
 * or returns null if invalid.
 */
export function normalizeHex(input: string): string | null {
  const trimmed = input.trim();
  const raw = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;

  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    const r = raw[0];
    const g = raw[1];
    const b = raw[2];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }

  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    return `#${raw}`.toLowerCase();
  }

  return null;
}

function hexToRgbUnit(hex: string): { r: number; g: number; b: number } | null {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;
  return { r, g, b };
}

/**
 * Converts a hex color string to HSV where h is 0..360, s is 0..100, v is 0..100.
 */
export function hexToHsv(hex: string): HsvColor {
  const rgb = hexToRgbUnit(hex);
  if (!rgb) return { h: 0, s: 0, v: 0 };

  const { r, g, b } = rgb;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === r) {
      h = ((g - b) / delta + (g < b ? 6 : 0)) * 60;
    } else if (max === g) {
      h = ((b - r) / delta + 2) * 60;
    } else {
      h = ((r - g) / delta + 4) * 60;
    }
  }

  const s = max === 0 ? 0 : (delta / max) * 100;
  const v = max * 100;

  return {
    h: Math.max(0, Math.min(360, h)),
    s: Math.max(0, Math.min(100, s)),
    v: Math.max(0, Math.min(100, v)),
  };
}

/**
 * Converts HSV (h: 0..360, s: 0..100, v: 0..100) to lowercase #rrggbb.
 */
export function hsvToHex(h: number, s: number, v: number): string {
  const hNorm = ((h % 360) + 360) % 360;
  const sNorm = Math.max(0, Math.min(100, s)) / 100;
  const vNorm = Math.max(0, Math.min(100, v)) / 100;

  const c = vNorm * sNorm;
  const x = c * (1 - Math.abs(((hNorm / 60) % 2) - 1));
  const m = vNorm - c;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hNorm < 60) {
    r1 = c;
    g1 = x;
  } else if (hNorm < 120) {
    r1 = x;
    g1 = c;
  } else if (hNorm < 180) {
    g1 = c;
    b1 = x;
  } else if (hNorm < 240) {
    g1 = x;
    b1 = c;
  } else if (hNorm < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  const toHex = (unit: number): string =>
    Math.max(0, Math.min(255, Math.round((unit + m) * 255)))
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`;
}

function linearizeChannel(channel: number): number {
  return channel <= 0.03928
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

/**
 * Converts a hex color string to [r, g, b] bytes (0..255).
 * Returns `fallback` when the string is not a valid hex color.
 */
export function hexToRgbBytes(
  hex: string,
  fallback: [number, number, number] = [0, 0, 0],
): [number, number, number] {
  const normalized = normalizeHex(hex);
  if (!normalized) return fallback;
  return [
    parseInt(normalized.slice(1, 3), 16),
    parseInt(normalized.slice(3, 5), 16),
    parseInt(normalized.slice(5, 7), 16),
  ];
}

/**
 * Computes WCAG 2.1 relative luminance [0..1] for a hex color.
 */
export function relativeLuminance(hex: string): number {
  const rgb = hexToRgbUnit(hex);
  if (!rgb) return 0;
  return (
    0.2126 * linearizeChannel(rgb.r) +
    0.7152 * linearizeChannel(rgb.g) +
    0.0722 * linearizeChannel(rgb.b)
  );
}

/**
 * Returns true if the hex color has WCAG relative luminance > 0.5.
 */
export function isLightColor(hex: string): boolean {
  return relativeLuminance(hex) > 0.5;
}
