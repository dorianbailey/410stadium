import * as THREE from 'three';
import type { Collector } from './builder';
import type { GroupId } from '../../domain/types';
import { CORE_TOWER, doors, ESB, openings, PRESS, PRESS_FLOOR_Y, ROOF_Y, TUNNEL_EXT, TW, walls, WSB, type Rect, type Wall } from '../layout';

interface Gap {
  a: number;
  b: number;
  y0: number;
  y1: number;
}

function overlaps(r: Rect, w: Rect): boolean {
  return r[0] < w[2] && w[0] < r[2] && r[1] < w[3] && w[1] < r[3];
}

/** Openings (doors + counters/windows) that cut through a wall, along its long axis. */
function gapsFor(w: Wall): Gap[] {
  const alongX = w.rect[2] - w.rect[0] > w.rect[3] - w.rect[1];
  const gaps: Gap[] = [];
  for (const d of doors) {
    if (!overlaps(d.rect, w.rect)) continue;
    if (d.floorY > w.y1 || d.floorY + d.height < w.y0) continue;
    gaps.push({ a: alongX ? d.rect[0] : d.rect[1], b: alongX ? d.rect[2] : d.rect[3], y0: d.floorY, y1: d.floorY + d.height });
  }
  for (const o of openings) {
    if (o.wallId !== w.id) continue;
    gaps.push({ a: alongX ? o.rect[0] : o.rect[1], b: alongX ? o.rect[2] : o.rect[3], y0: o.y0, y1: o.y1 });
  }
  return gaps.sort((p, q) => p.a - q.a);
}

/** Emit wall boxes with rectangular openings cut out. Returns gaps for trim/glazing. */
export function wallWithOpenings(c: Collector, group: GroupId, mat: string, w: Wall, order: number, gaps = gapsFor(w)) {
  const [x0, z0, x1, z1] = w.rect;
  const alongX = x1 - x0 > z1 - z0;
  const lo = alongX ? x0 : z0;
  const hi = alongX ? x1 : z1;
  const emit = (a: number, b: number, y0: number, y1: number) => {
    if (b - a < 0.01 || y1 - y0 < 0.01) return;
    if (alongX) c.span(group, mat, a, y0, z0, b, y1, z1, order);
    else c.span(group, mat, x0, y0, a, x1, y1, b, order);
  };
  let cur = lo;
  for (const g of gaps) {
    const a = Math.max(lo, g.a);
    const b = Math.min(hi, g.b);
    emit(cur, a, w.y0, w.y1);
    emit(a, b, w.y0, Math.max(w.y0, g.y0));
    emit(a, b, Math.min(w.y1, g.y1), w.y1);
    cur = Math.max(cur, b);
  }
  emit(cur, hi, w.y0, w.y1);
  return gaps;
}

const EXTERIOR_MAT: Record<string, string> = { wsb: 'lightPanel', tw: 'navyPanel', esb: 'lightPanel', press: 'navyPanel', core: 'navyPanel', tunnel: 'concrete' };

function zOrder(rect: Rect, building: string): number {
  const zc = (rect[1] + rect[3]) / 2;
  const base = building === 'tw' ? 0.0 : building === 'wsb' ? 0.2 : building === 'esb' ? 0.5 : building === 'press' || building === 'core' ? 0.75 : 0.4;
  return Math.min(1, base + ((zc + 60) / 120) * 0.2);
}

export function buildWalls(c: Collector) {
  for (const w of walls) {
    if (w.kind === 'understand') continue; // built with the stand envelope
    if (w.kind === 'glass') {
      const group: GroupId = w.id === 'pb-glass' ? 'envelope.walls' : 'interior.partitions';
      const gaps = gapsFor(w);
      // solid sill/head around windows, glass in the openings
      wallWithOpenings(c, group, w.id === 'pb-glass' ? 'navyPanel' : 'partition', w, 0.8, gaps.length ? gaps : [{ a: -1e9, b: 1e9, y0: w.y0 + 0.9, y1: w.y1 - 0.1 }]);
      const [x0, z0, x1, z1] = w.rect;
      const alongX = x1 - x0 > z1 - z0;
      const gs = gaps.length ? gaps : [{ a: alongX ? x0 : z0, b: alongX ? x1 : z1, y0: w.y0 + 0.9, y1: w.y1 - 0.1 }];
      for (const g of gs) {
        if (alongX) c.span(group, 'glass', g.a, g.y0, (z0 + z1) / 2 - 0.02, g.b, g.y1, (z0 + z1) / 2 + 0.02, 0.85);
        else c.span(group, 'glass', (x0 + x1) / 2 - 0.02, g.y0, g.a, (x0 + x1) / 2 + 0.02, g.y1, g.b, 0.85);
        // mullions
        const n = Math.max(1, Math.round((g.b - g.a) / 1.5));
        for (let i = 0; i <= n; i++) {
          const p = g.a + ((g.b - g.a) * i) / n;
          if (alongX) c.span(group, 'doorFrame', p - 0.03, g.y0, z0, p + 0.03, g.y1, z1, 0.85);
          else c.span(group, 'doorFrame', x0, g.y0, p - 0.03, x1, g.y1, p + 0.03, 0.85);
        }
      }
      continue;
    }
    if (w.kind === 'partition') {
      wallWithOpenings(c, 'interior.partitions', 'blockWall', w, zOrder(w.rect, w.building) * 0.9 + 0.05);
      continue;
    }
    const mat = EXTERIOR_MAT[w.building] ?? 'lightPanel';
    wallWithOpenings(c, 'envelope.walls', mat, w, zOrder(w.rect, w.building));
  }
  // Parapet accent band on the support buildings and team wing
  for (const [b, mat] of [[WSB, 'navyPanel'], [ESB, 'navyPanel'], [TW, 'lightPanel']] as [Rect, string][]) {
    c.span('envelope.walls', mat, b[0] - 0.05, ROOF_Y - 0.5, b[1] - 0.05, b[2] + 0.05, ROOF_Y + 0.35, b[1] + 0.25, 0.6);
    c.span('envelope.walls', mat, b[0] - 0.05, ROOF_Y - 0.5, b[3] - 0.25, b[2] + 0.05, ROOF_Y + 0.35, b[3] + 0.05, 0.6);
    c.span('envelope.walls', mat, b[0] - 0.05, ROOF_Y - 0.5, b[1], b[0] + 0.25, ROOF_Y + 0.35, b[3], 0.6);
    c.span('envelope.walls', mat, b[2] - 0.25, ROOF_Y - 0.5, b[1], b[2] + 0.05, ROOF_Y + 0.35, b[3], 0.6);
  }
  // Glazing in service counters / clerestory windows
  for (const o of openings) {
    if (o.kind !== 'window' || o.wallId === 'pb-glass') continue;
    const [x0, z0, x1, z1] = o.rect;
    const alongX = x1 - x0 > z1 - z0;
    if (alongX) c.span('envelope.walls', 'glass', x0, o.y0, (z0 + z1) / 2 - 0.03, x1, o.y1, (z0 + z1) / 2 + 0.03, 0.9);
    else c.span('envelope.walls', 'glass', (x0 + x1) / 2 - 0.03, o.y0, z0, (x0 + x1) / 2 + 0.03, o.y1, z1, 0.9);
  }
}

/** Slabs on grade for buildings and concourses; light tower and scoreboard bases. */
export function buildSlabs(c: Collector) {
  const slabs: [Rect, number][] = [
    [TW, 0.05],
    [[WSB[0], WSB[1], WSB[2], 0], 0.2],
    [[WSB[0], 0, WSB[2], WSB[3]], 0.3],
    [[-60, -28.6, -50, 0], 0.35],
    [[-60, 0, -50, 28.6], 0.4],
    [[50, -28.6, 60, 0], 0.6],
    [[50, 0, 60, 28.6], 0.65],
    [[ESB[0], ESB[1], ESB[2], 0], 0.7],
    [[ESB[0], 0, ESB[2], ESB[3]], 0.75],
    [TUNNEL_EXT, 0.1],
  ];
  for (const [r, o] of slabs) c.span('foundation.slab', 'concrete', r[0], 0, r[1], r[2], 0.15, r[3], o);
  // Grade beams under the stand front walls
  for (const s of [-1, 1]) c.span('foundation.slab', 'concrete', s * 39.3 - 0.4, 0, -28.6, s * 39.3 + 0.4, 0.4, 28.6, s < 0 ? 0.45 : 0.85);
}

function perimeterPosts(r: Rect, step: number): [number, number][] {
  const pts: [number, number][] = [];
  const nx = Math.max(1, Math.round((r[2] - r[0]) / step));
  const nz = Math.max(1, Math.round((r[3] - r[1]) / step));
  for (let i = 0; i <= nx; i++) {
    const x = r[0] + 0.15 + ((r[2] - r[0] - 0.3) * i) / nx;
    pts.push([x, r[1] + 0.15], [x, r[3] - 0.15]);
  }
  for (let j = 1; j < nz; j++) {
    const z = r[1] + 0.15 + ((r[3] - r[1] - 0.3) * j) / nz;
    pts.push([r[0] + 0.15, z], [r[2] - 0.15, z]);
  }
  return pts;
}

export function buildBuildingFrames(c: Collector) {
  const buildings: [Rect, number, number][] = [
    [TW, 0.0, ROOF_Y - 0.4],
    [WSB, 0.2, ROOF_Y - 0.4],
    [ESB, 0.55, ROOF_Y - 0.4],
  ];
  for (const [r, base, h] of buildings) {
    const posts = perimeterPosts(r, 6);
    posts.forEach(([x, z]) => {
      const order = base + ((z - r[1]) / (r[3] - r[1])) * 0.2;
      c.box('foundation.footings', 'footing', 1.0, 0.6, 1.0, x, 0, z, Math.min(1, order));
      c.span('structure.steel', 'steel', x - 0.13, 0.15, z - 0.13, x + 0.13, h, z + 0.13, Math.min(1, order));
    });
    // roof beams spanning the short direction
    const alongZ = r[3] - r[1] > r[2] - r[0];
    const n = Math.round((alongZ ? r[3] - r[1] : r[2] - r[0]) / 6);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const order = Math.min(1, base + t * 0.2 + 0.01);
      if (alongZ) {
        const z = r[1] + 0.2 + (r[3] - r[1] - 0.4) * t;
        c.span('structure.steel', 'steel', r[0], h - 0.45, z - 0.1, r[2], h, z + 0.1, order);
      } else {
        const x = r[0] + 0.2 + (r[2] - r[0] - 0.4) * t;
        c.span('structure.steel', 'steel', x - 0.1, h - 0.45, r[1], x + 0.1, h, r[3], order);
      }
    }
  }
  // Press box: columns from the support-building roof, floor beams and floor slab
  const px = [PRESS[0] + 0.3, PRESS[2] - 0.3];
  const pz = [-9, -4.5, 0, 4.5, 9];
  for (const x of px) for (const z of pz) c.span('structure.steel', 'steel', x - 0.15, ROOF_Y, z - 0.15, x + 0.15, PRESS_FLOOR_Y - 0.2, z + 0.15, 0.85);
  for (const z of pz) c.span('structure.steel', 'steel', PRESS[0], PRESS_FLOOR_Y - 0.6, z - 0.12, PRESS[2], PRESS_FLOOR_Y - 0.2, z + 0.12, 0.88);
  c.span('structure.steel', 'concrete', PRESS[0], PRESS_FLOOR_Y - 0.2, PRESS[1], PRESS[2], PRESS_FLOOR_Y, PRESS[3], 0.92);
  // Core tower frame and press-lobby floor
  const ct = CORE_TOWER;
  for (const [x, z] of [[ct[0], ct[1]], [ct[2], ct[1]], [ct[0], ct[3]], [ct[2], ct[3]]] as [number, number][])
    c.span('structure.steel', 'steel', x - 0.15, 0.15, z - 0.15, x + 0.15, 13.4, z + 0.15, 0.8);
  c.span('structure.steel', 'concrete', ct[0], PRESS_FLOOR_Y - 0.2, ct[1], ct[2], PRESS_FLOOR_Y, ct[3], 0.93);
}

export function buildRoofs(c: Collector) {
  const roofs: [Rect, number, number][] = [
    [TW, 0.0, ROOF_Y],
    [WSB, 0.25, ROOF_Y],
    [ESB, 0.5, ROOF_Y],
  ];
  for (const [r, base, y] of roofs) {
    const n = Math.round((r[3] - r[1]) / 6);
    for (let i = 0; i < n; i++) {
      const z0 = r[1] + ((r[3] - r[1]) * i) / n;
      const z1 = r[1] + ((r[3] - r[1]) * (i + 1)) / n;
      c.span('envelope.roof', 'roof', r[0], y - 0.4, z0, r[2], y, z1, Math.min(1, base + (i / n) * 0.2));
    }
    // rooftop mechanical units
    if (r === WSB) {
      c.span('envelope.roof', 'equipment', -70, y, 14, -66, y + 1.6, 18, 0.45);
      c.span('envelope.roof', 'equipment', -70, y, -24, -67, y + 1.4, -20, 0.45);
    }
  }
  // Press box roof with field-side canopy
  c.span('envelope.roof', 'roof', PRESS[0] - 0.1, 13.2, PRESS[1] - 0.1, PRESS[2] + 1.4, 13.55, PRESS[3] + 0.1, 0.85);
  c.span('envelope.roof', 'navyPanel', PRESS[2] + 1.2, 12.9, PRESS[1] - 0.1, PRESS[2] + 1.45, 13.55, PRESS[3] + 0.1, 0.86);
  c.span('envelope.roof', 'roof', CORE_TOWER[0] - 0.1, 13.4, CORE_TOWER[1] - 0.1, CORE_TOWER[2] + 0.1, 13.75, CORE_TOWER[3], 0.86);
  // Team tunnel canopy
  c.span('envelope.roof', 'navyPanel', TUNNEL_EXT[0], 3.2, TUNNEL_EXT[1] - 0.3, TUNNEL_EXT[2] + 0.6, 3.5, TUNNEL_EXT[3] + 0.3, 0.1);
}

/** Exterior door leaves, frames and canopies (finishes). */
export function buildDoorTrim(c: Collector) {
  for (const d of doors) {
    const [x0, z0, x1, z1] = d.rect;
    const alongZ = x1 - x0 < z1 - z0;
    const y0 = d.floorY;
    const y1 = d.floorY + d.height;
    const order = 0.9;
    // frame (head + jambs)
    if (alongZ) {
      c.span('interior.finishes', 'doorFrame', x0, y1, z0 - 0.05, x1, y1 + 0.08, z1 + 0.05, order);
      c.span('interior.finishes', 'doorFrame', x0, y0, z0 - 0.08, x1, y1, z0, order);
      c.span('interior.finishes', 'doorFrame', x0, y0, z1, x1, y1, z1 + 0.08, order);
    } else {
      c.span('interior.finishes', 'doorFrame', x0 - 0.05, y1, z0, x1 + 0.05, y1 + 0.08, z1, order);
      c.span('interior.finishes', 'doorFrame', x0 - 0.08, y0, z0, x0, y1, z1, order);
      c.span('interior.finishes', 'doorFrame', x1, y0, z0, x1 + 0.08, y1, z1, order);
    }
    if (d.leaf === 'open') {
      // leaf swung open 90°, against the wall
      const w = alongZ ? z1 - z0 : x1 - x0;
      if (alongZ) c.span('interior.finishes', 'door', x0 - w * 0.9, y0, z1 + 0.02, x0, y1 - 0.05, z1 + 0.06, order);
      else c.span('interior.finishes', 'door', x1 + 0.02, y0, z0 - w * 0.9, x1 + 0.06, y1 - 0.05, z0, order);
    }
  }
}

export function rectCenter(r: Rect): THREE.Vector3 {
  return new THREE.Vector3((r[0] + r[2]) / 2, 0, (r[1] + r[3]) / 2);
}
