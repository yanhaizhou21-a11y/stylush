import { create } from 'zustand';
import { createLayer, reorderLayers } from '../core/layerStack';
import type { BlendMode, EffectScope, Layer, Mask } from '../core/types';
import { getEffectById } from '../effects';

const MAX_HISTORY = 50;

export type ActiveDemoKind = 'botanical' | 'crosswalk' | 'upload';
export type AppView = 'index' | 'studio';
export type StudioTheme = 'paper' | 'darkroom';

export interface ToastMessage {
  id: number;
  message: string;
}

function cloneLayers(layers: ReadonlyArray<Layer>): Layer[] {
  return layers.map((l) => ({
    ...l,
    params: structuredClone(l.params),
  }));
}

export interface StudioState {
  view: AppView;
  theme: StudioTheme;

  masterSource: ImageBitmap | null;
  workingSource: ImageBitmap | null;
  sourceId: number;
  sourceName: string;
  activeDemo: ActiveDemoKind;

  layers: Layer[];
  selectedLayerId: string | null;
  masksByLayerId: Record<string, Mask | null>;

  showOriginal: boolean;
  isScanning: boolean;
  scanAnimNonce: number;
  renderTimeMs: number;
  toast: ToastMessage | null;

  past: Layer[][];
  future: Layer[][];

  setView: (view: AppView) => void;
  toggleTheme: () => void;
  openToolInStudio: (effectId: string) => void;

  setSources: (opts: {
    master: ImageBitmap;
    working: ImageBitmap;
    name: string;
    activeDemo: ActiveDemoKind;
  }) => void;
  setLayerMask: (layerId: string, mask: Mask | null) => void;
  setScanning: (scanning: boolean) => void;
  triggerScanAnimation: () => void;
  setShowOriginal: (show: boolean) => void;
  setRenderTimeMs: (ms: number) => void;
  showToast: (message: string) => void;

  selectLayer: (layerId: string) => void;
  addLayer: (effectId: string) => void;
  removeLayer: (layerId: string) => void;
  moveLayer: (fromIndex: number, toIndex: number) => void;
  toggleLayerVisibility: (layerId: string) => void;
  setLayerOpacity: (layerId: string, opacity: number, recordHistory?: boolean) => void;
  setLayerBlendMode: (layerId: string, blendMode: BlendMode) => void;
  setLayerScope: (layerId: string, scope: EffectScope) => void;
  setLayerSeed: (layerId: string, seed: number) => void;
  updateLayerParams: (
    layerId: string,
    patch: Partial<Record<string, unknown>>,
    recordHistory?: boolean,
  ) => void;
  applyEffectPreset: (layerId: string, presetId: string) => void;
  replaceLayers: (layers: Layer[], recordHistory?: boolean) => void;
  commitHistorySnapshot: () => void;
  undo: () => void;
  redo: () => void;
}

const initialLayer = createLayer('fragmentSlit', 4091);

let toastSeq = 1;

export const useStudioStore = create<StudioState>((set, get) => ({
  view: 'index',
  theme: 'paper',

  masterSource: null,
  workingSource: null,
  sourceId: 0,
  sourceName: 'Botanical Demo',
  activeDemo: 'botanical',

  layers: [initialLayer],
  selectedLayerId: initialLayer.id,
  masksByLayerId: {},

  showOriginal: false,
  isScanning: false,
  scanAnimNonce: 0,
  renderTimeMs: 0,
  toast: null,

  past: [],
  future: [],

  setView(view) {
    set({ view });
  },

  toggleTheme() {
    set((state) => ({
      theme: state.theme === 'paper' ? 'darkroom' : 'paper',
    }));
  },

  openToolInStudio(effectId) {
    const state = get();
    const existing = state.layers.find((l) => l.effectId === effectId);
    if (existing) {
      set({
        view: 'studio',
        selectedLayerId: existing.id,
      });
      return;
    }
    const nextLayer = createLayer(effectId);
    const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    set({
      view: 'studio',
      layers: [nextLayer],
      selectedLayerId: nextLayer.id,
      masksByLayerId: {},
      past,
      future: [],
    });
  },

  setSources({ master, working, name, activeDemo }) {
    const prevMaster = get().masterSource;
    const prevWorking = get().workingSource;
    if (prevMaster && prevMaster !== master) prevMaster.close();
    if (prevWorking && prevWorking !== working) prevWorking.close();

    set((state) => ({
      masterSource: master,
      workingSource: working,
      sourceId: state.sourceId + 1,
      sourceName: name,
      activeDemo,
      masksByLayerId: {},
    }));
  },

  setLayerMask(layerId, mask) {
    set((state) => ({
      masksByLayerId: {
        ...state.masksByLayerId,
        [layerId]: mask,
      },
    }));
  },

  setScanning(scanning) {
    set({ isScanning: scanning });
  },

  triggerScanAnimation() {
    set((state) => ({ scanAnimNonce: state.scanAnimNonce + 1 }));
  },

  setShowOriginal(show) {
    set({ showOriginal: show });
  },

  setRenderTimeMs(ms) {
    set({ renderTimeMs: ms });
  },

  showToast(message) {
    set({ toast: { id: toastSeq++, message } });
  },

  selectLayer(layerId) {
    set({ selectedLayerId: layerId });
  },

  addLayer(effectId) {
    const state = get();
    const newLayer = createLayer(effectId);
    const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    set({
      layers: [...state.layers, newLayer],
      selectedLayerId: newLayer.id,
      past,
      future: [],
    });
  },

  removeLayer(layerId) {
    const state = get();
    if (state.layers.length <= 1) {
      state.showToast('At least one layer must remain in the stack.');
      return;
    }
    const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    const nextLayers = state.layers.filter((l) => l.id !== layerId);
    const nextSelected =
      state.selectedLayerId === layerId
        ? nextLayers[nextLayers.length - 1]?.id ?? null
        : state.selectedLayerId;
    const nextMasks = { ...state.masksByLayerId };
    delete nextMasks[layerId];

    set({
      layers: nextLayers,
      selectedLayerId: nextSelected,
      masksByLayerId: nextMasks,
      past,
      future: [],
    });
  },

  moveLayer(fromIndex, toIndex) {
    const state = get();
    const nextLayers = reorderLayers(state.layers, fromIndex, toIndex);
    const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    set({ layers: nextLayers, past, future: [] });
  },

  toggleLayerVisibility(layerId) {
    const state = get();
    const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    set({
      layers: state.layers.map((l) =>
        l.id === layerId ? { ...l, visible: !l.visible } : l,
      ),
      past,
      future: [],
    });
  },

  setLayerOpacity(layerId, opacity, recordHistory = false) {
    const state = get();
    const clamped = Math.max(0, Math.min(1, opacity));
    const past = recordHistory
      ? [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY)
      : state.past;
    set({
      layers: state.layers.map((l) =>
        l.id === layerId ? { ...l, opacity: clamped } : l,
      ),
      past,
      future: recordHistory ? [] : state.future,
    });
  },

  setLayerBlendMode(layerId, blendMode) {
    const state = get();
    const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    set({
      layers: state.layers.map((l) =>
        l.id === layerId ? { ...l, blendMode } : l,
      ),
      past,
      future: [],
    });
  },

  setLayerScope(layerId, scope) {
    const state = get();
    const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    set({
      layers: state.layers.map((l) =>
        l.id === layerId ? { ...l, scope } : l,
      ),
      past,
      future: [],
    });
  },

  setLayerSeed(layerId, seed) {
    const state = get();
    const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    set({
      layers: state.layers.map((l) =>
        l.id === layerId ? { ...l, seed } : l,
      ),
      past,
      future: [],
    });
  },

  updateLayerParams(layerId, patch, recordHistory = false) {
    const state = get();
    const past = recordHistory
      ? [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY)
      : state.past;
    set({
      layers: state.layers.map((l) =>
        l.id === layerId ? { ...l, params: { ...l.params, ...patch } } : l,
      ),
      past,
      future: recordHistory ? [] : state.future,
    });
  },

  applyEffectPreset(layerId, presetId) {
    const state = get();
    const layer = state.layers.find((l) => l.id === layerId);
    if (!layer) return;
    const effect = getEffectById(layer.effectId);
    const preset = effect?.presets?.find((p) => p.id === presetId);
    if (!preset) return;

    const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    set({
      layers: state.layers.map((l) =>
        l.id === layerId ? { ...l, params: { ...l.params, ...preset.params } } : l,
      ),
      past,
      future: [],
    });
  },

  replaceLayers(layers, recordHistory = true) {
    const state = get();
    const past = recordHistory
      ? [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY)
      : state.past;
    set({
      layers: cloneLayers(layers),
      selectedLayerId: layers[0]?.id ?? null,
      masksByLayerId: {},
      past,
      future: recordHistory ? [] : state.future,
    });
  },

  commitHistorySnapshot() {
    const state = get();
    const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    set({ past, future: [] });
  },

  undo() {
    const state = get();
    if (state.past.length === 0) return;
    const previous = state.past[state.past.length - 1];
    const nextPast = state.past.slice(0, -1);
    const nextFuture = [cloneLayers(state.layers), ...state.future].slice(0, MAX_HISTORY);
    set({
      layers: previous,
      selectedLayerId:
        previous.some((l) => l.id === state.selectedLayerId)
          ? state.selectedLayerId
          : previous[0]?.id ?? null,
      past: nextPast,
      future: nextFuture,
    });
  },

  redo() {
    const state = get();
    if (state.future.length === 0) return;
    const next = state.future[0];
    const nextFuture = state.future.slice(1);
    const nextPast = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    set({
      layers: next,
      selectedLayerId:
        next.some((l) => l.id === state.selectedLayerId)
          ? state.selectedLayerId
          : next[0]?.id ?? null,
      past: nextPast,
      future: nextFuture,
    });
  },
}));
