export type EffectCategory = 'pixel' | 'type' | 'color' | 'distort' | 'overlay';
export type EffectScope = 'whole' | 'subject' | 'background' | 'per-cell';
export type BlendMode = 'normal' | 'multiply' | 'screen' | 'overlay';
export type ScanAlgorithm = 'subdivision' | 'cutout' | 'structure';

export interface StructureFieldData {
  width: number;
  height: number;
  tangentX: Float32Array;
  tangentY: Float32Array;
  coherence: Float32Array;
  luminance: Float32Array;
  ridgeEnergy: Float32Array;
}

export interface LobeSeed {
  x: number;
  y: number;
  radius: number;
  weight: number;
  depthIndex: number;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface RegionStats {
  variance: number;
  saliency: number;
  meanLum: number;
  avgR: number;
  avgG: number;
  avgB: number;
  satDelta?: number;
  contrast?: number;
}

export interface MaskCell {
  x: number;
  y: number;
  w: number;
  h: number;
  depth: number;
  isBackground: boolean;
  stats: RegionStats;
  rand: number;
  rand2: number;
  rand3: number;
}

export interface CoverTransform {
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  destX: number;
  destY: number;
  destW: number;
  destH: number;
}

export interface CutoutBox {
  id: number;
  rx: number;
  ry: number;
  rw: number;
  rh: number;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  saliency: number;
  manual: boolean;
}

export interface Mask {
  algorithm: ScanAlgorithm;
  width: number;
  height: number;
  bgSampleColor: RgbColor;
  cells: MaskCell[];
  cutouts: CutoutBox[];
  coverTransform: CoverTransform | null;
  structureField?: StructureFieldData;
  lobeSeeds?: LobeSeed[];
  isUniformSource?: boolean;
}

export interface ParamBase {
  label: string;
  group?: string;
  description?: string;
  triggersScan?: boolean;
  visibleWhen?: (params: Record<string, unknown>) => boolean;
}

export type ParamDef<V> =
  | (ParamBase & {
      type: 'slider';
      min: number;
      max: number;
      step: number;
      unit?: string;
      format?: (v: number) => string;
    })
  | (ParamBase & {
      type: 'select';
      options: ReadonlyArray<{ value: V & string; label: string }>;
    })
  | (ParamBase & {
      type: 'segmented';
      options: ReadonlyArray<{ value: V & string; label: string; sublabel?: string }>;
    })
  | (ParamBase & { type: 'toggle' })
  | (ParamBase & {
      type: 'text';
      multiline?: boolean;
      rows?: number;
      placeholder?: string;
    })
  | (ParamBase & {
      type: 'color';
      swatches?: ReadonlyArray<{ value: string; label: string }>;
    });

export type ParamSchema<P extends Record<string, unknown>> = {
  [K in keyof P]?: ParamDef<P[K]>;
};

export interface EffectContext<P> {
  source: ImageBitmap;
  mask: Mask | null;
  params: P;
  rng: () => number;
  out: OffscreenCanvas;
  scope: EffectScope;
}

export interface EffectPreset<P> {
  id: string;
  label: string;
  subtitle: string;
  params: Partial<P>;
}

export interface Effect<P extends Record<string, unknown> = Record<string, unknown>> {
  id: string;
  name: string;
  category: EffectCategory;
  scanAlgorithm?: ScanAlgorithm;
  params: ParamSchema<P>;
  defaults: P;
  presets?: ReadonlyArray<EffectPreset<P>>;
  getCanvasSize?: (
    sourceWidth: number,
    sourceHeight: number,
    params: P,
  ) => { width: number; height: number };
  render(ctx: EffectContext<P>): Promise<void> | void;
}

export interface Layer<P extends Record<string, unknown> = Record<string, unknown>> {
  id: string;
  effectId: string;
  name: string;
  visible: boolean;
  opacity: number;
  blendMode: BlendMode;
  scope: EffectScope;
  seed: number;
  params: P;
}

export interface StudioPreset {
  id: string;
  name: string;
  createdAt: number;
  layers: Layer[];
}
