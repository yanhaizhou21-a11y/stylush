import type { Effect, EffectContext, EffectPreset, ParamSchema } from '../core/types';

export type ModularTypeStyle = 'pixelSerif' | 'metaball5x5';
export type ModularGroundMode = 'solid' | 'overlay' | 'clip';
export type ModularAlignment = 'left' | 'center' | 'right';

export interface ModularTypeParams extends Record<string, unknown> {
  text: string;
  style: ModularTypeStyle;
  groundMode: ModularGroundMode;
  alignment: ModularAlignment;
  cellSize: number;
  tracking: number;
  lineSpacing: number;
  roundness: number;
  bridgeSmoothness: number;
  showGrid: boolean;
  gridOpacity: number;
  inkColor: string;
  bgColor: string;
  gridColor: string;
}

export const MODULAR_TYPE_DEFAULTS: ModularTypeParams = {
  text: 'loading\nculture',
  style: 'pixelSerif',
  groundMode: 'solid',
  alignment: 'center',
  cellSize: 16,
  tracking: 1,
  lineSpacing: 1.5,
  roundness: 90,
  bridgeSmoothness: 75,
  showGrid: false,
  gridOpacity: 0.35,
  inkColor: '#111111',
  bgColor: '#ecece9',
  gridColor: '#71717a',
};

export const MODULAR_TYPE_SCHEMA: ParamSchema<ModularTypeParams> = {
  text: {
    type: 'text',
    group: 'Typography',
    label: 'Text',
    multiline: true,
    rows: 3,
  },
  style: {
    type: 'segmented',
    group: 'Typography',
    label: 'Grid Style',
    options: [
      { value: 'pixelSerif', label: 'Pixel Serif' },
      { value: 'metaball5x5', label: 'Metaball 5×5' },
    ],
  },
  alignment: {
    type: 'segmented',
    group: 'Typography',
    label: 'Alignment',
    options: [
      { value: 'left', label: 'Left' },
      { value: 'center', label: 'Center' },
      { value: 'right', label: 'Right' },
    ],
  },
  cellSize: {
    type: 'slider',
    group: 'Typography',
    label: 'Cell Size',
    min: 4,
    max: 36,
    step: 1,
    unit: 'px',
  },
  tracking: {
    type: 'slider',
    group: 'Typography',
    label: 'Tracking',
    min: 0,
    max: 4,
    step: 0.25,
    format: (v) => `${v.toFixed(2)}×`,
  },
  lineSpacing: {
    type: 'slider',
    group: 'Typography',
    label: 'Line Spacing',
    min: 0.5,
    max: 4,
    step: 0.25,
    format: (v) => `${v.toFixed(2)}×`,
  },
  roundness: {
    type: 'slider',
    group: 'Modules & Bridges',
    label: 'Roundness',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  bridgeSmoothness: {
    type: 'slider',
    group: 'Modules & Bridges',
    label: 'Bridge Smoothness',
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
  },
  groundMode: {
    type: 'segmented',
    group: 'Ground & Grid',
    label: 'Ground Mode',
    options: [
      { value: 'solid', label: 'Solid' },
      { value: 'overlay', label: 'Overlay' },
      { value: 'clip', label: 'Clip' },
    ],
  },
  inkColor: {
    type: 'color',
    group: 'Ground & Grid',
    label: 'Ink Color',
    swatches: [
      { value: '#111111', label: 'INK' },
      { value: '#f4f4f0', label: 'WARM' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#38bdf8', label: 'CYAN' },
    ],
  },
  bgColor: {
    type: 'color',
    group: 'Ground & Grid',
    label: 'Background',
    swatches: [
      { value: '#ecece9', label: 'PAPER' },
      { value: '#09090b', label: 'VOID' },
      { value: '#ffffff', label: 'WHITE' },
      { value: '#18181b', label: 'CHARCOAL' },
    ],
  },
  showGrid: {
    type: 'toggle',
    group: 'Ground & Grid',
    label: 'Blueprint Grid',
  },
  gridOpacity: {
    type: 'slider',
    group: 'Ground & Grid',
    label: 'Grid Opacity',
    min: 0.05,
    max: 0.8,
    step: 0.05,
    visibleWhen: (p) => Boolean(p.showGrid),
    format: (v) => `${Math.round(v * 100)}%`,
  },
  gridColor: {
    type: 'color',
    group: 'Ground & Grid',
    label: 'Grid Color',
    visibleWhen: (p) => Boolean(p.showGrid),
    swatches: [
      { value: '#71717a', label: 'ZINC' },
      { value: '#38bdf8', label: 'CYAN' },
      { value: '#111111', label: 'INK' },
      { value: '#f4f4f0', label: 'WARM' },
    ],
  },
};

export const MODULAR_TYPE_PRESETS: ReadonlyArray<EffectPreset<ModularTypeParams>> = [
  {
    id: 'loadingCulture',
    label: 'Loading Culture',
    subtitle: 'Editorial pixel serif on paper',
    params: {
      style: 'pixelSerif',
      text: 'loading\nculture',
      groundMode: 'solid',
      showGrid: false,
      cellSize: 16,
      inkColor: '#111111',
      bgColor: '#ecece9',
    },
  },
  {
    id: 'metaballNumerals',
    label: 'Metaball Numerals',
    subtitle: '5×5 liquid circle-grid digits',
    params: {
      style: 'metaball5x5',
      text: '123\n456\n789\n0',
      groundMode: 'solid',
      showGrid: true,
      cellSize: 24,
      roundness: 100,
      bridgeSmoothness: 85,
    },
  },
  {
    id: 'photoCutoutGrid',
    label: 'Photo Cutout Grid',
    subtitle: 'Source image clipped to 5×5 modules',
    params: {
      style: 'metaball5x5',
      groundMode: 'clip',
      showGrid: true,
    },
  },
  {
    id: 'darkBlueprint',
    label: 'Dark Blueprint',
    subtitle: 'Cyan technical grid on void',
    params: {
      style: 'pixelSerif',
      groundMode: 'solid',
      bgColor: '#09090b',
      inkColor: '#f4f4f0',
      showGrid: true,
      gridColor: '#38bdf8',
      gridOpacity: 0.4,
    },
  },
];

function parseGlyph(rows: readonly string[]): number[][] {
  return rows.map((row) => Array.from(row, (ch) => (ch === '#' ? 1 : 0)));
}

const METABALL_5X5_RAW: Record<string, readonly string[]> = {
  ' ': ['.....', '.....', '.....', '.....', '.....'],
  '0': ['.###.', '#...#', '#...#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '.###.'],
  '2': ['####.', '....#', '.###.', '#....', '#####'],
  '3': ['####.', '....#', '.###.', '....#', '####.'],
  '4': ['#...#', '#...#', '#####', '....#', '....#'],
  '5': ['#####', '#....', '####.', '....#', '####.'],
  '6': ['.###.', '#....', '####.', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '..#..'],
  '8': ['.###.', '#...#', '.###.', '#...#', '.###.'],
  '9': ['.###.', '#...#', '.####', '....#', '.###.'],
  A: ['.###.', '#...#', '#####', '#...#', '#...#'],
  B: ['####.', '#...#', '####.', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '####.', '#....', '#####'],
  F: ['#####', '#....', '####.', '#....', '#....'],
  G: ['.####', '#....', '#.###', '#...#', '.####'],
  H: ['#...#', '#...#', '#####', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '....#', '....#', '#...#', '.###.'],
  K: ['#...#', '#..#.', '###..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '####.', '#....', '#....'],
  Q: ['.###.', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '####.', '#..#.', '#...#'],
  S: ['.####', '#....', '.###.', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'],
  Z: ['#####', '...#.', '..#..', '.#...', '#####'],
  '.': ['.....', '.....', '.....', '.....', '..#..'],
  ',': ['.....', '.....', '.....', '..#..', '.#...'],
  '!': ['..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '....#', '..##.', '.....', '..#..'],
  '-': ['.....', '.....', '.###.', '.....', '.....'],
  ':': ['.....', '..#..', '.....', '..#..', '.....'],
  '/': ['....#', '...#.', '..#..', '.#...', '#....'],
  '+': ['.....', '..#..', '.###.', '..#..', '.....'],
};

const PIXEL_SERIF_RAW: Record<string, readonly string[]> = {
  ' ': [
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
  ],
  a: [
    '.......',
    '.......',
    '.####..',
    '.....#.',
    '.#####.',
    '#....#.',
    '#...##.',
    '.###.##',
    '.......',
    '.......',
  ],
  b: [
    '##.....',
    '.#.....',
    '.####..',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '#####..',
    '.......',
    '.......',
  ],
  c: [
    '.......',
    '.......',
    '.####..',
    '#....#.',
    '#......',
    '#......',
    '#....#.',
    '.####..',
    '.......',
    '.......',
  ],
  d: [
    '....##.',
    '.....#.',
    '..####.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '..#####',
    '.......',
    '.......',
  ],
  e: [
    '.......',
    '.......',
    '.####..',
    '#....#.',
    '######.',
    '#......',
    '#....#.',
    '.####..',
    '.......',
    '.......',
  ],
  f: [
    '...###.',
    '..#...#',
    '..#....',
    '#####..',
    '..#....',
    '..#....',
    '..#....',
    '.####..',
    '.......',
    '.......',
  ],
  g: [
    '.......',
    '.......',
    '.#####.',
    '#....#.',
    '#....#.',
    '#....#.',
    '.#####.',
    '.....#.',
    '#....#.',
    '.####..',
  ],
  h: [
    '##.....',
    '.#.....',
    '.#.###.',
    '.##..#.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '###.###',
    '.......',
    '.......',
  ],
  i: [
    '..##...',
    '.......',
    '.###...',
    '...#...',
    '...#...',
    '...#...',
    '...#...',
    '.#####.',
    '.......',
    '.......',
  ],
  j: [
    '...##..',
    '.......',
    '..###..',
    '....#..',
    '....#..',
    '....#..',
    '....#..',
    '....#..',
    '.#..#..',
    '..##...',
  ],
  k: [
    '##.....',
    '.#.....',
    '.#..###',
    '.#.#...',
    '.###...',
    '.#..#..',
    '.#...#.',
    '###.###',
    '.......',
    '.......',
  ],
  l: [
    '.##....',
    '..#....',
    '..#....',
    '..#....',
    '..#....',
    '..#....',
    '..#...#',
    '.#####.',
    '.......',
    '.......',
  ],
  m: [
    '.......',
    '.......',
    '##.#.#.',
    '.#.#.#.',
    '.#.#.#.',
    '.#.#.#.',
    '.#.#.#.',
    '##.#.##',
    '.......',
    '.......',
  ],
  n: [
    '.......',
    '.......',
    '##.###.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '###.###',
    '.......',
    '.......',
  ],
  o: [
    '.......',
    '.......',
    '.#####.',
    '#.....#',
    '#.....#',
    '#.....#',
    '#.....#',
    '.#####.',
    '.......',
    '.......',
  ],
  p: [
    '.......',
    '.......',
    '##.###.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '.####..',
    '.#.....',
    '###....',
  ],
  q: [
    '.......',
    '.......',
    '.#####.',
    '#....#.',
    '#....#.',
    '#....#.',
    '#....#.',
    '.#####.',
    '.....#.',
    '....###',
  ],
  r: [
    '.......',
    '.......',
    '##.###.',
    '.#...#.',
    '.#.....',
    '.#.....',
    '.#.....',
    '###....',
    '.......',
    '.......',
  ],
  s: [
    '.......',
    '.......',
    '.#####.',
    '#......',
    '.####..',
    '.....#.',
    '#....#.',
    '.####..',
    '.......',
    '.......',
  ],
  t: [
    '.......',
    '..#....',
    '#####..',
    '..#....',
    '..#....',
    '..#....',
    '..#...#',
    '...###.',
    '.......',
    '.......',
  ],
  u: [
    '.......',
    '.......',
    '##..##.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '.#..##.',
    '..##.##',
    '.......',
    '.......',
  ],
  v: [
    '.......',
    '.......',
    '##...##',
    '.#...#.',
    '.#...#.',
    '..#.#..',
    '..#.#..',
    '...#...',
    '.......',
    '.......',
  ],
  w: [
    '.......',
    '.......',
    '##...##',
    '.#...#.',
    '.#.#.#.',
    '.#.#.#.',
    '.#.#.#.',
    '..#.#..',
    '.......',
    '.......',
  ],
  x: [
    '.......',
    '.......',
    '##...##',
    '..#.#..',
    '...#...',
    '...#...',
    '..#.#..',
    '##...##',
    '.......',
    '.......',
  ],
  y: [
    '.......',
    '.......',
    '##...##',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '..####.',
    '.....#.',
    '.#...#.',
    '..###..',
  ],
  z: [
    '.......',
    '.......',
    '######.',
    '#...#..',
    '...#...',
    '..#....',
    '.#....#',
    '######.',
    '.......',
    '.......',
  ],
  A: [
    '..###..',
    '.#...#.',
    '#.....#',
    '#.....#',
    '#######',
    '#.....#',
    '#.....#',
    '##...##',
    '.......',
    '.......',
  ],
  B: [
    '#####..',
    '.#...#.',
    '.#...#.',
    '.####..',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '#####..',
    '.......',
    '.......',
  ],
  C: [
    '.#####.',
    '#.....#',
    '#......',
    '#......',
    '#......',
    '#......',
    '#.....#',
    '.#####.',
    '.......',
    '.......',
  ],
  D: [
    '#####..',
    '.#...#.',
    '.#....#',
    '.#....#',
    '.#....#',
    '.#....#',
    '.#...#.',
    '#####..',
    '.......',
    '.......',
  ],
  E: [
    '#######',
    '.#....#',
    '.#.....',
    '.####..',
    '.#.....',
    '.#.....',
    '.#....#',
    '#######',
    '.......',
    '.......',
  ],
  F: [
    '#######',
    '.#....#',
    '.#.....',
    '.####..',
    '.#.....',
    '.#.....',
    '.#.....',
    '###....',
    '.......',
    '.......',
  ],
  G: [
    '.#####.',
    '#.....#',
    '#......',
    '#..####',
    '#.....#',
    '#.....#',
    '#....#.',
    '.####..',
    '.......',
    '.......',
  ],
  H: [
    '##...##',
    '.#...#.',
    '.#...#.',
    '.#####.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '##...##',
    '.......',
    '.......',
  ],
  I: [
    '.#####.',
    '...#...',
    '...#...',
    '...#...',
    '...#...',
    '...#...',
    '...#...',
    '.#####.',
    '.......',
    '.......',
  ],
  J: [
    '...####',
    '.....#.',
    '.....#.',
    '.....#.',
    '.....#.',
    '#....#.',
    '#....#.',
    '.####..',
    '.......',
    '.......',
  ],
  K: [
    '##...##',
    '.#..#..',
    '.#.#...',
    '.##....',
    '.#.#...',
    '.#..#..',
    '.#...#.',
    '##...##',
    '.......',
    '.......',
  ],
  L: [
    '###....',
    '.#.....',
    '.#.....',
    '.#.....',
    '.#.....',
    '.#.....',
    '.#....#',
    '#######',
    '.......',
    '.......',
  ],
  M: [
    '##...##',
    '###.###',
    '.#.#.#.',
    '.#.#.#.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '##...##',
    '.......',
    '.......',
  ],
  N: [
    '##...##',
    '###..#.',
    '.#.#.#.',
    '.#..##.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '##...##',
    '.......',
    '.......',
  ],
  O: [
    '.#####.',
    '#.....#',
    '#.....#',
    '#.....#',
    '#.....#',
    '#.....#',
    '#.....#',
    '.#####.',
    '.......',
    '.......',
  ],
  P: [
    '######.',
    '.#....#',
    '.#....#',
    '.#####.',
    '.#.....',
    '.#.....',
    '.#.....',
    '###....',
    '.......',
    '.......',
  ],
  Q: [
    '.#####.',
    '#.....#',
    '#.....#',
    '#.....#',
    '#..#..#',
    '#...#.#',
    '#....#.',
    '.####.#',
    '.......',
    '.......',
  ],
  R: [
    '######.',
    '.#....#',
    '.#....#',
    '.#####.',
    '.#..#..',
    '.#...#.',
    '.#...#.',
    '##...##',
    '.......',
    '.......',
  ],
  S: [
    '.#####.',
    '#.....#',
    '#......',
    '.#####.',
    '......#',
    '......#',
    '#.....#',
    '.#####.',
    '.......',
    '.......',
  ],
  T: [
    '#######',
    '#..#..#',
    '...#...',
    '...#...',
    '...#...',
    '...#...',
    '...#...',
    '..###..',
    '.......',
    '.......',
  ],
  U: [
    '##...##',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '..###..',
    '.......',
    '.......',
  ],
  V: [
    '##...##',
    '.#...#.',
    '.#...#.',
    '.#...#.',
    '..#.#..',
    '..#.#..',
    '...#...',
    '...#...',
    '.......',
    '.......',
  ],
  W: [
    '##...##',
    '.#...#.',
    '.#...#.',
    '.#.#.#.',
    '.#.#.#.',
    '.#.#.#.',
    '..#.#..',
    '..#.#..',
    '.......',
    '.......',
  ],
  X: [
    '##...##',
    '.#...#.',
    '..#.#..',
    '...#...',
    '...#...',
    '..#.#..',
    '.#...#.',
    '##...##',
    '.......',
    '.......',
  ],
  Y: [
    '##...##',
    '.#...#.',
    '..#.#..',
    '...#...',
    '...#...',
    '...#...',
    '...#...',
    '..###..',
    '.......',
    '.......',
  ],
  Z: [
    '#######',
    '#....#.',
    '....#..',
    '...#...',
    '..#....',
    '.#.....',
    '#.....#',
    '#######',
    '.......',
    '.......',
  ],
  '0': [
    '.#####.',
    '#....##',
    '#...#.#',
    '#..#..#',
    '#.#...#',
    '##....#',
    '#.....#',
    '.#####.',
    '.......',
    '.......',
  ],
  '1': [
    '...#...',
    '..##...',
    '.#.#...',
    '...#...',
    '...#...',
    '...#...',
    '...#...',
    '.#####.',
    '.......',
    '.......',
  ],
  '2': [
    '.#####.',
    '#.....#',
    '......#',
    '....##.',
    '..##...',
    '.#.....',
    '#.....#',
    '#######',
    '.......',
    '.......',
  ],
  '3': [
    '.#####.',
    '#.....#',
    '......#',
    '..####.',
    '......#',
    '......#',
    '#.....#',
    '.#####.',
    '.......',
    '.......',
  ],
  '4': [
    '....##.',
    '...#.#.',
    '..#..#.',
    '.#...#.',
    '#######',
    '.....#.',
    '.....#.',
    '....###',
    '.......',
    '.......',
  ],
  '5': [
    '#######',
    '#......',
    '######.',
    '......#',
    '......#',
    '......#',
    '#.....#',
    '.#####.',
    '.......',
    '.......',
  ],
  '6': [
    '..####.',
    '.#.....',
    '#......',
    '######.',
    '#.....#',
    '#.....#',
    '#.....#',
    '.#####.',
    '.......',
    '.......',
  ],
  '7': [
    '#######',
    '#....#.',
    '....#..',
    '...#...',
    '...#...',
    '..#....',
    '..#....',
    '..#....',
    '.......',
    '.......',
  ],
  '8': [
    '.#####.',
    '#.....#',
    '#.....#',
    '.#####.',
    '#.....#',
    '#.....#',
    '#.....#',
    '.#####.',
    '.......',
    '.......',
  ],
  '9': [
    '.#####.',
    '#.....#',
    '#.....#',
    '#.....#',
    '.######',
    '......#',
    '.....#.',
    '.####..',
    '.......',
    '.......',
  ],
  '.': [
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '..##...',
    '..##...',
    '.......',
    '.......',
  ],
  ',': [
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
    '..##...',
    '..##...',
    '...#...',
    '..#....',
  ],
  '!': [
    '..###..',
    '..###..',
    '...#...',
    '...#...',
    '...#...',
    '.......',
    '..###..',
    '..###..',
    '.......',
    '.......',
  ],
  '?': [
    '.#####.',
    '#.....#',
    '......#',
    '....##.',
    '...#...',
    '.......',
    '...#...',
    '...#...',
    '.......',
    '.......',
  ],
  '-': [
    '.......',
    '.......',
    '.......',
    '.......',
    '.#####.',
    '.......',
    '.......',
    '.......',
    '.......',
    '.......',
  ],
  ':': [
    '.......',
    '.......',
    '..##...',
    '..##...',
    '.......',
    '.......',
    '..##...',
    '..##...',
    '.......',
    '.......',
  ],
  '/': [
    '......#',
    '.....#.',
    '....#..',
    '...#...',
    '..#....',
    '.#.....',
    '#......',
    '.......',
    '.......',
    '.......',
  ],
  '+': [
    '.......',
    '.......',
    '...#...',
    '...#...',
    '.#####.',
    '...#...',
    '...#...',
    '.......',
    '.......',
    '.......',
  ],
};

const METABALL_5X5_GLYPHS: Record<string, number[][]> = Object.fromEntries(
  Object.entries(METABALL_5X5_RAW).map(([ch, rows]) => [ch, parseGlyph(rows)]),
);

const PIXEL_SERIF_GLYPHS: Record<string, number[][]> = Object.fromEntries(
  Object.entries(PIXEL_SERIF_RAW).map(([ch, rows]) => [ch, parseGlyph(rows)]),
);

export function getModularGlyph(char: string, style: ModularTypeStyle): number[][] {
  if (style === 'metaball5x5') {
    const key = char.toUpperCase();
    return METABALL_5X5_GLYPHS[key] ?? METABALL_5X5_GLYPHS[' '];
  }
  return PIXEL_SERIF_GLYPHS[char] ?? PIXEL_SERIF_GLYPHS[' '];
}

interface GlyphPlacement {
  glyph: number[][];
  x: number;
  y: number;
}

function layoutText(
  text: string,
  style: ModularTypeStyle,
  alignment: ModularAlignment,
  cellSize: number,
  tracking: number,
  lineSpacing: number,
  canvasWidth: number,
  canvasHeight: number,
): GlyphPlacement[] {
  const cols = style === 'metaball5x5' ? 5 : 7;
  const rows = style === 'metaball5x5' ? 5 : 10;
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const linePitch = rows * cellSize * lineSpacing;
  const totalHeight = (lines.length - 1) * linePitch + rows * cellSize;
  const startY = (canvasHeight - totalHeight) * 0.5;
  const sideMargin = canvasWidth * 0.08;

  const placements: GlyphPlacement[] = [];

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const chars = Array.from(line);
    if (chars.length === 0) continue;

    const lineWidth =
      (chars.length * cols + Math.max(0, chars.length - 1) * tracking) * cellSize;

    let lineX: number;
    if (alignment === 'left') {
      lineX = sideMargin;
    } else if (alignment === 'right') {
      lineX = canvasWidth - sideMargin - lineWidth;
    } else {
      lineX = (canvasWidth - lineWidth) * 0.5;
    }

    const lineY = startY + lineIdx * linePitch;
    const stepX = (cols + tracking) * cellSize;

    for (let i = 0; i < chars.length; i++) {
      placements.push({
        glyph: getModularGlyph(chars[i], style),
        x: lineX + i * stepX,
        y: lineY,
      });
    }
  }

  return placements;
}

function drawCover(
  ctx: OffscreenCanvasRenderingContext2D,
  source: ImageBitmap,
  width: number,
  height: number,
): void {
  const sw = source.width;
  const sh = source.height;
  if (sw <= 0 || sh <= 0) return;

  const scale = Math.max(width / sw, height / sh);
  const dw = sw * scale;
  const dh = sh * scale;
  const dx = (width - dw) * 0.5;
  const dy = (height - dh) * 0.5;
  ctx.drawImage(source, dx, dy, dw, dh);
}

function drawBlueprintGrid(
  ctx: OffscreenCanvasRenderingContext2D,
  placements: readonly GlyphPlacement[],
  cellSize: number,
  gridColor: string,
  gridOpacity: number,
  lineWidth: number,
): void {
  if (placements.length === 0) return;
  const half = cellSize * 0.5;

  ctx.save();
  ctx.globalAlpha = gridOpacity;
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = lineWidth;

  ctx.beginPath();
  for (const { glyph, x, y } of placements) {
    const rows = glyph.length;
    const cols = rows > 0 ? glyph[0].length : 0;
    for (let r = 0; r < rows; r++) {
      const cy = y + r * cellSize;
      for (let c = 0; c < cols; c++) {
        const cx = x + c * cellSize;
        ctx.rect(cx, cy, cellSize, cellSize);
        ctx.moveTo(cx + cellSize, cy + half);
        ctx.arc(cx + half, cy + half, half, 0, Math.PI * 2);
      }
    }
  }
  ctx.stroke();
  ctx.restore();
}

function addRoundedCellPath(
  ctx: OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radius: number,
): void {
  if (radius <= 0.01) {
    ctx.rect(x, y, size, size);
    return;
  }
  if (radius >= size * 0.499) {
    const half = size * 0.5;
    ctx.moveTo(x + size, y + half);
    ctx.arc(x + half, y + half, half, 0, Math.PI * 2);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + size - radius, y);
  ctx.arcTo(x + size, y, x + size, y + radius, radius);
  ctx.lineTo(x + size, y + size - radius);
  ctx.arcTo(x + size, y + size, x + size - radius, y + size, radius);
  ctx.lineTo(x + radius, y + size);
  ctx.arcTo(x, y + size, x, y + size - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

function addConcaveFillet(
  ctx: OffscreenCanvasRenderingContext2D,
  vx: number,
  vy: number,
  fr: number,
  quadrant: 'tl' | 'tr' | 'bl' | 'br',
): void {
  if (fr <= 0.01) return;
  if (quadrant === 'br') {
    ctx.moveTo(vx, vy);
    ctx.lineTo(vx + fr, vy);
    ctx.arc(vx + fr, vy + fr, fr, -Math.PI * 0.5, Math.PI, true);
    ctx.closePath();
  } else if (quadrant === 'bl') {
    ctx.moveTo(vx, vy);
    ctx.lineTo(vx, vy + fr);
    ctx.arc(vx - fr, vy + fr, fr, 0, -Math.PI * 0.5, true);
    ctx.closePath();
  } else if (quadrant === 'tr') {
    ctx.moveTo(vx, vy);
    ctx.lineTo(vx, vy - fr);
    ctx.arc(vx + fr, vy - fr, fr, Math.PI, Math.PI * 0.5, true);
    ctx.closePath();
  } else {
    ctx.moveTo(vx, vy);
    ctx.lineTo(vx - fr, vy);
    ctx.arc(vx - fr, vy - fr, fr, Math.PI * 0.5, 0, true);
    ctx.closePath();
  }
}

function drawDiagonalNeck(
  ctx: OffscreenCanvasRenderingContext2D,
  vx: number,
  vy: number,
  cellSize: number,
  smoothRatio: number,
  angle: number,
): void {
  if (smoothRatio <= 0.01) return;
  const neckW = cellSize * 0.44 * smoothRatio;
  const neckL = cellSize * 0.72;
  ctx.save();
  ctx.translate(vx, vy);
  ctx.rotate(angle);
  ctx.fillRect(-neckL * 0.5, -neckW * 0.5, neckL, neckW);
  ctx.restore();
}

function drawGlyphs(
  ctx: OffscreenCanvasRenderingContext2D,
  placements: readonly GlyphPlacement[],
  cellSize: number,
  roundness: number,
  bridgeSmoothness: number,
  fillColor: string,
): void {
  if (placements.length === 0) return;

  const half = cellSize * 0.5;
  const roundRatio = Math.max(0, Math.min(1, roundness / 100));
  const smoothRatio = Math.max(0, Math.min(1, bridgeSmoothness / 100));
  const cornerRadius = half * roundRatio;
  const filletRadius = cornerRadius * smoothRatio;

  ctx.save();
  ctx.fillStyle = fillColor;

  for (const { glyph, x, y } of placements) {
    const rows = glyph.length;
    const cols = rows > 0 ? glyph[0].length : 0;
    const isActive = (c: number, r: number): boolean =>
      r >= 0 && r < rows && c >= 0 && c < cols && glyph[r][c] === 1;

    ctx.beginPath();
    for (let r = 0; r < rows; r++) {
      const cy = y + r * cellSize;
      for (let c = 0; c < cols; c++) {
        if (!isActive(c, r)) continue;
        const cx = x + c * cellSize;

        addRoundedCellPath(ctx, cx, cy, cellSize, cornerRadius);

        // Orthogonal connecting bridges
        if (isActive(c + 1, r)) {
          ctx.rect(cx + half, cy, cellSize, cellSize);
        }
        if (isActive(c, r + 1)) {
          ctx.rect(cx, cy + half, cellSize, cellSize);
        }
      }
    }

    // Concave corner fillets at inner L-junctions
    if (filletRadius > 0.01) {
      for (let r = 0; r < rows - 1; r++) {
        const vy = y + (r + 1) * cellSize;
        for (let c = 0; c < cols - 1; c++) {
          const vx = x + (c + 1) * cellSize;
          const tl = isActive(c, r);
          const tr = isActive(c + 1, r);
          const bl = isActive(c, r + 1);
          const br = isActive(c + 1, r + 1);

          if (tl && tr && bl && !br) {
            addConcaveFillet(ctx, vx, vy, filletRadius, 'br');
          } else if (tl && tr && !bl && br) {
            addConcaveFillet(ctx, vx, vy, filletRadius, 'bl');
          } else if (tl && !tr && bl && br) {
            addConcaveFillet(ctx, vx, vy, filletRadius, 'tr');
          } else if (!tl && tr && bl && br) {
            addConcaveFillet(ctx, vx, vy, filletRadius, 'tl');
          }
        }
      }
    }

    ctx.fill();

    // Diagonal neck bridges when diagonally adjacent cells meet without orthogonal neighbors
    if (smoothRatio > 0.01 && roundRatio > 0.05) {
      for (let r = 0; r < rows - 1; r++) {
        const vy = y + (r + 1) * cellSize;
        for (let c = 0; c < cols - 1; c++) {
          const vx = x + (c + 1) * cellSize;
          const tl = isActive(c, r);
          const tr = isActive(c + 1, r);
          const bl = isActive(c, r + 1);
          const br = isActive(c + 1, r + 1);

          if (tl && br && !tr && !bl) {
            drawDiagonalNeck(ctx, vx, vy, cellSize, smoothRatio, Math.PI * 0.25);
          } else if (tr && bl && !tl && !br) {
            drawDiagonalNeck(ctx, vx, vy, cellSize, smoothRatio, -Math.PI * 0.25);
          }
        }
      }
    }
  }

  ctx.restore();
}

export const modularTypeEffect: Effect<ModularTypeParams> = {
  id: 'modularType',
  name: 'Modular Type',
  category: 'type',
  params: MODULAR_TYPE_SCHEMA,
  defaults: MODULAR_TYPE_DEFAULTS,
  presets: MODULAR_TYPE_PRESETS,

  render(ctx: EffectContext<ModularTypeParams>): void {
    const { params, out, source } = ctx;
    const W = out.width;
    const H = out.height;
    const outCtx = out.getContext('2d');
    if (!outCtx) return;

    const scale = W / 900;
    const cellSize = Math.max(2, params.cellSize * scale);
    const gridLineWidth = Math.max(0.75, 0.85 * scale);

    const placements = layoutText(
      params.text,
      params.style,
      params.alignment,
      cellSize,
      params.tracking,
      params.lineSpacing,
      W,
      H,
    );

    outCtx.clearRect(0, 0, W, H);

    if (params.groundMode === 'overlay') {
      drawCover(outCtx, source, W, H);
      if (params.showGrid) {
        drawBlueprintGrid(
          outCtx,
          placements,
          cellSize,
          params.gridColor,
          params.gridOpacity,
          gridLineWidth,
        );
      }
      drawGlyphs(
        outCtx,
        placements,
        cellSize,
        params.roundness,
        params.bridgeSmoothness,
        params.inkColor,
      );
      return;
    }

    if (params.groundMode === 'clip') {
      outCtx.fillStyle = params.bgColor;
      outCtx.fillRect(0, 0, W, H);
      if (params.showGrid) {
        drawBlueprintGrid(
          outCtx,
          placements,
          cellSize,
          params.gridColor,
          params.gridOpacity,
          gridLineWidth,
        );
      }

      const maskCanvas = new OffscreenCanvas(W, H);
      const maskCtx = maskCanvas.getContext('2d');
      if (!maskCtx) return;

      drawGlyphs(
        maskCtx,
        placements,
        cellSize,
        params.roundness,
        params.bridgeSmoothness,
        '#ffffff',
      );

      maskCtx.save();
      maskCtx.globalCompositeOperation = 'source-in';
      drawCover(maskCtx, source, W, H);
      maskCtx.restore();

      outCtx.drawImage(maskCanvas, 0, 0);
      return;
    }

    // 'solid' groundMode
    outCtx.fillStyle = params.bgColor;
    outCtx.fillRect(0, 0, W, H);
    if (params.showGrid) {
      drawBlueprintGrid(
        outCtx,
        placements,
        cellSize,
        params.gridColor,
        params.gridOpacity,
        gridLineWidth,
      );
    }
    drawGlyphs(
      outCtx,
      placements,
      cellSize,
      params.roundness,
      params.bridgeSmoothness,
      params.inkColor,
    );
  },
};
