import { create } from 'zustand';
import {
  buildBrandKitGradientPatch,
  buildBrandKitLayerPatch,
  DEFAULT_BRAND_KIT,
  type BrandKit,
} from '../core/brandKit';
import {
  DEFAULT_OVERLAY_COPY,
  type OverlayCopyState,
  type OverlayTemplateId,
} from '../core/overlayTemplates';
import {
  DEFAULT_CANVAS_BACKGROUND,
  type CanvasBackgroundConfig,
  type CanvasGradientConfig,
} from '../core/blankCanvas';
import { cloneLayers, createLayer, reorderLayers } from '../core/layerStack';
import type { BlendMode, EffectScope, Layer, Mask } from '../core/types';
import { clearEffectCaches, getEffectById } from '../effects';

const MAX_HISTORY = 50;

export type ActiveDemoKind =
  | 'blank'
  | 'botanical'
  | 'crosswalk'
  | 'portrait'
  | 'architecture'
  | 'editorial'
  | 'upload';
export type AppView = 'index' | 'studio';
export type StudioTheme = 'paper' | 'darkroom';
export type LeftRailTab = 'looks' | 'templates' | 'colours' | 'brand' | 'layers';

export interface ToastMessage {
  id: number;
  message: string;
}

export interface StudioState {
  view: AppView;
  theme: StudioTheme;

  masterSource: ImageBitmap | null;
  workingSource: ImageBitmap | null;
  sourceId: number;
  sourceName: string;
  activeDemo: ActiveDemoKind;
  canvasBackground: CanvasBackgroundConfig;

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

  leftRailTab: LeftRailTab;
  leftPanelOpen: boolean;
  rightPanelOpen: boolean;
  activeOverlayId: OverlayTemplateId;
  overlayVisible: boolean;
  allCardsOpen: boolean;
  favoriteTemplates: OverlayTemplateId[];
  overlayCopy: OverlayCopyState;
  brandKit: BrandKit;
  savedBrandKits: BrandKit[];

  setView: (view: AppView) => void;
  toggleTheme: () => void;
  setLeftRailTab: (tab: LeftRailTab) => void;
  toggleLeftPanel: () => void;
  toggleRightPanel: () => void;
  setActiveOverlayId: (id: OverlayTemplateId) => void;
  setOverlayVisible: (visible: boolean) => void;
  setAllCardsOpen: (open: boolean) => void;
  toggleFavoriteTemplate: (id: OverlayTemplateId) => void;
  updateOverlayCopy: (patch: Partial<OverlayCopyState>) => void;
  updateBrandKit: (patch: Partial<BrandKit>) => void;
  setSavedBrandKits: (kits: BrandKit[]) => void;
  applyBrandKitToActive: () => void;
  resetActiveLayerToDefaults: () => void;
  openToolInStudio: (effectId: string) => void;
  openBlankStudio: () => void;
  updateCanvasBackground: (patch: Partial<CanvasBackgroundConfig>) => void;
  updateCanvasGradient: (patch: Partial<CanvasGradientConfig>) => void;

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

let toastSeq = 1;

export const useStudioStore = create<StudioState>((set, get) => ({
  view: 'index',
  theme: 'paper',

  masterSource: null,
  workingSource: null,
  sourceId: 0,
  sourceName: 'Blank Canvas',
  activeDemo: 'blank',
  canvasBackground: structuredClone(DEFAULT_CANVAS_BACKGROUND),

  layers: [],
  selectedLayerId: null,
  masksByLayerId: {},

  showOriginal: false,
  isScanning: false,
  scanAnimNonce: 0,
  renderTimeMs: 0,
  toast: null,

  past: [],
  future: [],

  leftRailTab: 'looks',
  leftPanelOpen: true,
  rightPanelOpen: true,
  activeOverlayId: 'off',
  overlayVisible: true,
  allCardsOpen: false,
  favoriteTemplates: ['brand-guidelines', 'poster-trio'],
  overlayCopy: { ...DEFAULT_OVERLAY_COPY },
  brandKit: structuredClone(DEFAULT_BRAND_KIT),
  savedBrandKits: [],

  setView(view) {
    if (view === 'index') clearEffectCaches();
    set({ view });
  },

  toggleTheme() {
    set((state) => ({
      theme: state.theme === 'paper' ? 'darkroom' : 'paper',
    }));
  },

  setLeftRailTab(tab) {
    set({ leftRailTab: tab, leftPanelOpen: true });
  },

  toggleLeftPanel() {
    set((state) => ({ leftPanelOpen: !state.leftPanelOpen }));
  },

  toggleRightPanel() {
    set((state) => ({ rightPanelOpen: !state.rightPanelOpen }));
  },

  setActiveOverlayId(id) {
    set({
      activeOverlayId: id,
      overlayVisible: id !== 'off',
      allCardsOpen: false,
    });
  },

  setOverlayVisible(visible) {
    set({ overlayVisible: visible });
  },

  setAllCardsOpen(open) {
    set({ allCardsOpen: open });
  },

  toggleFavoriteTemplate(id) {
    set((state) => {
      const exists = state.favoriteTemplates.includes(id);
      return {
        favoriteTemplates: exists
          ? state.favoriteTemplates.filter((t) => t !== id)
          : [...state.favoriteTemplates, id],
      };
    });
  },

  updateOverlayCopy(patch) {
    set((state) => ({
      overlayCopy: { ...state.overlayCopy, ...patch },
    }));
  },

  updateBrandKit(patch) {
    set((state) => ({
      brandKit: {
        ...state.brandKit,
        ...patch,
        palette: patch.palette
          ? { ...state.brandKit.palette, ...patch.palette }
          : state.brandKit.palette,
        typography: patch.typography
          ? { ...state.brandKit.typography, ...patch.typography }
          : state.brandKit.typography,
      },
    }));
  },

  setSavedBrandKits(kits) {
    set({ savedBrandKits: kits });
  },

  applyBrandKitToActive() {
    const state = get();
    const kit = state.brandKit;
    const gradPatch = buildBrandKitGradientPatch(kit);
    const activeLayer =
      state.layers.find((l) => l.id === state.selectedLayerId) ?? state.layers[0];

    if (activeLayer) {
      const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
      const paramPatch = buildBrandKitLayerPatch(kit, activeLayer.params);
      set({
        canvasBackground: {
          ...state.canvasBackground,
          mode: state.activeDemo === 'blank' ? 'gradient' : state.canvasBackground.mode,
          solidColor: kit.palette.ground,
          gradient: {
            ...state.canvasBackground.gradient,
            ...gradPatch,
          },
        },
        layers: state.layers.map((l) =>
          l.id === activeLayer.id
            ? { ...l, params: { ...l.params, ...paramPatch } }
            : l,
        ),
        overlayCopy: {
          ...state.overlayCopy,
          footer: kit.name,
        },
        past,
        future: [],
      });
    } else {
      set({
        activeDemo: 'blank',
        canvasBackground: {
          ...state.canvasBackground,
          mode: 'gradient',
          solidColor: kit.palette.ground,
          gradient: {
            ...state.canvasBackground.gradient,
            ...gradPatch,
          },
        },
        overlayCopy: {
          ...state.overlayCopy,
          footer: kit.name,
        },
      });
    }
  },

  resetActiveLayerToDefaults() {
    const state = get();
    const activeLayer =
      state.layers.find((l) => l.id === state.selectedLayerId) ?? state.layers[0];
    if (!activeLayer) return;
    const effect = getEffectById(activeLayer.effectId);
    if (!effect) return;
    const past = [...state.past, cloneLayers(state.layers)].slice(-MAX_HISTORY);
    set({
      layers: state.layers.map((l) =>
        l.id === activeLayer.id
          ? { ...l, params: structuredClone(effect.defaults) }
          : l,
      ),
      past,
      future: [],
    });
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

  openBlankStudio() {
    set({
      view: 'studio',
      activeDemo: 'blank',
      sourceName:
        get().canvasBackground.mode === 'solid'
          ? 'Blank Canvas'
          : 'Gradient Canvas',
      layers: [],
      selectedLayerId: null,
      masksByLayerId: {},
    });
  },

  updateCanvasBackground(patch) {
    set((state) => ({
      activeDemo: 'blank',
      canvasBackground: {
        ...state.canvasBackground,
        ...patch,
      },
    }));
  },

  updateCanvasGradient(patch) {
    set((state) => ({
      activeDemo: 'blank',
      canvasBackground: {
        ...state.canvasBackground,
        mode: 'gradient',
        gradient: {
          ...state.canvasBackground.gradient,
          ...patch,
        },
      },
    }));
  },

  setSources({ master, working, name, activeDemo }) {
    const prevMaster = get().masterSource;
    const prevWorking = get().workingSource;
    if (prevMaster && prevMaster !== master) prevMaster.close();
    if (prevWorking && prevWorking !== working) prevWorking.close();
    clearEffectCaches();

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
