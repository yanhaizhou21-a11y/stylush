import type { GradientType } from './blankCanvas';

export interface GradientOrbPreset {
  id: string;
  label: string;
  stops: string[];
  type: GradientType;
  angle: number;
}

export interface TwoTonePreset {
  id: string;
  label: string;
  from: string;
  to: string;
}

export const GRADIENT_ORB_PRESETS: ReadonlyArray<GradientOrbPreset> = [
  { id: 'ember', label: 'Ember', stops: ['#ff4a00', '#8a63ff', '#214aff'], type: 'mesh', angle: 135 },
  { id: 'silk', label: 'Silk', stops: ['#fef3e2', '#f7b2bd', '#7b8cde'], type: 'mesh', angle: 120 },
  { id: 'projector', label: 'Projector', stops: ['#0a1030', '#2a6bff', '#9fc4ff', '#ffd7ec'], type: 'linear', angle: 145 },
  { id: 'horizon', label: 'Horizon', stops: ['#09122c', '#214d7c', '#ff9e6d', '#ffe6c7'], type: 'linear', angle: 180 },
  { id: 'arcs', label: 'Arcs', stops: ['#101828', '#3e54d3', '#4f9da6', '#d9f8c4'], type: 'radial', angle: 90 },
  { id: 'biolume', label: 'Biolume', stops: ['#042a3a', '#0a6e7c', '#26b6a5', '#d7f266'], type: 'mesh', angle: 140 },
  { id: 'rose-etch', label: 'Rose Etch', stops: ['#0c080d', '#6e2d4c', '#db8aa6', '#ffe4ee'], type: 'mesh', angle: 45 },
  { id: 'nocturne', label: 'Nocturne', stops: ['#080707', '#23416b', '#e86a68', '#d8a648'], type: 'conic', angle: 160 },
  { id: 'luma', label: 'Luma', stops: ['#ffffff', '#e6ecff', '#a8bfff', '#5967ff'], type: 'radial', angle: 90 },
  { id: 'bloom', label: 'Bloom', stops: ['#ff88b2', '#ffb88c', '#fff3c4'], type: 'mesh', angle: 110 },
  { id: 'plum', label: 'Plum', stops: ['#1e102e', '#692a6d', '#d16ba5'], type: 'linear', angle: 135 },
  { id: 'lime', label: 'Lime', stops: ['#0a1f14', '#1e7844', '#b5f351'], type: 'linear', angle: 150 },
  { id: 'sky', label: 'Sky', stops: ['#e8f4ff', '#8bc6fc', '#2968d8'], type: 'linear', angle: 165 },
  { id: 'nostalgia', label: 'Nostalgia', stops: ['#2e241f', '#8c533e', '#e5a97c', '#f5e6cc'], type: 'mesh', angle: 125 },
  { id: 'mono', label: 'Mono', stops: ['#0b0c10', '#484c59', '#d2d4dc', '#ffffff'], type: 'linear', angle: 135 },
  { id: 'void', label: 'Void', stops: ['#020204', '#161724', '#383d5e'], type: 'radial', angle: 180 },
  { id: 'sand', label: 'Sand', stops: ['#f7f3eb', '#e2d4bc', '#b0936f'], type: 'linear', angle: 135 },
  { id: 'iris', label: 'Iris', stops: ['#2d1b69', '#6d52c7', '#c4b5fd', '#f5f3ff'], type: 'mesh', angle: 120 },
  { id: 'circuit', label: 'Circuit', stops: ['#051014', '#0f5156', '#3fcb7f'], type: 'linear', angle: 130 },
  { id: 'signal', label: 'Signal', stops: ['#190b0c', '#b91c1c', '#fb923c', '#fef08a'], type: 'mesh', angle: 145 },
];

export const TWO_TONE_PRESETS: ReadonlyArray<TwoTonePreset> = [
  { id: 'lime-plum', label: 'Lime / Plum', from: '#d4ff52', to: '#3a1647' },
  { id: 'signal-red', label: 'Signal', from: '#ff3b30', to: '#111321' },
  { id: 'plum-pink', label: 'Plum / Pink', from: '#4b164c', to: '#ff9ec4' },
  { id: 'yellow-plum', label: 'Yellow / Plum', from: '#fde047', to: '#431259' },
  { id: 'orange-ink', label: 'Orange', from: '#ff6b2c', to: '#1c1917' },
  { id: 'board-yellow', label: 'Board Yellow', from: '#facc15', to: '#18181b' },
  { id: 'navy-white', label: 'Navy / White', from: '#0f2447', to: '#f8fafc' },
  { id: 'sky-cobalt', label: 'Sky', from: '#bae6fd', to: '#1e3a8a' },
  { id: 'mono-contrast', label: 'Mono', from: '#ffffff', to: '#111321' },
  { id: 'paper-ink', label: 'Paper', from: '#f4f3ef', to: '#2e2b27' },
  { id: 'circuit-mint', label: 'Circuit', from: '#3fcb7f', to: '#071a14' },
  { id: 'lime-black', label: 'Lime / Black', from: '#a3e635', to: '#050608' },
];
