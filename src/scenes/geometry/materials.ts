// Original PBR-ish materials with a shared shader patch that drives construction progress
// (section-by-section reveal), design-preview ghosts, snow on upward-facing exterior surfaces,
// budget-category highlighting and a coordination (MEP) view dimmer.

import * as THREE from 'three';
import { floorTexture } from './textures';
import type { BudgetId } from '../../domain/types';

export const BUDGET_INDEX: Record<BudgetId, number> = {
  site: 0, structure: 1, seating: 2, athletics: 3, mep: 4, technology: 5, accessibility: 6, finishes: 7, management: 8, reserve: 9,
};

/** Global uniforms shared by every patched material. */
export const globalUniforms = {
  uSnow: { value: 0 },
  uHL: { value: new Array<number>(10).fill(0) },
  uDim: { value: 0 },
  uTime: { value: 0 },
  uFill: { value: 0.42 }, // indoor fill light (stands in for artificial lighting / bounce)
};
const noSnow = { value: 0 };

export interface GroupUniforms {
  uProgress: { value: number };
  uInvert: { value: number };
}

export interface MatSpec {
  color: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  exterior?: boolean; // receives snow on upward faces
  side?: THREE.Side;
  shadow?: boolean; // receives shadows (exterior only, so interiors stay lit)
  map?: THREE.Texture;
  /** Lazily created texture (canvas textures need a browser, so they are not built at import). */
  mapFn?: () => THREE.Texture;
  dimExempt?: boolean;
}

export const MATS: Record<string, MatSpec> = {
  grass: { color: '#6f8f4e', roughness: 0.95, exterior: true, shadow: true },
  existingField: { color: '#79a356', roughness: 0.95, exterior: true, shadow: true },
  line: { color: '#f4f4f0', roughness: 0.8, exterior: true },
  dirt: { color: '#8b6a4a', roughness: 1, exterior: true, shadow: true },
  dirtDark: { color: '#6d513a', roughness: 1, exterior: true, shadow: true },
  gravel: { color: '#a19b90', roughness: 1, exterior: true, shadow: true },
  gravelPlowed: { color: '#8f8a80', roughness: 1, shadow: true },
  asphalt: { color: '#4d5156', roughness: 0.9, exterior: true, shadow: true },
  paving: { color: '#c9c3b6', roughness: 0.85, exterior: true, shadow: true },
  pavingDark: { color: '#8f8a80', roughness: 0.85, exterior: true, shadow: true },
  concrete: { color: '#bdb9b0', roughness: 0.85, exterior: true, shadow: true },
  footing: { color: '#a8a49b', roughness: 0.9, exterior: true, shadow: true },
  precast: { color: '#c8c4ba', roughness: 0.8, exterior: true, shadow: true },
  steel: { color: '#6c7682', roughness: 0.55, metalness: 0.5, exterior: true, shadow: true },
  steelRed: { color: '#9b4a3a', roughness: 0.6, metalness: 0.3, exterior: true, shadow: true },
  navyPanel: { color: '#1d3d70', roughness: 0.5, metalness: 0.3, exterior: true, shadow: true },
  lightPanel: { color: '#d8dde3', roughness: 0.55, metalness: 0.2, exterior: true, shadow: true },
  brick: { color: '#8c5a48', roughness: 0.9, exterior: true, shadow: true },
  roof: { color: '#e4e4df', roughness: 0.8, exterior: true, shadow: true },
  glass: { color: '#8fb6d3', roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.32, exterior: false },
  glassInterior: { color: '#cfe3ef', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22 },
  seat: { color: '#1f3b6b', roughness: 0.5, exterior: true, shadow: true },
  companion: { color: '#3f86c8', roughness: 0.5, exterior: true, shadow: true },
  accessibleMark: { color: '#1d65a6', roughness: 0.7, exterior: true },
  rail: { color: '#9aa3ab', roughness: 0.35, metalness: 0.7, exterior: true, shadow: true },
  turf: { color: '#3f8a3e', roughness: 0.95, exterior: true, shadow: true },
  turfDark: { color: '#367b35', roughness: 0.95, exterior: true, shadow: true },
  runoff: { color: '#2f6f3a', roughness: 0.95, exterior: true, shadow: true },
  trackRed: { color: '#a9503e', roughness: 0.9, exterior: true },
  snowPile: { color: '#eef2f7', roughness: 0.9 },
  goal: { color: '#f4f4f2', roughness: 0.5, metalness: 0.2, exterior: true },
  goalpost: { color: '#f2c318', roughness: 0.45, metalness: 0.25, exterior: true },
  pylon: { color: '#f26b1d', roughness: 0.6 },
  net: { color: '#e8ecef', roughness: 1, transparent: true, opacity: 0.35, side: THREE.DoubleSide },
  galv: { color: '#9aa3ab', roughness: 0.45, metalness: 0.7, exterior: true, shadow: true },
  lamp: { color: '#f3f1e4', emissive: '#fff6d8', emissiveIntensity: 0.2, roughness: 0.3, dimExempt: true },
  scoreboard: { color: '#16202c', roughness: 0.5 },
  tree: { color: '#476b34', roughness: 0.95, exterior: true, shadow: true },
  trunk: { color: '#5b4632', roughness: 0.95, exterior: true },
  planter: { color: '#7d7a72', roughness: 0.9, exterior: true, shadow: true },
  fence: { color: '#8f979e', roughness: 0.6, metalness: 0.5, transparent: true, opacity: 0.55, exterior: true },
  fencePost: { color: '#7c858d', roughness: 0.5, metalness: 0.6, exterior: true },
  pipe: { color: '#2f7d4f', roughness: 0.5, emissive: '#0c2a19', emissiveIntensity: 0.2, dimExempt: true },
  pipeStorm: { color: '#5f6a74', roughness: 0.6 },
  duct: { color: '#4a90d9', roughness: 0.4, metalness: 0.3, emissive: '#0d2440', emissiveIntensity: 0.25, dimExempt: true },
  conduit: { color: '#ee7d22', roughness: 0.4, emissive: '#3b1a04', emissiveIntensity: 0.25, dimExempt: true },
  fire: { color: '#c8322b', roughness: 0.4, dimExempt: true },
  trench: { color: '#4a3a2b', roughness: 1, exterior: true },
  // Interiors (no snow, no shadow reception so rooms read as artificially lit)
  // Public floors: light blue with white joints, clearly different from walls, columns and soffits.
  concourseFloor: { color: '#ffffff', roughness: 0.55, mapFn: () => floorTexture('#9ec6e8', '#f8fbff', 2.4, 0.05, 11) },
  tileFloor: { color: '#ffffff', roughness: 0.4, mapFn: () => floorTexture('#b4d4ee', '#ffffff', 0.6, 0.012, 23) },
  baseTrim: { color: '#f7f9fb', roughness: 0.5 },
  quarryFloor: { color: '#9d5a49', roughness: 0.6 },
  sealedConcrete: { color: '#9ea1a3', roughness: 0.6 },
  rubberFloor: { color: '#2d3541', roughness: 0.9 },
  grayRubber: { color: '#4b515a', roughness: 0.9 },
  carpetFloor: { color: '#3a4a64', roughness: 1 },
  whiteWall: { color: '#eceef0', roughness: 0.9 },
  tileWall: { color: '#e2e6ea', roughness: 0.4 },
  blockWall: { color: '#cdccc5', roughness: 0.95 },
  navyWall: { color: '#22467e', roughness: 0.8 },
  grayWall: { color: '#a9afb7', roughness: 0.85 },
  ceiling: { color: '#f4f5f6', roughness: 0.95, emissive: '#c9ced6', emissiveIntensity: 0.35 },
  soffit: { color: '#d9dcdf', roughness: 0.9, side: THREE.DoubleSide },
  concourseWall: { color: '#d7d3cb', roughness: 0.85 },
  ceilingLight: { color: '#ffffff', emissive: '#fffaf0', emissiveIntensity: 0.9, dimExempt: true },
  lockerHome: { color: '#22457c', roughness: 0.45, metalness: 0.3 },
  lockerVisitor: { color: '#7f8892', roughness: 0.45, metalness: 0.3 },
  wood: { color: '#b88a56', roughness: 0.6 },
  stainless: { color: '#c9cdd1', roughness: 0.3, metalness: 0.8 },
  counterTop: { color: '#3e4a59', roughness: 0.4 },
  whiteboard: { color: '#fbfbfb', roughness: 0.3 },
  partition: { color: '#5b6b80', roughness: 0.5, metalness: 0.2 },
  fixture: { color: '#f7f8f8', roughness: 0.2 },
  table: { color: '#3f6a9a', roughness: 0.6 },
  screen: { color: '#0e1622', emissive: '#1c3c66', emissiveIntensity: 0.6, roughness: 0.3, dimExempt: true },
  desk: { color: '#d9d6cf', roughness: 0.6 },
  chair: { color: '#2a2f36', roughness: 0.7 },
  equipment: { color: '#8a959f', roughness: 0.5, metalness: 0.5 },
  equipmentBlue: { color: '#2e5d8f', roughness: 0.5, metalness: 0.3 },
  elevator: { color: '#b8bec5', roughness: 0.3, metalness: 0.8 },
  door: { color: '#3c5a80', roughness: 0.5 },
  doorFrame: { color: '#2a2f36', roughness: 0.5 },
  shutter: { color: '#a4abb3', roughness: 0.5, metalness: 0.5 },
  cooler: { color: '#e6e9ec', roughness: 0.4, metalness: 0.4 },
  amber: { color: '#f0a830', roughness: 0.5 },
  queueRail: { color: '#b0b6bc', roughness: 0.3, metalness: 0.8 },
  cushion: { color: '#2d4f86', roughness: 0.8 },
  rubberBlack: { color: '#1c1f24', roughness: 0.9 },
};

function patch(mat: THREE.Material, gu: GroupUniforms, spec: MatSpec, ghost: boolean) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uProgress = gu.uProgress;
    shader.uniforms.uInvert = gu.uInvert;
    shader.uniforms.uSnow = spec.exterior ? globalUniforms.uSnow : noSnow;
    shader.uniforms.uHL = globalUniforms.uHL;
    shader.uniforms.uDim = spec.dimExempt ? { value: 0 } : globalUniforms.uDim;
    shader.uniforms.uGhost = { value: ghost ? 1 : 0 };
    shader.uniforms.uFill = spec.exterior || spec.transparent ? { value: 0 } : globalUniforms.uFill;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aOrder;\nattribute float aBudget;\nvarying float vOrder;\nvarying float vBudget;\nvarying float vUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrder = aOrder;\nvBudget = aBudget;\nvUp = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz).y;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uProgress;\nuniform float uInvert;\nuniform float uSnow;\nuniform float uHL[10];\nuniform float uDim;\nuniform float uGhost;\nuniform float uFill;\nvarying float vOrder;\nvarying float vBudget;\nvarying float vUp;',
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uFill;')
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        float shown = uInvert > 0.5 ? step(uProgress + 0.00001, vOrder) : step(vOrder, uProgress + 0.00001);
        if (uGhost > 0.5) { if (shown > 0.5) discard; } else { if (shown < 0.5) discard; }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (uGhost < 0.5) {
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 0.985), uSnow * smoothstep(0.55, 0.92, vUp));
          if (uInvert < 0.5 && uProgress < 0.999 && vOrder > uProgress - 0.035) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.68, 0.22), 0.5);
          float hl = 0.0;
          for (int i = 0; i < 10; i++) { if (abs(float(i) - vBudget) < 0.5) hl = uHL[i]; }
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.74, 0.18), hl * 0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.65, 0.7), uDim * 0.75);
        }`,
      );
  };
  mat.customProgramCacheKey = () => `stadium-${spec.exterior ? 'x' : 'i'}-${ghost ? 'g' : 'm'}`;
}

const cache = new Map<string, THREE.MeshStandardMaterial>();

export function material(key: string, group: string, gu: GroupUniforms): THREE.MeshStandardMaterial {
  const ck = `${group}|${key}`;
  const hit = cache.get(ck);
  if (hit) return hit;
  const spec = MATS[key];
  if (!spec) throw new Error(`Unknown material ${key}`);
  const m = new THREE.MeshStandardMaterial({
    color: spec.color,
    roughness: spec.roughness ?? 0.8,
    metalness: spec.metalness ?? 0,
    emissive: spec.emissive ?? '#000000',
    emissiveIntensity: spec.emissiveIntensity ?? 1,
    transparent: spec.transparent ?? false,
    opacity: spec.opacity ?? 1,
    side: spec.side ?? THREE.FrontSide,
    depthWrite: !spec.transparent,
    map: spec.map ?? spec.mapFn?.() ?? null,
  });
  m.name = ck;
  patch(m, gu, spec, false);
  cache.set(ck, m);
  return m;
}

const ghostCache = new Map<string, THREE.MeshStandardMaterial>();
export function ghostMaterial(group: string, gu: GroupUniforms): THREE.MeshStandardMaterial {
  const hit = ghostCache.get(group);
  if (hit) return hit;
  const m = new THREE.MeshStandardMaterial({ color: '#6fb0ff', transparent: true, opacity: 0.16, depthWrite: false, roughness: 1, emissive: '#2a5a9a', emissiveIntensity: 0.4 });
  patch(m, gu, { color: '#6fb0ff' }, true);
  ghostCache.set(group, m);
  return m;
}

/** A standalone patched material with its own texture (signs, markings). */
export function texturedMaterial(map: THREE.Texture, gu: GroupUniforms, opts: Partial<MatSpec> = {}): THREE.MeshStandardMaterial {
  const spec: MatSpec = { color: '#ffffff', roughness: 0.7, ...opts, map };
  const m = new THREE.MeshStandardMaterial({
    color: spec.color,
    map,
    roughness: spec.roughness,
    metalness: spec.metalness ?? 0,
    transparent: spec.transparent ?? false,
    emissive: spec.emissive ?? '#000000',
    emissiveIntensity: spec.emissiveIntensity ?? 1,
    emissiveMap: spec.emissive ? map : null,
    side: spec.side ?? THREE.FrontSide,
  });
  patch(m, gu, spec, false);
  return m;
}

export function disposeMaterialCaches() {
  for (const m of cache.values()) m.dispose();
  for (const m of ghostCache.values()) m.dispose();
  cache.clear();
  ghostCache.clear();
}
