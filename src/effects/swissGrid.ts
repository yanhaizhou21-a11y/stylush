import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';

export type SwissSurfaceMode = 'poster' | 'windowed' | 'overlay' | 'tinted';
export type SwissCompositionStyle = 'zurich' | 'bauhaus' | 'editorial' | 'constructivist';
export type SwissGridRhythm = 'uniform' | 'asymmetric' | 'golden' | 'subdivided';
export type SwissBlockShape = 'polyomino' | 'rect' | 'geometric';
export type SwissHeadlineFont = 'Switzer' | 'Clash Grotesk' | 'IBM Plex Mono';
export type SwissHeadlineWeight = '500' | '700' | '800' | '900';
export type SwissHeadlineAlign = 'left' | 'right' | 'split';
export type SwissHeadlineColorMode = 'accent' | 'ink' | 'paper';
export type SwissCopyPlacement = 'both' | 'blocks-only' | 'open-only';
export type SwissGuideStyle = 'hairline' | 'dashed' | 'crosshairs' | 'none';
export type SwissHeavyRule = 'none' | 'header' | 'frame' | 'cross';

export interface SwissGridParams extends Record<string, unknown> {
  // Composition & Surface
  surfaceMode: SwissSurfaceMode;
  compositionStyle: SwissCompositionStyle;
  paperColor: string;
  imageTintOpacity: number;
  paperGrain: number;

  // Modular Grid
  columns: number;
  rows: number;
  gridRhythm: SwissGridRhythm;
  margin: number;
  gutter: number;

  // Architectural Blocks
  blocks: number;
  blockShape: SwissBlockShape;
  blockOpacity: number;
  accentColor: string;
  useSecondaryAccent: boolean;
  secondaryColor: string;
  photoCells: number;

  // Display Headline
  showHeadline: boolean;
  headline: string;
  headlineFont: SwissHeadlineFont;
  headlineSize: number;
  headlineWeight: SwissHeadlineWeight;
  headlineAlign: SwissHeadlineAlign;
  headlineTracking: number;
  headlineColorMode: SwissHeadlineColorMode;

  // Editorial Copy & Colophon
  showBodyCopy: boolean;
  bodyCopy: string;
  bodySize: number;
  copyPlacement: SwissCopyPlacement;
  title: string;
  showCellIndices: boolean;

  // Guides, Rules & Marks
  guideStyle: SwissGuideStyle;
  guideColor: string;
  guideOpacity: number;
  heavyRule: SwissHeavyRule;
  showRegistration: boolean;
}

const DEFAULT_BODY_COPY = [
  'Objective clarity emerges from strict mathematical proportion, asymmetric balance, and disciplined negative space.',
  'Modular typography binds headline, margin, and color field into one unified architectural system.',
  'Form follows function across every column division, rhythmic gutter, and chromatic surface.',
  'Grid construction establishes visual rhythm while allowing decisive typographic emphasis.',
].join('\n\n');

export const SWISS_GRID_DEFAULTS: SwissGridParams = {
  surfaceMode: 'poster',
  compositionStyle: 'zurich',
  paperColor: '#F7F6F2',
  imageTintOpacity: 0,
  paperGrain: 8,

  columns: 5,
  rows: 7,
  gridRhythm: 'asymmetric',
  margin: 28,
  gutter: 8,

  blocks: 5,
  blockShape: 'polyomino',
  blockOpacity: 100,
  accentColor: '#C92420',
  useSecondaryAccent: false,
  secondaryColor: '#161618',
  photoCells: 2,

  showHeadline: true,
  headline: 'HELVETICA\nNEUE',
  headlineFont: 'Switzer',
  headlineSize: 112,
  headlineWeight: '700',
  headlineAlign: 'left',
  headlineTracking: -4,
  headlineColorMode: 'accent',

  showBodyCopy: true,
  bodyCopy: DEFAULT_BODY_COPY,
  bodySize: 13,
  copyPlacement: 'both',
  title: 'ZURICH 1957 // GRID 05',
  showCellIndices: false,

  guideStyle: 'hairline',
  guideColor: '#161618',
  guideOpacity: 0.15,
  heavyRule: 'none',
  showRegistration: false,
};

export const SWISS_GRID_SCHEMA: ParamSchema<SwissGridParams> = {
  // Composition & Surface
  surfaceMode: {
    type: 'segmented',
    group: 'Composition & Surface',
    label: 'Surface Mode',
    options: [
      { value: 'poster', label: 'Poster' },
      { value: 'windowed', label: 'Windowed' },
      { value: 'overlay', label: 'Overlay' },
      { value: 'tinted', label: 'Tinted' },
    ],
  },
  compositionStyle: {
    type: 'segmented',
    group: 'Composition & Surface',
    label: 'Layout Archetype',
    options: [
      { value: 'zurich', label: 'Zurich' },
      { value: 'bauhaus', label: 'Bauhaus' },
      { value: 'editorial', label: 'Editorial' },
      { value: 'constructivist', label: 'Construct' },
    ],
  },
  paperColor: {
    type: 'color',
    group: 'Composition & Surface',
    label: 'Stock Color',
    swatches: [
      { value: '#F7F6F2', label: 'ARCHIVAL' },
      { value: '#EAE5D9', label: 'NEWSPRINT' },
      { value: '#121214', label: 'CARBON' },
      { value: '#0C1B33', label: 'BLUEPRINT' },
    ],
    visibleWhen: (p) => p.surfaceMode !== 'overlay',
  },
  imageTintOpacity: {
    type: 'slider',
    group: 'Composition & Surface',
    label: 'Source Photo Bleed',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
    visibleWhen: (p) => p.surfaceMode === 'tinted' || p.surfaceMode === 'poster',
  },
  paperGrain: {
    type: 'slider',
    group: 'Composition & Surface',
    label: 'Paper Grain',
    min: 0,
    max: 40,
    step: 2,
    unit: '%',
  },

  // Modular Grid
  columns: {
    type: 'slider',
    group: 'Modular Grid',
    label: 'Columns',
    min: 2,
    max: 12,
    step: 1,
  },
  rows: {
    type: 'slider',
    group: 'Modular Grid',
    label: 'Rows',
    min: 2,
    max: 12,
    step: 1,
  },
  gridRhythm: {
    type: 'segmented',
    group: 'Modular Grid',
    label: 'Grid Rhythm',
    options: [
      { value: 'uniform', label: 'Uniform' },
      { value: 'asymmetric', label: 'Asym' },
      { value: 'golden', label: 'Golden' },
      { value: 'subdivided', label: 'Subdiv' },
    ],
  },
  margin: {
    type: 'slider',
    group: 'Modular Grid',
    label: 'Outer Margin',
    min: 0,
    max: 96,
    step: 4,
    unit: 'px',
  },
  gutter: {
    type: 'slider',
    group: 'Modular Grid',
    label: 'Module Gutter',
    min: 0,
    max: 24,
    step: 2,
    unit: 'px',
  },

  // Architectural Blocks
  blocks: {
    type: 'slider',
    group: 'Architectural Blocks',
    label: 'Color Modules',
    min: 0,
    max: 10,
    step: 1,
  },
  blockShape: {
    type: 'segmented',
    group: 'Architectural Blocks',
    label: 'Module Form',
    options: [
      { value: 'polyomino', label: 'Polyomino' },
      { value: 'rect', label: 'Rect' },
      { value: 'geometric', label: 'Bauhaus' },
    ],
    visibleWhen: (p) => Number(p.blocks ?? 0) > 0,
  },
  blockOpacity: {
    type: 'slider',
    group: 'Architectural Blocks',
    label: 'Module Opacity',
    min: 15,
    max: 100,
    step: 5,
    unit: '%',
    visibleWhen: (p) => Number(p.blocks ?? 0) > 0,
  },
  accentColor: {
    type: 'color',
    group: 'Architectural Blocks',
    label: 'Primary Ink',
    swatches: [
      { value: '#C92420', label: 'SWISS RED' },
      { value: '#1B4ED8', label: 'KLEIN BLUE' },
      { value: '#EAB308', label: 'OCHRE' },
      { value: '#161618', label: 'CARBON' },
      { value: '#E85D04', label: 'SIGNAL' },
      { value: '#0F766E', label: 'BASEL TEAL' },
    ],
  },
  useSecondaryAccent: {
    type: 'toggle',
    group: 'Architectural Blocks',
    label: 'Two-Ink Print',
    visibleWhen: (p) => Number(p.blocks ?? 0) > 0,
  },
  secondaryColor: {
    type: 'color',
    group: 'Architectural Blocks',
    label: 'Secondary Ink',
    swatches: [
      { value: '#161618', label: 'CARBON' },
      { value: '#EAB308', label: 'OCHRE' },
      { value: '#1B4ED8', label: 'COBALT' },
      { value: '#F7F6F2', label: 'CHALK' },
    ],
    visibleWhen: (p) => Number(p.blocks ?? 0) > 0 && Boolean(p.useSecondaryAccent),
  },
  photoCells: {
    type: 'slider',
    group: 'Architectural Blocks',
    label: 'Photo Windows',
    min: 0,
    max: 6,
    step: 1,
    visibleWhen: (p) => p.surfaceMode === 'windowed',
  },

  // Display Headline
  showHeadline: {
    type: 'toggle',
    group: 'Display Headline',
    label: 'Show Headline',
  },
  headline: {
    type: 'text',
    group: 'Display Headline',
    label: 'Headline Copy',
    multiline: true,
    rows: 2,
    placeholder: 'HELVETICA\nNEUE',
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineFont: {
    type: 'segmented',
    group: 'Display Headline',
    label: 'Typeface',
    options: [
      { value: 'Switzer', label: 'Switzer' },
      { value: 'Clash Grotesk', label: 'Clash' },
      { value: 'IBM Plex Mono', label: 'Plex Mono' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineSize: {
    type: 'slider',
    group: 'Display Headline',
    label: 'Headline Scale',
    min: 36,
    max: 180,
    step: 4,
    unit: 'px',
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineWeight: {
    type: 'segmented',
    group: 'Display Headline',
    label: 'Weight',
    options: [
      { value: '500', label: '500' },
      { value: '700', label: '700' },
      { value: '800', label: '800' },
      { value: '900', label: '900' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineAlign: {
    type: 'segmented',
    group: 'Display Headline',
    label: 'Alignment',
    options: [
      { value: 'left', label: 'Flush L' },
      { value: 'right', label: 'Flush R' },
      { value: 'split', label: 'Split' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineTracking: {
    type: 'slider',
    group: 'Display Headline',
    label: 'Tracking',
    min: -8,
    max: 20,
    step: 1,
    visibleWhen: (p) => Boolean(p.showHeadline),
  },
  headlineColorMode: {
    type: 'segmented',
    group: 'Display Headline',
    label: 'Headline Ink',
    options: [
      { value: 'accent', label: 'Accent' },
      { value: 'ink', label: 'Contrast' },
      { value: 'paper', label: 'Paper' },
    ],
    visibleWhen: (p) => Boolean(p.showHeadline),
  },

  // Editorial Copy & Colophon
  showBodyCopy: {
    type: 'toggle',
    group: 'Editorial Copy & Colophon',
    label: 'Editorial Copy',
  },
  bodyCopy: {
    type: 'text',
    group: 'Editorial Copy & Colophon',
    label: 'Body Paragraphs',
    multiline: true,
    rows: 4,
    placeholder: 'Separate paragraphs with blank lines',
    visibleWhen: (p) => Boolean(p.showBodyCopy),
  },
  bodySize: {
    type: 'slider',
    group: 'Editorial Copy & Colophon',
    label: 'Body Size',
    min: 9,
    max: 22,
    step: 1,
    unit: 'px',
    visibleWhen: (p) => Boolean(p.showBodyCopy),
  },
  copyPlacement: {
    type: 'segmented',
    group: 'Editorial Copy & Colophon',
    label: 'Copy Placement',
    options: [
      { value: 'both', label: 'Mixed' },
      { value: 'blocks-only', label: 'In Blocks' },
      { value: 'open-only', label: 'Open Grid' },
    ],
    visibleWhen: (p) => Boolean(p.showBodyCopy),
  },
  title: {
    type: 'text',
    group: 'Editorial Copy & Colophon',
    label: 'Colophon Index',
    multiline: false,
  },
  showCellIndices: {
    type: 'toggle',
    group: 'Editorial Copy & Colophon',
    label: 'Cell Indices',
  },

  // Guides, Rules & Marks
  guideStyle: {
    type: 'segmented',
    group: 'Guides, Rules & Marks',
    label: 'Guide Style',
    options: [
      { value: 'hairline', label: 'Hairline' },
      { value: 'dashed', label: 'Dashed' },
      { value: 'crosshairs', label: 'Cross' },
      { value: 'none', label: 'None' },
    ],
  },
  guideColor: {
    type: 'color',
    group: 'Guides, Rules & Marks',
    label: 'Guide Color',
    swatches: [
      { value: '#161618', label: 'INK' },
      { value: '#FAFAFA', label: 'WHITE' },
      { value: '#C92420', label: 'SWISS RED' },
      { value: '#38BDF8', label: 'BLUEPRINT' },
    ],
    visibleWhen: (p) => p.guideStyle !== 'none',
  },
  guideOpacity: {
    type: 'slider',
    group: 'Guides, Rules & Marks',
    label: 'Guide Opacity',
    min: 0.05,
    max: 0.9,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}%`,
    visibleWhen: (p) => p.guideStyle !== 'none',
  },
  heavyRule: {
    type: 'segmented',
    group: 'Guides, Rules & Marks',
    label: 'Heavy Rules',
    options: [
      { value: 'none', label: 'None' },
      { value: 'header', label: 'Header' },
      { value: 'frame', label: 'Frame' },
      { value: 'cross', label: 'Axis' },
    ],
  },
  showRegistration: {
    type: 'toggle',
    group: 'Guides, Rules & Marks',
    label: 'Registration Marks',
  },
};

export const SWISS_GRID_PRESETS: ReadonlyArray<EffectPreset<SwissGridParams>> = [
  {
    id: 'helvetica-zurich',
    label: 'Helvetica Zurich',
    subtitle: 'Archival white stock with Swiss red L-blocks and grotesque type',
    params: {
      surfaceMode: 'poster',
      compositionStyle: 'zurich',
      paperColor: '#F7F6F2',
      imageTintOpacity: 0,
      paperGrain: 8,
      columns: 5,
      rows: 7,
      gridRhythm: 'asymmetric',
      margin: 28,
      gutter: 8,
      blocks: 5,
      blockShape: 'polyomino',
      blockOpacity: 100,
      accentColor: '#C92420',
      useSecondaryAccent: false,
      showHeadline: true,
      headline: 'HELVETICA\nNEUE',
      headlineFont: 'Switzer',
      headlineSize: 112,
      headlineWeight: '700',
      headlineAlign: 'left',
      headlineTracking: -4,
      headlineColorMode: 'accent',
      showBodyCopy: true,
      copyPlacement: 'both',
      guideStyle: 'hairline',
      guideColor: '#161618',
      guideOpacity: 0.15,
      heavyRule: 'none',
      showRegistration: false,
      showCellIndices: false,
    },
  },
  {
    id: 'windowed-editorial',
    label: 'Windowed Editorial',
    subtitle: 'Source photography framed inside modular grid windows',
    params: {
      surfaceMode: 'windowed',
      compositionStyle: 'editorial',
      paperColor: '#EAE5D9',
      paperGrain: 10,
      columns: 6,
      rows: 8,
      gridRhythm: 'asymmetric',
      margin: 32,
      gutter: 10,
      blocks: 3,
      blockShape: 'polyomino',
      blockOpacity: 100,
      accentColor: '#161618',
      useSecondaryAccent: false,
      photoCells: 3,
      showHeadline: true,
      headline: 'EDITION\nISSUE 04',
      headlineFont: 'Clash Grotesk',
      headlineSize: 100,
      headlineWeight: '700',
      headlineAlign: 'left',
      headlineTracking: -3,
      headlineColorMode: 'ink',
      showBodyCopy: true,
      copyPlacement: 'both',
      guideStyle: 'hairline',
      guideColor: '#161618',
      guideOpacity: 0.25,
      heavyRule: 'header',
      showRegistration: true,
      showCellIndices: true,
    },
  },
  {
    id: 'bauhaus-dessau',
    label: 'Bauhaus Dessau',
    subtitle: 'Two-ink primary geometry with arcs and diagonals',
    params: {
      surfaceMode: 'poster',
      compositionStyle: 'bauhaus',
      paperColor: '#EAE5D9',
      imageTintOpacity: 0,
      paperGrain: 12,
      columns: 6,
      rows: 8,
      gridRhythm: 'uniform',
      margin: 36,
      gutter: 6,
      blocks: 6,
      blockShape: 'geometric',
      blockOpacity: 100,
      accentColor: '#C92420',
      useSecondaryAccent: true,
      secondaryColor: '#EAB308',
      showHeadline: true,
      headline: 'BAUHAUS\n1926',
      headlineFont: 'Clash Grotesk',
      headlineSize: 108,
      headlineWeight: '700',
      headlineAlign: 'split',
      headlineTracking: -2,
      headlineColorMode: 'ink',
      showBodyCopy: true,
      copyPlacement: 'open-only',
      guideStyle: 'hairline',
      guideColor: '#161618',
      guideOpacity: 0.2,
      heavyRule: 'frame',
      showRegistration: true,
      showCellIndices: false,
    },
  },
  {
    id: 'zurich-night',
    label: 'Zurich Night',
    subtitle: 'Carbon black stock with signal orange polyominoes',
    params: {
      surfaceMode: 'poster',
      compositionStyle: 'constructivist',
      paperColor: '#121214',
      imageTintOpacity: 0,
      paperGrain: 6,
      columns: 5,
      rows: 7,
      gridRhythm: 'asymmetric',
      margin: 32,
      gutter: 8,
      blocks: 5,
      blockShape: 'polyomino',
      blockOpacity: 100,
      accentColor: '#E85D04',
      useSecondaryAccent: false,
      showHeadline: true,
      headline: 'MODULAR\nSYSTEMS',
      headlineFont: 'Switzer',
      headlineSize: 104,
      headlineWeight: '800',
      headlineAlign: 'left',
      headlineTracking: -4,
      headlineColorMode: 'paper',
      showBodyCopy: true,
      copyPlacement: 'both',
      guideStyle: 'hairline',
      guideColor: '#FAFAFA',
      guideOpacity: 0.2,
      heavyRule: 'cross',
      showRegistration: true,
      showCellIndices: true,
    },
  },
  {
    id: 'photo-overlay-red',
    label: 'Photo Overlay',
    subtitle: 'Full-bleed photography under crisp Swiss red architecture',
    params: {
      surfaceMode: 'overlay',
      compositionStyle: 'zurich',
      paperGrain: 0,
      columns: 6,
      rows: 8,
      gridRhythm: 'uniform',
      margin: 36,
      gutter: 8,
      blocks: 4,
      blockShape: 'polyomino',
      blockOpacity: 75,
      accentColor: '#C92420',
      useSecondaryAccent: false,
      showHeadline: true,
      headline: 'TYPO\nGRAPHIE',
      headlineFont: 'Switzer',
      headlineSize: 96,
      headlineWeight: '800',
      headlineAlign: 'left',
      headlineTracking: -3,
      headlineColorMode: 'paper',
      showBodyCopy: true,
      copyPlacement: 'blocks-only',
      guideStyle: 'hairline',
      guideColor: '#FAFAFA',
      guideOpacity: 0.4,
      heavyRule: 'none',
      showRegistration: true,
      showCellIndices: false,
    },
  },
  {
    id: 'clean-blueprint',
    label: 'Clean Blueprint',
    subtitle: 'Technical dashed grid with crosshairs and mono indices',
    params: {
      surfaceMode: 'tinted',
      compositionStyle: 'editorial',
      paperColor: '#0C1B33',
      imageTintOpacity: 25,
      paperGrain: 4,
      columns: 8,
      rows: 10,
      gridRhythm: 'subdivided',
      margin: 40,
      gutter: 4,
      blocks: 0,
      accentColor: '#38BDF8',
      showHeadline: true,
      headline: 'SPEC // 08\nBLUEPRINT',
      headlineFont: 'IBM Plex Mono',
      headlineSize: 72,
      headlineWeight: '700',
      headlineAlign: 'left',
      headlineTracking: -2,
      headlineColorMode: 'paper',
      showBodyCopy: false,
      guideStyle: 'dashed',
      guideColor: '#38BDF8',
      guideOpacity: 0.55,
      heavyRule: 'frame',
      showRegistration: true,
      showCellIndices: true,
    },
  },
];

export interface GridTrack {
  pos: number;
  size: number;
}

export interface GridCellCoord {
  col: number;
  row: number;
}

export type GridModuleKind = 'polyomino' | 'rect' | 'arc' | 'circle' | 'diagonal';

export interface GridModule {
  id: number;
  kind: GridModuleKind;
  cells: GridCellCoord[];
  minCol: number;
  minRow: number;
  maxCol: number;
  maxRow: number;
  useSecondary: boolean;
  variant: number;
}

/**
 * Computes contiguous column or row tracks summing strictly to `totalSize`.
 */
export function computeGridTracks(
  count: number,
  totalSize: number,
  rhythm: SwissGridRhythm,
): GridTrack[] {
  const safeCount = Math.max(1, Math.round(count));
  const safeTotal = Math.max(1, totalSize);
  const asymPattern = [1.32, 1.16, 0.88, 0.92, 0.72];
  const weights: number[] = [];

  for (let i = 0; i < safeCount; i++) {
    switch (rhythm) {
      case 'asymmetric':
        weights.push(asymPattern[i % asymPattern.length] ?? 1);
        break;
      case 'golden':
        weights.push(i % 3 === 0 ? 1.618 : i % 3 === 1 ? 1.0 : 0.618);
        break;
      case 'subdivided':
        weights.push(i % 2 === 0 ? 1.25 : 0.75);
        break;
      case 'uniform':
      default:
        weights.push(1);
        break;
    }
  }

  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  const tracks: GridTrack[] = [];
  let cursor = 0;

  for (let i = 0; i < safeCount; i++) {
    const isLast = i === safeCount - 1;
    const size = isLast
      ? Math.max(1, safeTotal - cursor)
      : (weights[i] / totalWeight) * safeTotal;
    tracks.push({ pos: cursor, size });
    cursor += size;
  }

  return tracks;
}

/**
 * Picks high-contrast archival ink (`#161618` or `#F7F6F2`) for a hex background.
 */
export function pickContrastInk(hexBg: string): '#F7F6F2' | '#161618' {
  const cleaned = hexBg.trim().replace('#', '');
  const expanded =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) return '#161618';

  const r = parseInt(expanded.slice(0, 2), 16) / 255;
  const g = parseInt(expanded.slice(2, 4), 16) / 255;
  const b = parseInt(expanded.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.48 ? '#161618' : '#F7F6F2';
}

/**
 * Word-wraps a paragraph to fit `maxWidth`, capped at `maxLines`.
 */
export function wrapTextLines(
  text: string,
  maxWidth: number,
  measureWidth: (s: string) => number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0 || maxLines <= 0 || maxWidth <= 0) return [];

  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureWidth(candidate) <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length >= maxLines) {
        return lines;
      }
      current = word;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

const POLYOMINO_SHAPES: ReadonlyArray<ReadonlyArray<GridCellCoord>> = [
  // L-shape top-right elbow (3 cells)
  [
    { col: 0, row: 0 },
    { col: 1, row: 0 },
    { col: 1, row: 1 },
  ],
  // L-shape inverted bottom-right (4 cells)
  [
    { col: 0, row: 0 },
    { col: 1, row: 0 },
    { col: 1, row: 1 },
    { col: 0, row: 1 },
  ],
  // Tall right-arm L (4 cells)
  [
    { col: 0, row: 0 },
    { col: 1, row: 0 },
    { col: 0, row: 1 },
    { col: 0, row: 2 },
  ],
  // Lower-right L hook (4 cells)
  [
    { col: 1, row: 0 },
    { col: 1, row: 1 },
    { col: 0, row: 1 },
    { col: 0, row: 2 },
  ],
  // Wide L bar (4 cells)
  [
    { col: 0, row: 0 },
    { col: 1, row: 0 },
    { col: 2, row: 0 },
    { col: 0, row: 1 },
  ],
  // Tall column (1x2)
  [
    { col: 0, row: 0 },
    { col: 0, row: 1 },
  ],
  // Wide bar (2x1)
  [
    { col: 0, row: 0 },
    { col: 1, row: 0 },
  ],
  // Single square (1x1)
  [{ col: 0, row: 0 }],
];

const RECT_SHAPES: ReadonlyArray<ReadonlyArray<GridCellCoord>> = [
  [
    { col: 0, row: 0 },
    { col: 1, row: 0 },
    { col: 0, row: 1 },
    { col: 1, row: 1 },
  ],
  [
    { col: 0, row: 0 },
    { col: 0, row: 1 },
  ],
  [
    { col: 0, row: 0 },
    { col: 1, row: 0 },
  ],
  [{ col: 0, row: 0 }],
];

function computeBounds(cells: ReadonlyArray<GridCellCoord>): {
  minCol: number;
  minRow: number;
  maxCol: number;
  maxRow: number;
} {
  let minCol = Infinity;
  let minRow = Infinity;
  let maxCol = -Infinity;
  let maxRow = -Infinity;
  for (const c of cells) {
    if (c.col < minCol) minCol = c.col;
    if (c.row < minRow) minRow = c.row;
    if (c.col > maxCol) maxCol = c.col;
    if (c.row > maxRow) maxRow = c.row;
  }
  return { minCol, minRow, maxCol, maxRow };
}

function makeOccupancyGrid(cols: number, rows: number, reservedTopRows: number): boolean[][] {
  const grid: boolean[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowArr: boolean[] = [];
    for (let c = 0; c < cols; c++) {
      rowArr.push(r < reservedTopRows);
    }
    grid.push(rowArr);
  }
  return grid;
}

function canPlaceTemplate(
  occupied: ReadonlyArray<ReadonlyArray<boolean>>,
  cols: number,
  rows: number,
  baseCol: number,
  baseRow: number,
  template: ReadonlyArray<GridCellCoord>,
): boolean {
  for (const off of template) {
    const c = baseCol + off.col;
    const r = baseRow + off.row;
    if (c < 0 || c >= cols || r < 0 || r >= rows) return false;
    if (occupied[r][c]) return false;
  }
  return true;
}

/**
 * Generates deterministic, non-overlapping modular blocks and polyominoes.
 */
export function generatePolyominoModules(
  cols: number,
  rows: number,
  count: number,
  shape: SwissBlockShape,
  reservedTopRows: number,
  compositionStyle: SwissCompositionStyle,
  useSecondary: boolean,
  rng: () => number,
  preOccupied?: boolean[][],
): GridModule[] {
  const safeCols = Math.max(1, Math.round(cols));
  const safeRows = Math.max(1, Math.round(rows));
  const safeReserved = Math.min(Math.max(0, reservedTopRows), Math.max(0, safeRows - 1));
  const occupied = preOccupied ?? makeOccupancyGrid(safeCols, safeRows, safeReserved);

  const modules: GridModule[] = [];
  const templates = shape === 'polyomino' ? POLYOMINO_SHAPES : RECT_SHAPES;
  const geoKinds: ReadonlyArray<GridModuleKind> = ['arc', 'circle', 'diagonal', 'rect'];

  for (let i = 0; i < count; i++) {
    const freeCells: GridCellCoord[] = [];
    for (let r = safeReserved; r < safeRows; r++) {
      for (let c = 0; c < safeCols; c++) {
        if (!occupied[r][c]) freeCells.push({ col: c, row: r });
      }
    }
    if (freeCells.length === 0) break;

    let placedCells: GridCellCoord[] | null = null;

    // Prefer right/lower bias in Zurich mode to leave asymmetric top-left negative space
    const biasTries = compositionStyle === 'zurich' ? 14 : 10;
    for (let attempt = 0; attempt < biasTries; attempt++) {
      let anchorIdx = Math.floor(rng() * freeCells.length);
      if (compositionStyle === 'zurich' && attempt < 6) {
        const rightHalf = freeCells.filter(
          (fc) => fc.col >= Math.floor(safeCols / 2) || fc.row >= Math.floor(safeRows * 0.65),
        );
        if (rightHalf.length > 0) {
          const picked = rightHalf[Math.floor(rng() * rightHalf.length)];
          anchorIdx = freeCells.indexOf(picked);
        }
      }
      const anchor = freeCells[Math.max(0, anchorIdx)];
      const tIdx = Math.floor(rng() * Math.max(1, templates.length - 1));
      const tmpl = templates[tIdx];
      if (canPlaceTemplate(occupied, safeCols, safeRows, anchor.col, anchor.row, tmpl)) {
        placedCells = tmpl.map((o) => ({ col: anchor.col + o.col, row: anchor.row + o.row }));
        break;
      }
    }

    // Fallback to any single free cell
    if (!placedCells) {
      const fallback = freeCells[Math.floor(rng() * freeCells.length)];
      placedCells = [fallback];
    }

    for (const cell of placedCells) {
      occupied[cell.row][cell.col] = true;
    }

    const bounds = computeBounds(placedCells);
    let kind: GridModuleKind = 'rect';
    if (shape === 'polyomino') {
      kind = placedCells.length > 1 ? 'polyomino' : 'rect';
    } else if (shape === 'geometric') {
      kind = geoKinds[Math.floor(rng() * geoKinds.length)];
    }

    modules.push({
      id: i,
      kind,
      cells: placedCells,
      ...bounds,
      useSecondary: useSecondary && (i % 2 === 1 || rng() > 0.65),
      variant: Math.floor(rng() * 4),
    });
  }

  return modules;
}

interface DirectedEdge {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  used: boolean;
}

/**
 * Traces the outer rectilinear boundary of a 4-connected cell set and insets by `halfGutter`.
 */
function buildInsetPolyominoPath(
  ctx: OffscreenCanvasRenderingContext2D,
  cells: ReadonlyArray<GridCellCoord>,
  colTracks: ReadonlyArray<GridTrack>,
  rowTracks: ReadonlyArray<GridTrack>,
  originX: number,
  originY: number,
  halfGutter: number,
): void {
  const cellSet = new Set(cells.map((c) => `${c.col},${c.row}`));
  const edges: DirectedEdge[] = [];

  for (const { col, row } of cells) {
    if (!cellSet.has(`${col},${row - 1}`)) {
      edges.push({ x1: col, y1: row, x2: col + 1, y2: row, used: false });
    }
    if (!cellSet.has(`${col + 1},${row}`)) {
      edges.push({ x1: col + 1, y1: row, x2: col + 1, y2: row + 1, used: false });
    }
    if (!cellSet.has(`${col},${row + 1}`)) {
      edges.push({ x1: col + 1, y1: row + 1, x2: col, y2: row + 1, used: false });
    }
    if (!cellSet.has(`${col - 1},${row}`)) {
      edges.push({ x1: col, y1: row + 1, x2: col, y2: row, used: false });
    }
  }

  const colEdgeX = (c: number): number => {
    if (c <= 0) return originX;
    if (c >= colTracks.length) {
      const last = colTracks[colTracks.length - 1];
      return originX + last.pos + last.size;
    }
    return originX + colTracks[c].pos;
  };

  const rowEdgeY = (r: number): number => {
    if (r <= 0) return originY;
    if (r >= rowTracks.length) {
      const last = rowTracks[rowTracks.length - 1];
      return originY + last.pos + last.size;
    }
    return originY + rowTracks[r].pos;
  };

  ctx.beginPath();

  for (let startIdx = 0; startIdx < edges.length; startIdx++) {
    if (edges[startIdx].used) continue;

    const loop: DirectedEdge[] = [];
    let current = edges[startIdx];
    let guard = 0;

    while (guard < edges.length + 2) {
      guard++;
      current.used = true;
      loop.push(current);

      const next = edges.find(
        (e) => !e.used && e.x1 === current.x2 && e.y1 === current.y2,
      );
      if (!next) break;
      current = next;
    }

    if (loop.length < 4) continue;

    for (let i = 0; i < loop.length; i++) {
      const prev = loop[(i - 1 + loop.length) % loop.length];
      const curr = loop[i];

      const dx1 = Math.sign(prev.x2 - prev.x1);
      const dy1 = Math.sign(prev.y2 - prev.y1);
      const dx2 = Math.sign(curr.x2 - curr.x1);
      const dy2 = Math.sign(curr.y2 - curr.y1);

      // Clockwise inward normals: (-dy, dx)
      const n1x = -dy1;
      const n1y = dx1;
      const n2x = -dy2;
      const n2y = dx2;

      const ox = dx1 === dx2 && dy1 === dy2 ? n1x * halfGutter : (n1x + n2x) * halfGutter;
      const oy = dx1 === dx2 && dy1 === dy2 ? n1y * halfGutter : (n1y + n2y) * halfGutter;

      const px = colEdgeX(curr.x1) + ox;
      const py = rowEdgeY(curr.y1) + oy;

      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
  }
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

function measureTrackedText(
  ctx: OffscreenCanvasRenderingContext2D,
  text: string,
  trackingPx: number,
): number {
  if (!text) return 0;
  if (Math.abs(trackingPx) < 0.01) {
    return ctx.measureText(text).width;
  }
  let total = 0;
  for (let i = 0; i < text.length; i++) {
    total += ctx.measureText(text[i]).width;
    if (i < text.length - 1) total += trackingPx;
  }
  return total;
}

function drawTrackedText(
  ctx: OffscreenCanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  trackingPx: number,
  align: 'left' | 'right',
): void {
  if (!text) return;
  if (Math.abs(trackingPx) < 0.01) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }

  const totalW = measureTrackedText(ctx, text, trackingPx);
  let cursorX = align === 'right' ? x - totalW : x;
  ctx.textAlign = 'left';

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + trackingPx;
  }
}

function findLargestCellRect(
  cells: ReadonlyArray<GridCellCoord>,
): { col: number; row: number; spanC: number; spanR: number } {
  if (cells.length === 0) return { col: 0, row: 0, spanC: 1, spanR: 1 };
  const set = new Set(cells.map((c) => `${c.col},${c.row}`));
  let best = { col: cells[0].col, row: cells[0].row, spanC: 1, spanR: 1 };
  let bestArea = 1;

  for (const start of cells) {
    let maxW = 1;
    while (set.has(`${start.col + maxW},${start.row}`)) maxW++;

    for (let w = 1; w <= maxW; w++) {
      let h = 1;
      let valid = true;
      while (valid) {
        for (let dc = 0; dc < w; dc++) {
          if (!set.has(`${start.col + dc},${start.row + h}`)) {
            valid = false;
            break;
          }
        }
        if (valid) h++;
      }
      if (w * h > bestArea) {
        bestArea = w * h;
        best = { col: start.col, row: start.row, spanC: w, spanR: h };
      }
    }
  }
  return best;
}

export const swissGridEffect: Effect<SwissGridParams> = {
  id: 'swissGrid',
  name: 'Swiss Grid',
  category: 'overlay',
  params: SWISS_GRID_SCHEMA,
  defaults: SWISS_GRID_DEFAULTS,
  presets: SWISS_GRID_PRESETS,
  render(ctx: EffectContext<SwissGridParams>): void {
    const { width, height } = ctx.out;
    const outCtx = ctx.out.getContext('2d');
    if (!outCtx) return;

    const p = ctx.params;
    const scale = width / 900;
    const margin = Math.max(0, p.margin * scale);
    const halfGutter = Math.max(0, (p.gutter * scale) / 2);
    const cols = Math.max(2, Math.round(p.columns));
    const rows = Math.max(2, Math.round(p.rows));
    const innerW = Math.max(1, width - margin * 2);
    const innerH = Math.max(1, height - margin * 2);

    const colTracks = computeGridTracks(cols, innerW, p.gridRhythm);
    const rowTracks = computeGridTracks(rows, innerH, p.gridRhythm);

    outCtx.clearRect(0, 0, width, height);

    // 1. Surface / Background
    if (p.surfaceMode === 'overlay') {
      drawCoverImage(outCtx, ctx.source, 0, 0, width, height);
    } else if (p.surfaceMode === 'tinted') {
      drawCoverImage(outCtx, ctx.source, 0, 0, width, height);
      outCtx.save();
      outCtx.fillStyle = p.paperColor;
      const veilAlpha = Math.max(0.22, Math.min(0.94, 1 - p.imageTintOpacity / 100));
      outCtx.globalAlpha = veilAlpha;
      outCtx.fillRect(0, 0, width, height);
      outCtx.restore();
    } else {
      outCtx.fillStyle = p.paperColor;
      outCtx.fillRect(0, 0, width, height);
      if (p.surfaceMode === 'poster' && p.imageTintOpacity > 0) {
        outCtx.save();
        outCtx.globalAlpha = (p.imageTintOpacity / 100) * 0.45;
        drawCoverImage(outCtx, ctx.source, 0, 0, width, height);
        outCtx.restore();
      }
    }

    // Reserve top rows for headline so architectural blocks frame cleanly below
    const headlineLines = p.showHeadline
      ? p.headline
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
      : [];
    const reservedTopRows =
      headlineLines.length > 0 ? Math.min(Math.max(1, headlineLines.length), Math.max(1, rows - 2)) : 0;

    const occupied = makeOccupancyGrid(cols, rows, reservedTopRows);

    // 2. Grid Guides (drawn cleanly beneath blocks in poster/windowed modes)
    if (p.guideStyle !== 'none') {
      outCtx.save();
      outCtx.strokeStyle = p.guideColor;
      outCtx.globalAlpha = p.guideOpacity;
      outCtx.lineWidth = Math.max(1, scale);

      if (p.guideStyle === 'dashed') {
        outCtx.setLineDash([4 * scale, 4 * scale]);
      }

      if (p.guideStyle === 'hairline' || p.guideStyle === 'dashed') {
        outCtx.strokeRect(margin, margin, innerW, innerH);
        for (let c = 1; c < cols; c++) {
          const x = margin + colTracks[c].pos;
          outCtx.beginPath();
          outCtx.moveTo(x, margin);
          outCtx.lineTo(x, margin + innerH);
          outCtx.stroke();
        }
        for (let r = 1; r < rows; r++) {
          const y = margin + rowTracks[r].pos;
          outCtx.beginPath();
          outCtx.moveTo(margin, y);
          outCtx.lineTo(margin + innerW, y);
          outCtx.stroke();
        }

        if (p.gridRhythm === 'subdivided' && p.guideStyle === 'hairline') {
          outCtx.globalAlpha = p.guideOpacity * 0.45;
          for (let c = 0; c < cols; c++) {
            const mx = margin + colTracks[c].pos + colTracks[c].size * 0.5;
            outCtx.beginPath();
            outCtx.moveTo(mx, margin);
            outCtx.lineTo(mx, margin + innerH);
            outCtx.stroke();
          }
        }
      } else if (p.guideStyle === 'crosshairs') {
        const tick = 5 * scale;
        for (let c = 0; c <= cols; c++) {
          const x = c === cols ? margin + innerW : margin + colTracks[c].pos;
          for (let r = 0; r <= rows; r++) {
            const y = r === rows ? margin + innerH : margin + rowTracks[r].pos;
            outCtx.beginPath();
            outCtx.moveTo(x - tick, y);
            outCtx.lineTo(x + tick, y);
            outCtx.moveTo(x, y - tick);
            outCtx.lineTo(x, y + tick);
            outCtx.stroke();
          }
        }
      }
      outCtx.restore();
    }

    // 3. Photo Windows (in windowed mode)
    const photoWindows: GridModule[] = [];
    if (p.surfaceMode === 'windowed' && p.photoCells > 0) {
      const windows = generatePolyominoModules(
        cols,
        rows,
        p.photoCells,
        'rect',
        reservedTopRows,
        p.compositionStyle,
        false,
        ctx.rng,
        occupied,
      );
      for (const win of windows) {
        photoWindows.push(win);
        const x = margin + colTracks[win.minCol].pos + halfGutter;
        const y = margin + rowTracks[win.minRow].pos + halfGutter;
        const endCol = colTracks[win.maxCol];
        const endRow = rowTracks[win.maxRow];
        const w = Math.max(1, margin + endCol.pos + endCol.size - halfGutter - x);
        const h = Math.max(1, margin + endRow.pos + endRow.size - halfGutter - y);

        outCtx.save();
        outCtx.beginPath();
        outCtx.rect(x, y, w, h);
        outCtx.clip();
        drawCoverImage(outCtx, ctx.source, x, y, w, h);
        outCtx.restore();
      }
    }

    // 4. Architectural Blocks (drawn to scratch canvas to prevent alpha overlap seams)
    let modules: GridModule[] = [];
    if (p.blocks > 0) {
      modules = generatePolyominoModules(
        cols,
        rows,
        p.blocks,
        p.blockShape,
        reservedTopRows,
        p.compositionStyle,
        p.useSecondaryAccent,
        ctx.rng,
        occupied,
      );

      const blockCanvas = new OffscreenCanvas(width, height);
      const bCtx = blockCanvas.getContext('2d');
      if (bCtx) {
        for (const mod of modules) {
          const fill = mod.useSecondary ? p.secondaryColor : p.accentColor;
          bCtx.fillStyle = fill;

          const bx = margin + colTracks[mod.minCol].pos + halfGutter;
          const by = margin + rowTracks[mod.minRow].pos + halfGutter;
          const endCol = colTracks[mod.maxCol];
          const endRow = rowTracks[mod.maxRow];
          const bw = Math.max(1, margin + endCol.pos + endCol.size - halfGutter - bx);
          const bh = Math.max(1, margin + endRow.pos + endRow.size - halfGutter - by);

          if (mod.kind === 'polyomino') {
            buildInsetPolyominoPath(bCtx, mod.cells, colTracks, rowTracks, margin, margin, halfGutter);
            bCtx.fill();
          } else if (mod.kind === 'arc') {
            bCtx.beginPath();
            const r = Math.min(bw, bh);
            const corners: ReadonlyArray<[number, number, number, number]> = [
              [bx, by, 0, Math.PI * 0.5],
              [bx + bw, by, Math.PI * 0.5, Math.PI],
              [bx + bw, by + bh, Math.PI, Math.PI * 1.5],
              [bx, by + bh, Math.PI * 1.5, Math.PI * 2],
            ];
            const [cx, cy, a0, a1] = corners[mod.variant % 4];
            bCtx.moveTo(cx, cy);
            bCtx.arc(cx, cy, r, a0, a1);
            bCtx.closePath();
            bCtx.fill();
          } else if (mod.kind === 'circle') {
            bCtx.beginPath();
            bCtx.arc(bx + bw / 2, by + bh / 2, Math.min(bw, bh) / 2, 0, Math.PI * 2);
            bCtx.fill();
          } else if (mod.kind === 'diagonal') {
            bCtx.beginPath();
            if (mod.variant % 2 === 0) {
              bCtx.moveTo(bx, by);
              bCtx.lineTo(bx + bw, by);
              bCtx.lineTo(bx, by + bh);
            } else {
              bCtx.moveTo(bx + bw, by);
              bCtx.lineTo(bx + bw, by + bh);
              bCtx.lineTo(bx, by + bh);
            }
            bCtx.closePath();
            bCtx.fill();
          } else {
            bCtx.fillRect(bx, by, bw, bh);
          }
        }

        outCtx.save();
        outCtx.globalAlpha = Math.max(0.05, Math.min(1, p.blockOpacity / 100));
        outCtx.drawImage(blockCanvas, 0, 0);
        outCtx.restore();
      }
    }

    // 5. Heavy Structural Rules
    if (p.heavyRule !== 'none') {
      outCtx.save();
      outCtx.strokeStyle = p.guideColor;
      outCtx.globalAlpha = Math.min(1, p.guideOpacity + 0.55);
      outCtx.lineWidth = Math.max(2, 3.5 * scale);

      if (p.heavyRule === 'header') {
        const headerRow = Math.min(rows - 1, Math.max(1, reservedTopRows || 1));
        const y = margin + rowTracks[headerRow].pos;
        outCtx.beginPath();
        outCtx.moveTo(margin, y);
        outCtx.lineTo(margin + innerW, y);
        outCtx.stroke();
      } else if (p.heavyRule === 'frame') {
        outCtx.strokeRect(margin, margin, innerW, innerH);
      } else if (p.heavyRule === 'cross') {
        const splitCol = Math.max(1, Math.floor(cols / 2));
        const splitRow = Math.max(1, Math.floor(rows / 2));
        const vx = margin + colTracks[splitCol].pos;
        const hy = margin + rowTracks[splitRow].pos;
        outCtx.beginPath();
        outCtx.moveTo(vx, margin);
        outCtx.lineTo(vx, margin + innerH);
        outCtx.moveTo(margin, hy);
        outCtx.lineTo(margin + innerW, hy);
        outCtx.stroke();
      }
      outCtx.restore();
    }

    // 6. Display Headline
    if (p.showHeadline && headlineLines.length > 0) {
      outCtx.save();
      const bgRef = p.surfaceMode === 'overlay' ? '#161618' : p.paperColor;
      const headlineInk =
        p.headlineColorMode === 'accent'
          ? p.accentColor
          : p.headlineColorMode === 'paper'
            ? '#F7F6F2'
            : pickContrastInk(bgRef);

      // Fit headline size cleanly within the reserved band or canvas width
      let fontPx = Math.max(18, p.headlineSize * scale);
      const maxBandH =
        reservedTopRows > 0
          ? rowTracks
              .slice(0, reservedTopRows)
              .reduce((acc, t) => acc + t.size, 0) * 0.94
          : innerH * 0.35;
      const lineRatio = 0.88;
      if (fontPx * headlineLines.length * lineRatio > maxBandH) {
        fontPx = Math.max(16, maxBandH / (headlineLines.length * lineRatio));
      }

      const trackingPx = (p.headlineTracking * fontPx) / 100;
      const fontStack =
        p.headlineFont === 'IBM Plex Mono'
          ? '"IBM Plex Mono", monospace'
          : `"${p.headlineFont}", "Switzer", system-ui, sans-serif`;

      outCtx.font = `${p.headlineWeight} ${fontPx}px ${fontStack}`;
      // Shrink slightly if widest line overflows innerW
      let widest = 0;
      for (const line of headlineLines) {
        const w = measureTrackedText(outCtx, line, trackingPx);
        if (w > widest) widest = w;
      }
      if (widest > innerW * 0.98 && widest > 0) {
        fontPx *= (innerW * 0.98) / widest;
        outCtx.font = `${p.headlineWeight} ${fontPx}px ${fontStack}`;
      }

      const scaledTracking = (p.headlineTracking * fontPx) / 100;
      outCtx.fillStyle = headlineInk;
      outCtx.textBaseline = 'top';

      const lineStep = fontPx * lineRatio;
      let cursorY = margin + 4 * scale;

      for (let i = 0; i < headlineLines.length; i++) {
        const line = headlineLines[i];
        let x = margin;
        let align: 'left' | 'right' = 'left';

        if (p.headlineAlign === 'right') {
          x = margin + innerW;
          align = 'right';
        } else if (p.headlineAlign === 'split' && i % 2 === 1) {
          x = cols > 2 ? margin + colTracks[1].pos : margin + innerW;
          align = cols > 2 ? 'left' : 'right';
        }

        drawTrackedText(outCtx, line, x, cursorY, scaledTracking, align);
        cursorY += lineStep;
      }
      outCtx.restore();
    }

    // 7. Editorial Body Copy (placed inside color modules & open grid cells)
    if (p.showBodyCopy && p.bodyCopy.trim()) {
      const paragraphs = p.bodyCopy
        .split(/\n\s*\n/)
        .map((para) => para.replace(/\s+/g, ' ').trim())
        .filter(Boolean);

      if (paragraphs.length > 0) {
        const bodyFontPx = Math.max(8, p.bodySize * scale);
        const bodyLineH = bodyFontPx * 1.28;
        const cellPad = Math.max(6, 9 * scale);

        interface CopyTarget {
          x: number;
          y: number;
          w: number;
          h: number;
          ink: string;
        }

        const blockTargets: CopyTarget[] = [];
        for (const mod of modules) {
          if (mod.kind === 'circle' || mod.kind === 'arc' || mod.kind === 'diagonal') continue;
          const sub = findLargestCellRect(mod.cells);
          const tx = margin + colTracks[sub.col].pos + halfGutter;
          const ty = margin + rowTracks[sub.row].pos + halfGutter;
          const endC = colTracks[sub.col + sub.spanC - 1];
          const endR = rowTracks[sub.row + sub.spanR - 1];
          const tw = margin + endC.pos + endC.size - halfGutter - tx;
          const th = margin + endR.pos + endR.size - halfGutter - ty;
          if (tw >= bodyFontPx * 5 && th >= bodyLineH * 2.5) {
            const bgHex = mod.useSecondary ? p.secondaryColor : p.accentColor;
            blockTargets.push({
              x: tx + cellPad,
              y: ty + cellPad,
              w: tw - cellPad * 2,
              h: th - cellPad * 2,
              ink: pickContrastInk(bgHex),
            });
          }
        }

        const openTargets: CopyTarget[] = [];
        const openInk =
          p.surfaceMode === 'overlay' ? '#F7F6F2' : pickContrastInk(p.paperColor);
        // Pick aesthetically spaced unoccupied cells (preferring lower/mid rows)
        for (let r = Math.max(reservedTopRows, rows - 1); r >= reservedTopRows; r--) {
          for (let c = 0; c < cols; c++) {
            if (occupied[r][c]) continue;
            const tx = margin + colTracks[c].pos;
            const ty = margin + rowTracks[r].pos;
            const tw = colTracks[c].size;
            const th = rowTracks[r].size;
            if (tw >= bodyFontPx * 5 && th >= bodyLineH * 2.2) {
              openTargets.push({
                x: tx + cellPad,
                y: ty + cellPad,
                w: tw - cellPad * 2,
                h: th - cellPad * 2,
                ink: openInk,
              });
            }
          }
        }

        // Interleave block and open targets so mixed layouts feel authentically Swiss
        const targets: CopyTarget[] = [];
        if (p.copyPlacement === 'blocks-only') {
          targets.push(...blockTargets);
        } else if (p.copyPlacement === 'open-only') {
          targets.push(...openTargets);
        } else {
          const maxLen = Math.max(blockTargets.length, openTargets.length);
          for (let i = 0; i < maxLen; i++) {
            if (i < blockTargets.length) targets.push(blockTargets[i]);
            if (i < openTargets.length && i % 2 === 0) targets.push(openTargets[i]);
          }
        }

        outCtx.save();
        outCtx.font = `500 ${bodyFontPx}px "Switzer", system-ui, sans-serif`;
        outCtx.textBaseline = 'top';
        outCtx.textAlign = 'left';

        const countToRender = Math.min(paragraphs.length, targets.length);
        for (let i = 0; i < countToRender; i++) {
          const target = targets[i];
          const maxLines = Math.max(1, Math.floor(target.h / bodyLineH));
          const lines = wrapTextLines(
            paragraphs[i],
            target.w,
            (s) => outCtx.measureText(s).width,
            maxLines,
          );
          outCtx.fillStyle = target.ink;
          for (let li = 0; li < lines.length; li++) {
            outCtx.fillText(lines[li], target.x, target.y + li * bodyLineH);
          }
        }
        outCtx.restore();
      }
    }

    // 8. Cell Indices
    if (p.showCellIndices) {
      outCtx.save();
      const idxPx = Math.max(8, Math.round(9.5 * scale));
      outCtx.font = `500 ${idxPx}px "IBM Plex Mono", monospace`;
      outCtx.fillStyle = p.guideColor;
      outCtx.globalAlpha = Math.min(1, p.guideOpacity + 0.35);
      outCtx.textBaseline = 'top';
      outCtx.textAlign = 'left';

      let cellNum = 1;
      for (let r = reservedTopRows; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (!occupied[r][c]) {
            const label = String(cellNum).padStart(2, '0');
            outCtx.fillText(
              label,
              margin + colTracks[c].pos + 5 * scale,
              margin + rowTracks[r].pos + 4 * scale,
            );
          }
          cellNum++;
        }
      }
      outCtx.restore();
    }

    // 9. Colophon Margin Header & Precision Registration Marks
    if (p.title.trim() && margin >= 16 * scale) {
      outCtx.save();
      const fontPx = Math.max(8, Math.round(10 * scale));
      outCtx.fillStyle = p.guideColor;
      outCtx.globalAlpha = Math.min(1, p.guideOpacity + 0.45);
      outCtx.font = `600 ${fontPx}px "IBM Plex Mono", monospace`;
      outCtx.textBaseline = 'bottom';
      const labelY = Math.max(fontPx + 3, margin - 6 * scale);

      outCtx.textAlign = 'left';
      outCtx.fillText(p.title.trim().toUpperCase(), margin, labelY);

      outCtx.textAlign = 'right';
      const metaTag =
        photoWindows.length > 0
          ? `${cols}x${rows} ${p.gridRhythm.toUpperCase()} // ${photoWindows.length} WIN`
          : `${cols}x${rows} ${p.gridRhythm.toUpperCase()}`;
      outCtx.fillText(metaTag, margin + innerW, labelY);
      outCtx.restore();
    }

    if (p.showRegistration && margin >= 10 * scale) {
      outCtx.save();
      outCtx.strokeStyle = p.guideColor;
      outCtx.globalAlpha = Math.min(1, p.guideOpacity + 0.45);
      outCtx.lineWidth = Math.max(1, scale);

      const mark = Math.min(18 * scale, margin * 0.55);
      const offset = 4 * scale;
      const corners: ReadonlyArray<[number, number, number, number]> = [
        [margin, margin, -1, -1],
        [margin + innerW, margin, 1, -1],
        [margin, margin + innerH, -1, 1],
        [margin + innerW, margin + innerH, 1, 1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        outCtx.beginPath();
        outCtx.moveTo(cx, cy + dy * offset);
        outCtx.lineTo(cx, cy + dy * (offset + mark));
        outCtx.moveTo(cx + dx * offset, cy);
        outCtx.lineTo(cx + dx * (offset + mark), cy);
        outCtx.stroke();
      }

      // Mid-edge print registration crosshairs when margin permits
      if (margin >= 22 * scale) {
        const regR = 4.5 * scale;
        const regPoints: ReadonlyArray<[number, number]> = [
          [margin + innerW * 0.5, margin * 0.5],
          [margin + innerW * 0.5, margin + innerH + margin * 0.5],
        ];
        for (const [rx, ry] of regPoints) {
          outCtx.beginPath();
          outCtx.arc(rx, ry, regR, 0, Math.PI * 2);
          outCtx.moveTo(rx - regR * 1.6, ry);
          outCtx.lineTo(rx + regR * 1.6, ry);
          outCtx.moveTo(rx, ry - regR * 1.6);
          outCtx.lineTo(rx, ry + regR * 1.6);
          outCtx.stroke();
        }
      }
      outCtx.restore();
    }

    // 10. Deterministic Archival Paper Grain
    if (p.paperGrain > 0 && p.surfaceMode !== 'overlay') {
      outCtx.save();
      const speckleCount = Math.round(((width * height) / 900) * (p.paperGrain / 40) * 1.4);
      const isDarkPaper = pickContrastInk(p.paperColor) === '#F7F6F2';
      outCtx.fillStyle = isDarkPaper ? '#FFFFFF' : '#161618';
      outCtx.globalAlpha = (p.paperGrain / 100) * 0.28;
      const dotSize = Math.max(1, scale);
      for (let i = 0; i < speckleCount; i++) {
        const gx = ctx.rng() * width;
        const gy = ctx.rng() * height;
        outCtx.fillRect(gx, gy, dotSize, dotSize);
      }
      outCtx.restore();
    }
  },
};
