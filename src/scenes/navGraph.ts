// Walkability, collision-safe movement and A* routing derived from layout.ts.
// The camera can only occupy points that lie on a walk surface with continuous height,
// so walk mode cannot pass through walls or sink through floors.

import { doors, furniture, groundObstacles, insideRect, NAV_BOUNDS, rooms, surfaces, verticalLinks, type Level, type Rect } from './layout';

export const BODY_R = 0.3;
export const STEP_UP = 0.45;
export const STEP_DOWN = 0.55;

export interface WalkHit {
  y: number;
  level: Level;
  zone: string;
  id: string;
}

const walkRooms = rooms.filter((r) => r.walkable);

function inPadded(r: Rect, pad: Rect, x: number, z: number): boolean {
  return x >= r[0] + pad[0] && z >= r[1] + pad[1] && x <= r[2] - pad[2] && z <= r[3] - pad[3];
}

function doorRect(d: (typeof doors)[number]): Rect {
  const [x0, z0, x1, z1] = d.rect;
  const alongZ = x1 - x0 < z1 - z0; // wall runs along z, opening width along z
  return alongZ ? [x0 - 0.75, z0 + BODY_R, x1 + 0.75, z1 - BODY_R] : [x0 + BODY_R, z0 - 0.75, x1 - BODY_R, z1 + 0.75];
}

// ---- Spatial index (4 m buckets) so walkability checks stay fast for A* and walking ----
const B = 4;
const [IX0, IZ0, IX1, IZ1] = NAV_BOUNDS;
const BNX = Math.ceil((IX1 - IX0) / B);
const BNZ = Math.ceil((IZ1 - IZ0) / B);
interface Bucket {
  rooms: number[];
  doors: number[];
  surfaces: number[];
  obstacles: number[];
  furniture: number[];
}
let buckets: Bucket[] | null = null;
const DOOR_RECTS = doors.map(doorRect);

function index(): Bucket[] {
  if (buckets) return buckets;
  const bs: Bucket[] = Array.from({ length: BNX * BNZ }, () => ({ rooms: [], doors: [], surfaces: [], obstacles: [], furniture: [] }));
  const put = (r: Rect, key: keyof Bucket, i: number) => {
    const i0 = Math.max(0, Math.floor((r[0] - 1 - IX0) / B));
    const i1 = Math.min(BNX - 1, Math.floor((r[2] + 1 - IX0) / B));
    const j0 = Math.max(0, Math.floor((r[1] - 1 - IZ0) / B));
    const j1 = Math.min(BNZ - 1, Math.floor((r[3] + 1 - IZ0) / B));
    for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) bs[j * BNX + k][key].push(i);
  };
  walkRooms.forEach((r, i) => put(r.rect, 'rooms', i));
  DOOR_RECTS.forEach((r, i) => put(r, 'doors', i));
  surfaces.forEach((s, i) => put(s.rect, 'surfaces', i));
  groundObstacles.forEach((o, i) => put(o, 'obstacles', i));
  furniture.forEach((f, i) => put(f.rect, 'furniture', i));
  buckets = bs;
  return bs;
}

const EMPTY: Bucket = { rooms: [], doors: [], surfaces: [], obstacles: [], furniture: [] };

function bucketAt(x: number, z: number): Bucket {
  const i = Math.floor((x - IX0) / B);
  const j = Math.floor((z - IZ0) / B);
  if (i < 0 || j < 0 || i >= BNX || j >= BNZ) return EMPTY;
  return index()[j * BNX + i];
}

function blockedByFurniture(b: Bucket, level: Level, x: number, z: number): boolean {
  for (const i of b.furniture) {
    const f = furniture[i];
    if (f.level === level && insideRect(f.rect, x, z, -BODY_R)) return true;
  }
  return false;
}

/** All walkable surfaces at (x, z), each with its floor height. */
export function walkSurfacesAt(x: number, z: number): WalkHit[] {
  const b = bucketAt(x, z);
  const hits: WalkHit[] = [];
  for (const i of b.rooms) {
    const r = walkRooms[i];
    if (insideRect(r.rect, x, z, BODY_R) && !blockedByFurniture(b, r.level, x, z)) hits.push({ y: r.floorY, level: r.level, zone: r.zone, id: r.id });
  }
  for (const i of b.doors) {
    const d = doors[i];
    if (insideRect(DOOR_RECTS[i], x, z) && !blockedByFurniture(b, d.level, x, z)) hits.push({ y: d.floorY, level: d.level, zone: 'door', id: d.id });
  }
  for (const i of b.surfaces) {
    const s = surfaces[i];
    if (inPadded(s.rect, s.pad ?? [0, 0, 0, 0], x, z)) hits.push({ y: s.y(x, z), level: s.level, zone: s.zone, id: s.id });
  }
  if (insideRect(NAV_BOUNDS, x, z) && !hits.some((h) => h.level === 'ground' && h.y === 0)) {
    let blocked = false;
    for (const i of b.obstacles) {
      if (insideRect(groundObstacles[i], x, z, -BODY_R)) {
        blocked = true;
        break;
      }
    }
    if (!blocked) hits.push({ y: 0, level: 'ground', zone: 'exterior', id: 'exterior' });
  }
  // Deduplicate near-identical heights (overlapping room/door rects).
  const out: WalkHit[] = [];
  for (const h of hits) if (!out.some((o) => Math.abs(o.y - h.y) < 0.05)) out.push(h);
  return out;
}

/** The surface reachable from height y at (x, z), honoring step limits; null if blocked. */
export function surfaceFrom(x: number, z: number, y: number): WalkHit | null {
  let best: WalkHit | null = null;
  for (const h of walkSurfacesAt(x, z)) {
    const dy = h.y - y;
    if (dy > STEP_UP || dy < -STEP_DOWN) continue;
    if (!best || Math.abs(h.y - y) < Math.abs(best.y - y)) best = h;
  }
  return best;
}

/** Collision-safe move with wall sliding. Returns the new position or the old one. */
export function tryMove(pos: { x: number; y: number; z: number }, dx: number, dz: number): { x: number; y: number; z: number; moved: boolean } {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.15));
  let { x, y, z } = pos;
  let moved = false;
  for (let i = 0; i < steps; i++) {
    const sx = dx / steps;
    const sz = dz / steps;
    let h = surfaceFrom(x + sx, z + sz, y);
    if (h) {
      x += sx;
      z += sz;
      y = h.y;
      moved = true;
      continue;
    }
    h = surfaceFrom(x + sx, z, y);
    if (h && Math.abs(sx) > 1e-4) {
      x += sx;
      y = h.y;
      moved = true;
      continue;
    }
    h = surfaceFrom(x, z + sz, y);
    if (h && Math.abs(sz) > 1e-4) {
      z += sz;
      y = h.y;
      moved = true;
      continue;
    }
    break;
  }
  return { x, y, z, moved };
}

/** Sampled segment check with height continuity (used for path smoothing and tests). */
export function segmentWalkable(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, step = 0.2): boolean {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.ceil(len / step));
  let y = a.y;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const h = surfaceFrom(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, y);
    if (!h) return false;
    y = h.y;
  }
  return Math.abs(y - b.y) < 0.6;
}

// ---------------- Grid + A* ----------------
export const CELL = 0.5;

export interface NavGrid {
  nx: number;
  nz: number;
  x0: number;
  z0: number;
  nodeX: Float32Array;
  nodeY: Float32Array;
  nodeZ: Float32Array;
  nodeLevel: Uint8Array;
  cellStart: Int32Array; // per cell, first node index (or -1)
  cellCount: Uint8Array;
  links: [number, number][];
}

const LEVEL_CODE: Record<Level, number> = { ground: 0, stands: 1, press: 2 };

let gridCache: NavGrid | null = null;

export function buildNavGrid(): NavGrid {
  if (gridCache) return gridCache;
  const [bx0, bz0, bx1, bz1] = NAV_BOUNDS;
  const nx = Math.floor((bx1 - bx0) / CELL);
  const nz = Math.floor((bz1 - bz0) / CELL);
  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  const lv: number[] = [];
  const cellStart = new Int32Array(nx * nz).fill(-1);
  const cellCount = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = bx0 + (i + 0.5) * CELL;
      const z = bz0 + (j + 0.5) * CELL;
      const hits = walkSurfacesAt(x, z);
      if (!hits.length) continue;
      const c = j * nx + i;
      cellStart[c] = xs.length;
      cellCount[c] = Math.min(4, hits.length);
      for (const h of hits.slice(0, 4)) {
        xs.push(x);
        ys.push(h.y);
        zs.push(z);
        lv.push(LEVEL_CODE[h.level]);
      }
    }
  }
  const grid: NavGrid = {
    nx,
    nz,
    x0: bx0,
    z0: bz0,
    nodeX: Float32Array.from(xs),
    nodeY: Float32Array.from(ys),
    nodeZ: Float32Array.from(zs),
    nodeLevel: Uint8Array.from(lv),
    cellStart,
    cellCount,
    links: [],
  };
  for (const l of verticalLinks) {
    const a = nearestNode(grid, l.a);
    const b = nearestNode(grid, l.b);
    if (a >= 0 && b >= 0) grid.links.push([a, b]);
  }
  gridCache = grid;
  return grid;
}

export function nearestNode(g: NavGrid, p: { x: number; y: number; z: number }, maxR = 6): number {
  const ci = Math.floor((p.x - g.x0) / CELL);
  const cj = Math.floor((p.z - g.z0) / CELL);
  let best = -1;
  let bestD = Infinity;
  const rc = Math.ceil(maxR / CELL);
  for (let dj = -rc; dj <= rc; dj++) {
    for (let di = -rc; di <= rc; di++) {
      const i = ci + di;
      const j = cj + dj;
      if (i < 0 || j < 0 || i >= g.nx || j >= g.nz) continue;
      const c = j * g.nx + i;
      const s = g.cellStart[c];
      if (s < 0) continue;
      for (let k = 0; k < g.cellCount[c]; k++) {
        const n = s + k;
        const d = (g.nodeX[n] - p.x) ** 2 + (g.nodeZ[n] - p.z) ** 2 + 4 * (g.nodeY[n] - p.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = n;
        }
      }
    }
  }
  return best;
}

class Heap {
  private items: number[] = [];
  private pri: number[] = [];
  get size() {
    return this.items.length;
  }
  push(item: number, p: number) {
    this.items.push(item);
    this.pri.push(p);
    let i = this.items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.pri[parent] <= this.pri[i]) break;
      [this.items[parent], this.items[i]] = [this.items[i], this.items[parent]];
      [this.pri[parent], this.pri[i]] = [this.pri[i], this.pri[parent]];
      i = parent;
    }
  }
  pop(): number {
    const top = this.items[0];
    const lastI = this.items.pop()!;
    const lastP = this.pri.pop()!;
    if (this.items.length) {
      this.items[0] = lastI;
      this.pri[0] = lastP;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < this.items.length && this.pri[l] < this.pri[m]) m = l;
        if (r < this.items.length && this.pri[r] < this.pri[m]) m = r;
        if (m === i) break;
        [this.items[m], this.items[i]] = [this.items[i], this.items[m]];
        [this.pri[m], this.pri[i]] = [this.pri[i], this.pri[m]];
        i = m;
      }
    }
    return top;
  }
}

export interface PathPoint {
  x: number;
  y: number;
  z: number;
  link?: string; // vertical transition label when this point is reached via a link
}

function neighbors(g: NavGrid, n: number, out: number[]) {
  out.length = 0;
  const x = g.nodeX[n];
  const z = g.nodeZ[n];
  const y = g.nodeY[n];
  const ci = Math.floor((x - g.x0) / CELL);
  const cj = Math.floor((z - g.z0) / CELL);
  for (let dj = -1; dj <= 1; dj++) {
    for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const i = ci + di;
      const j = cj + dj;
      if (i < 0 || j < 0 || i >= g.nx || j >= g.nz) continue;
      const c = j * g.nx + i;
      const s = g.cellStart[c];
      if (s < 0) continue;
      for (let k = 0; k < g.cellCount[c]; k++) {
        const m = s + k;
        const dy = g.nodeY[m] - y;
        if (dy > STEP_UP || dy < -STEP_DOWN) continue;
        // Edge midpoint must also be walkable (thin walls / rails between similar-height surfaces).
        if (!surfaceFrom((x + g.nodeX[m]) / 2, (z + g.nodeZ[m]) / 2, y)) continue;
        if (di && dj) {
          // No corner cutting: both orthogonal cells and the whole diagonal must hold a continuous surface.
          if (!surfaceFrom(x + di * CELL, z, y) || !surfaceFrom(x, z + dj * CELL, y)) continue;
          const mx = g.nodeX[m] - x;
          const mz = g.nodeZ[m] - z;
          if (!surfaceFrom(x + mx * 0.25, z + mz * 0.25, y) || !surfaceFrom(x + mx * 0.75, z + mz * 0.75, y)) continue;
        }
        out.push(m);
      }
    }
  }
  for (const [a, b] of g.links) {
    if (a === n) out.push(b);
    if (b === n) out.push(a);
  }
}

/** Sample spacing when shortcutting a path: fine enough that a shortcut cannot clip a wall corner or skip a gap. */
export const SMOOTH_STEP = 0.06;

/** A* across the grid. Returns smoothed waypoints or null when unreachable. */
export function findPath(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }): PathPoint[] | null {
  const g = buildNavGrid();
  const s = nearestNode(g, from);
  const t = nearestNode(g, to);
  if (s < 0 || t < 0) return null;
  const N = g.nodeX.length;
  const gScore = new Float32Array(N).fill(Infinity);
  const came = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const h = (n: number) => Math.hypot(g.nodeX[n] - g.nodeX[t], g.nodeZ[n] - g.nodeZ[t]) + Math.abs(g.nodeY[n] - g.nodeY[t]);
  const heap = new Heap();
  gScore[s] = 0;
  heap.push(s, h(s));
  const nb: number[] = [];
  let found = false;
  while (heap.size) {
    const n = heap.pop();
    if (n === t) {
      found = true;
      break;
    }
    if (closed[n]) continue;
    closed[n] = 1;
    neighbors(g, n, nb);
    for (const m of nb) {
      if (closed[m]) continue;
      const isLink = g.links.some(([a, b]) => (a === n && b === m) || (a === m && b === n));
      const cost = isLink ? 8 : Math.hypot(g.nodeX[m] - g.nodeX[n], g.nodeZ[m] - g.nodeZ[n], g.nodeY[m] - g.nodeY[n]);
      const tentative = gScore[n] + cost;
      if (tentative < gScore[m]) {
        gScore[m] = tentative;
        came[m] = n;
        heap.push(m, tentative + h(m));
      }
    }
  }
  if (!found) return null;
  const raw: number[] = [];
  for (let n = t; n >= 0; n = came[n]) raw.push(n);
  raw.reverse();
  const pts: PathPoint[] = raw.map((n, i) => {
    const prev = raw[i - 1];
    const link = prev !== undefined && g.links.some(([a, b]) => (a === prev && b === n) || (a === n && b === prev));
    return { x: g.nodeX[n], y: g.nodeY[n], z: g.nodeZ[n], link: link ? verticalLinks[0].label : undefined };
  });
  // String-pulling smoothing; never across a vertical link.
  const out: PathPoint[] = [{ ...from, y: pts[0].y }];
  let anchor = out[0];
  for (let i = 1; i < pts.length; i++) {
    const next = pts[i + 1];
    if (pts[i].link || (next && next.link)) {
      out.push(pts[i]);
      anchor = pts[i];
      continue;
    }
    if (next && segmentWalkable(anchor, next, SMOOTH_STEP)) continue;
    out.push(pts[i]);
    anchor = pts[i];
  }
  const end = surfaceFrom(to.x, to.z, to.y);
  if (end && segmentWalkable(out[out.length - 1], { ...to, y: end.y }, SMOOTH_STEP)) out.push({ x: to.x, y: end.y, z: to.z });
  return out;
}

export function pathLength(p: PathPoint[]): number {
  let L = 0;
  for (let i = 1; i < p.length; i++) L += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y, p[i].z - p[i - 1].z);
  return L;
}
