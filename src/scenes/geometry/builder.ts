// Part collector: every piece of geometry is tagged with its scene group, material, install
// order (0..1 within its group) and budget category, then merged into one draw call per
// group+material. Progress uniforms reveal parts section by section.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BudgetId, GroupId } from '../../domain/types';
import { BUDGET_INDEX, ghostMaterial, material, texturedMaterial, type GroupUniforms, type MatSpec } from './materials';

export const GROUP_BUDGET: Record<GroupId, BudgetId> = {
  'site.existing': 'site',
  'site.fence': 'site',
  'site.access': 'site',
  'site.grading': 'site',
  'site.utilities': 'site',
  'foundation.footings': 'structure',
  'foundation.slab': 'structure',
  'structure.steel': 'structure',
  'structure.risers': 'seating',
  'envelope.roof': 'structure',
  'envelope.walls': 'finishes',
  'mep.rough': 'mep',
  'mep.finish': 'mep',
  'interior.partitions': 'finishes',
  'interior.finishes': 'finishes',
  'seating.west': 'seating',
  'seating.east': 'seating',
  'field.base': 'athletics',
  'field.turf': 'athletics',
  'technology.scoreboard': 'technology',
  'technology.lighting': 'technology',
  landscape: 'site',
  commissioning: 'mep',
};

export type AnyGroup = GroupId | 'context';

export interface GroupHandle {
  id: AnyGroup;
  uniforms: GroupUniforms;
  root: THREE.Group;
  ghost: THREE.Group;
  loose: { obj: THREE.Object3D; order: number }[];
  bounds: THREE.Box3;
}

type PartKey = string;

function budgetIndex(group: AnyGroup, budget?: BudgetId): number {
  if (budget) return BUDGET_INDEX[budget];
  if (group === 'context') return 20;
  return BUDGET_INDEX[GROUP_BUDGET[group]];
}

export class Collector {
  private parts = new Map<PartKey, { group: AnyGroup; mat: string; geos: THREE.BufferGeometry[] }>();
  readonly groups = new Map<AnyGroup, GroupHandle>();
  readonly root = new THREE.Group();

  handle(group: AnyGroup): GroupHandle {
    let h = this.groups.get(group);
    if (!h) {
      const root = new THREE.Group();
      root.name = group;
      const ghost = new THREE.Group();
      ghost.name = `${group}#preview`;
      ghost.visible = false;
      h = { id: group, uniforms: { uProgress: { value: 1 }, uInvert: { value: group === 'site.existing' ? 1 : 0 } }, root, ghost, loose: [], bounds: new THREE.Box3() };
      this.groups.set(group, h);
      this.root.add(root, ghost);
    }
    return h;
  }

  /** Add a geometry already positioned in world space. */
  add(group: AnyGroup, mat: string, geo: THREE.BufferGeometry, order: number, budget?: BudgetId) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const n = g.attributes.position.count;
    g.setAttribute('aOrder', new THREE.Float32BufferAttribute(new Float32Array(n).fill(Math.max(0, Math.min(1, order))), 1));
    g.setAttribute('aBudget', new THREE.Float32BufferAttribute(new Float32Array(n).fill(budgetIndex(group, budget)), 1));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aOrder', 'aBudget'].includes(k)) g.deleteAttribute(k);
    const key = `${group}|${mat}`;
    let e = this.parts.get(key);
    if (!e) {
      e = { group, mat, geos: [] };
      this.parts.set(key, e);
    }
    e.geos.push(g);
    if (geo !== g) geo.dispose();
  }

  box(group: AnyGroup, mat: string, w: number, h: number, d: number, x: number, y: number, z: number, order: number, rotY = 0, budget?: BudgetId) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rotY) g.rotateY(rotY);
    g.translate(x, y + h / 2, z);
    this.add(group, mat, g, order, budget);
  }

  /** Box spanning explicit min/max corners. */
  span(group: AnyGroup, mat: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, order: number, budget?: BudgetId) {
    const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    this.add(group, mat, g, order, budget);
  }

  cyl(group: AnyGroup, mat: string, r0: number, r1: number, h: number, x: number, y: number, z: number, order: number, seg = 10, budget?: BudgetId) {
    const g = new THREE.CylinderGeometry(r1, r0, h, seg);
    g.translate(x, y + h / 2, z);
    this.add(group, mat, g, order, budget);
  }

  /** A bar between two points with square section. */
  beam(group: AnyGroup, mat: string, a: THREE.Vector3, b: THREE.Vector3, size: number, order: number, budget?: BudgetId) {
    const len = a.distanceTo(b);
    const g = new THREE.BoxGeometry(size, size, len);
    const m = new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0));
    if (Math.abs(b.x - a.x) < 1e-6 && Math.abs(b.z - a.z) < 1e-6) m.lookAt(a, b, new THREE.Vector3(0, 0, 1));
    g.applyMatrix4(m);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    g.translate(mid.x, mid.y, mid.z);
    this.add(group, mat, g, order, budget);
  }

  /** Horizontal plane (y up) covering a rect. */
  plane(group: AnyGroup, mat: string, x0: number, z0: number, x1: number, z1: number, y: number, order: number, budget?: BudgetId) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    // World-space UVs in meters, so tiled floor textures line up across rooms and doorways.
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k), -pos.getZ(k));
    this.add(group, mat, g, order, budget);
  }

  /** Mesh with its own material (e.g. textured sign). Visible when progress >= order. */
  loose(group: AnyGroup, obj: THREE.Object3D, order: number) {
    const h = this.handle(group);
    obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        const geo = m.geometry;
        const n = geo.attributes.position.count;
        if (!geo.attributes.aOrder) geo.setAttribute('aOrder', new THREE.Float32BufferAttribute(new Float32Array(n).fill(0), 1));
        if (!geo.attributes.aBudget) geo.setAttribute('aBudget', new THREE.Float32BufferAttribute(new Float32Array(n).fill(budgetIndex(group)), 1));
      }
    });
    h.root.add(obj);
    h.loose.push({ obj, order });
  }

  sign(group: AnyGroup, tex: THREE.Texture, w: number, h: number, x: number, y: number, z: number, rotY: number, order: number, opts: Partial<MatSpec> = {}) {
    const g = new THREE.PlaneGeometry(w, h);
    const mesh = new THREE.Mesh(g, texturedMaterial(tex, this.handle(group).uniforms, opts));
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.name = `sign:${group}`;
    this.loose(group, mesh, order);
    return mesh;
  }

  finalize() {
    for (const { group, mat, geos } of this.parts.values()) {
      const h = this.handle(group);
      const merged = mergeGeometries(geos, false);
      if (!merged) throw new Error(`merge failed ${group} ${mat}`);
      geos.forEach((g) => g.dispose());
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      const m = material(mat, group, h.uniforms);
      const mesh = new THREE.Mesh(merged, m);
      mesh.name = `${group}:${mat}`;
      const spec = m.transparent;
      mesh.castShadow = !spec && !group.startsWith('field') && !group.startsWith('site') && group !== 'context' && !['line', 'grass', 'paving', 'pavingDark', 'asphalt'].includes(mat);
      mesh.receiveShadow = true;
      mesh.userData.interior = !['grass', 'existingField', 'line', 'dirt', 'dirtDark', 'gravel', 'asphalt', 'paving', 'pavingDark', 'concrete', 'footing', 'precast', 'steel', 'navyPanel', 'lightPanel', 'roof', 'seat', 'companion', 'rail', 'turf', 'turfDark', 'runoff', 'galv', 'tree', 'planter', 'brick'].includes(mat);
      if (mesh.userData.interior) mesh.receiveShadow = false;
      h.root.add(mesh);
      if (group === 'context') {
        h.bounds.union(merged.boundingBox!);
        continue;
      }
      const ghost = new THREE.Mesh(merged, ghostMaterial(group, h.uniforms));
      ghost.name = `${group}:${mat}#preview`;
      ghost.renderOrder = 5;
      h.ghost.add(ghost);
      h.bounds.union(merged.boundingBox!);
    }
    this.parts.clear();
    for (const h of this.groups.values()) {
      for (const l of h.loose) h.bounds.expandByObject(l.obj);
    }
  }
}
