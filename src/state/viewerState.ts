import { create } from 'zustand';
import type { BudgetId, WeatherMode } from '../domain/types';
import type { Level } from '../scenes/layout';

export type CameraPreset = 'home' | 'top' | 'approach' | 'stand' | 'focus' | 'press' | 'field';
export type Compare = 'none' | 'existing' | 'completed';

export interface Layers {
  context: boolean;
  limits: boolean;
  preview: boolean;
  coordination: boolean;
  roofCutaway: boolean;
  expansion: boolean;
  labels: boolean;
  equipment: boolean;
}

export const DEFAULT_LAYERS: Layers = {
  context: true,
  limits: true,
  preview: false,
  coordination: false,
  roofCutaway: false,
  expansion: false,
  labels: true,
  equipment: true,
};

export interface ViewerState {
  month: number;
  weather: WeatherMode;
  playing: boolean;
  speed: 0.5 | 1 | 2 | 4;
  loop: boolean;
  showPrecip: boolean;
  layers: Layers;
  compare: Compare;
  highlightBudget: BudgetId | null;
  focusGroup: string | null;
  camera: { preset: CameraPreset; nonce: number };
  engaged: boolean;
  set: (p: Partial<ViewerState>) => void;
  setLayer: (k: keyof Layers, v: boolean) => void;
  setMonth: (m: number) => void;
  requestCamera: (preset: CameraPreset) => void;
  reset: () => void;
}

const defaults = {
  month: 0,
  weather: 'normal' as WeatherMode,
  playing: false,
  speed: 1 as const,
  loop: false,
  showPrecip: true,
  layers: DEFAULT_LAYERS,
  compare: 'none' as Compare,
  highlightBudget: null,
  focusGroup: null,
};

export const useViewer = create<ViewerState>((set) => ({
  ...defaults,
  camera: { preset: 'home', nonce: 0 },
  engaged: false,
  set: (p) => set(p),
  setLayer: (k, v) => set((s) => ({ layers: { ...s.layers, [k]: v } })),
  setMonth: (m) => set({ month: Math.max(0, Math.min(47, Math.round(m))) }),
  requestCamera: (preset) => set((s) => ({ camera: { preset, nonce: s.camera.nonce + 1 } })),
  reset: () => set((s) => ({ ...defaults, layers: { ...DEFAULT_LAYERS }, camera: { preset: 'home', nonce: s.camera.nonce + 1 } })),
}));

export type TourMode = 'aerial' | 'guided' | 'walk';

export interface TourState {
  mode: TourMode;
  stopId: string | null;
  eye: 'standing' | 'seated';
  level: Level;
  featureId: string | null;
  transition: string | null; // label of an in-progress transition (e.g., elevator)
  traveling: boolean; // a guided route between stops is in progress
  labels: boolean; // campus context labels in the tour's aerial view (off by default for immersion)
  message: string | null;
  help: boolean;
  pointerLock: boolean;
  season: 'summer' | 'winter';
  set: (p: Partial<TourState>) => void;
}

export const useTour = create<TourState>((set) => ({
  mode: 'aerial',
  stopId: null,
  eye: 'standing',
  level: 'ground',
  featureId: null,
  transition: null,
  traveling: false,
  labels: false,
  message: null,
  help: false,
  pointerLock: false,
  season: 'summer',
  set: (p) => set(p),
}));

/** Per-frame camera pose for the mini-map (mutable; read in rAF, never triggers React renders). */
export const livePose = { x: -50, y: 0, z: 54, yaw: 0, level: 'ground' as Level, eye: false };

/** The tour's full-viewer fade (elevator rides, entering buildings, skips). Opacity is set directly, never through React. */
export const tourVeil = { el: null as HTMLDivElement | null };

export function setVeil(opacity: number) {
  const el = tourVeil.el;
  if (!el) return;
  el.style.transition = 'none';
  el.style.opacity = String(opacity);
  el.style.pointerEvents = opacity > 0.05 ? 'auto' : 'none';
}

export function fadeVeil(to: number, ms: number): Promise<void> {
  const el = tourVeil.el;
  if (!el) return Promise.resolve();
  el.style.transition = `opacity ${ms}ms ease`;
  el.style.opacity = String(to);
  el.style.pointerEvents = to > 0.05 ? 'auto' : 'none';
  return new Promise((r) => setTimeout(r, ms));
}

/** Walk-control input from on-screen buttons. */
export const walkInput = { forward: 0, strafe: 0, turn: 0 };
