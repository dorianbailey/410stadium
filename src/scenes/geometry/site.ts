// Site and schematic campus context. Context positions are approximate relationships from the
// official campus map description (see docs/assumptions.md), not surveyed geometry.

import * as THREE from 'three';
import type { Collector } from './builder';
import { CAMPUS_PATH, EAST_PATH, FIELD, LAYDOWN, PLAZA, SOUTH_PATH, WORK_LIMITS, WSB, TW, ESB, type Rect } from '../layout';
import { mulberry32 } from '../../domain/rng';

export const CONTEXT = {
  track: { x: 6, z: 190 },
  road: { z: -170 },
  eastFields: [
    [118, -60, 186, 40],
    [118, 52, 186, 132],
  ] as Rect[],
  westFields: [[-190, 70, -120, 150]] as Rect[],
};

/** Existing conditions inside the work limits (removed by selective clearing). */
export function buildExisting(c: Collector) {
  const fields: Rect[] = [
    [-80, -60, -14, 40],
    [-6, -60, 60, 40],
    [-70, 44, 10, 64],
  ];
  const span = WORK_LIMITS[2] - WORK_LIMITS[0];
  fields.forEach((f) => {
    const order = ((f[0] + f[2]) / 2 - WORK_LIMITS[0]) / span;
    c.plane('site.existing', 'existingField', f[0], f[1], f[2], f[3], 0.01, order);
    // boundary + halfway lines
    const lw = 0.12;
    const y = 0.03;
    const [x0, z0, x1, z1] = f;
    c.plane('site.existing', 'line', x0 + 1, z0 + 1, x1 - 1, z0 + 1 + lw, y, order);
    c.plane('site.existing', 'line', x0 + 1, z1 - 1 - lw, x1 - 1, z1 - 1, y, order);
    c.plane('site.existing', 'line', x0 + 1, z0 + 1, x0 + 1 + lw, z1 - 1, y, order);
    c.plane('site.existing', 'line', x1 - 1 - lw, z0 + 1, x1 - 1, z1 - 1, y, order);
    const long = z1 - z0 > x1 - x0;
    if (long) c.plane('site.existing', 'line', x0 + 1, (z0 + z1) / 2 - lw / 2, x1 - 1, (z0 + z1) / 2 + lw / 2, y, order);
    else c.plane('site.existing', 'line', (x0 + x1) / 2 - lw / 2, z0 + 1, (x0 + x1) / 2 + lw / 2, z1 - 1, y, order);
    // small portable goals
    if (long) {
      for (const gz of [z0 + 1.2, z1 - 1.2]) {
        c.span('site.existing', 'goal', (x0 + x1) / 2 - 2.5, 0, gz - 0.05, (x0 + x1) / 2 - 2.4, 2.0, gz + 0.05, order);
        c.span('site.existing', 'goal', (x0 + x1) / 2 + 2.4, 0, gz - 0.05, (x0 + x1) / 2 + 2.5, 2.0, gz + 0.05, order);
        c.span('site.existing', 'goal', (x0 + x1) / 2 - 2.5, 1.95, gz - 0.05, (x0 + x1) / 2 + 2.5, 2.05, gz + 0.05, order);
      }
    }
  });
}

/** Persistent schematic context outside the work limits (muted). */
export function buildContext(c: Collector) {
  c.plane('context', 'grass', -1400, -1400, 1400, 1400, -0.08, 0);
  // Bayfront Connector (four-lane expressway) and its multi-use trail, north of the site.
  const rz = CONTEXT.road.z;
  c.plane('context', 'asphalt', -700, rz - 10, 700, rz + 10, 0.01, 0);
  for (let x = -690; x < 690; x += 12) c.plane('context', 'line', x, rz - 0.08, x + 6, rz + 0.08, 0.02, 0);
  c.plane('context', 'line', -700, rz - 0.3, 700, rz + 0.3, 0.021, 0);
  c.plane('context', 'paving', -700, rz + 14, 700, rz + 17, 0.015, 0);
  // Existing 400 m track with infield, south of the site (protected).
  const { x: tx, z: tz } = CONTEXT.track;
  const shape = (r: number, straight: number) => {
    const s = new THREE.Shape();
    s.absarc(0, straight / 2, r, 0, Math.PI, false);
    s.absarc(0, -straight / 2, r, Math.PI, Math.PI * 2, false);
    return s;
  };
  const outer = shape(36.5 + 9.8, 84.39);
  outer.holes.push(new THREE.Path(shape(36.5, 84.39).getPoints(48)));
  const trackGeo = new THREE.ShapeGeometry(outer, 24);
  trackGeo.rotateX(-Math.PI / 2);
  trackGeo.translate(tx, 0.015, tz);
  c.add('context', 'trackRed', trackGeo, 0);
  const infield = new THREE.ShapeGeometry(shape(36.5, 84.39), 24);
  infield.rotateX(-Math.PI / 2);
  infield.translate(tx, 0.014, tz);
  c.add('context', 'existingField', infield, 0);
  for (let lane = 1; lane < 8; lane++) {
    const r = 36.5 + lane * 1.22;
    const ring = shape(r + 0.05, 84.39);
    ring.holes.push(new THREE.Path(shape(r, 84.39).getPoints(48)));
    const lg = new THREE.ShapeGeometry(ring, 24);
    lg.rotateX(-Math.PI / 2);
    lg.translate(tx, 0.02, tz);
    c.add('context', 'line', lg, 0);
  }
  // Adjacent intramural fields (protected).
  for (const f of [...CONTEXT.eastFields, ...CONTEXT.westFields]) {
    c.plane('context', 'existingField', f[0], f[1], f[2], f[3], 0.012, 0);
    const lw = 0.12;
    c.plane('context', 'line', f[0] + 1, f[1] + 1, f[2] - 1, f[1] + 1 + lw, 0.02, 0);
    c.plane('context', 'line', f[0] + 1, f[3] - 1 - lw, f[2] - 1, f[3] - 1, 0.02, 0);
    c.plane('context', 'line', f[0] + 1, f[1] + 1, f[0] + 1 + lw, f[3] - 1, 0.02, 0);
    c.plane('context', 'line', f[2] - 1 - lw, f[1] + 1, f[2] - 1, f[3] - 1, 0.02, 0);
  }
  // Existing campus path (south toward Track & Field and the main campus), schematic.
  c.plane('context', 'paving', CAMPUS_PATH[0] + 2, WORK_LIMITS[3], CAMPUS_PATH[2] - 2, 150, 0.018, 0);
  c.plane('context', 'paving', -62, 148, tx - 40, 152, 0.018, 0);
  // Path toward the east side of campus (direction of Junker Center), schematic.
  c.plane('context', 'paving', 76, 62, 260, 66, 0.018, 0);
  // 50 m scale bar markers on the ground near the southeast corner.
  for (let i = 0; i < 5; i++) c.plane('context', i % 2 ? 'line' : 'navyPanel', 90 + i * 10, 74, 100 + i * 10, 75.2, 0.03, 0);
}

/** Temporary construction fence along the work limits. */
export function buildFence(c: Collector) {
  const [x0, z0, x1, z1] = WORK_LIMITS;
  const per = 2 * (x1 - x0 + z1 - z0);
  let d = 0;
  const edge = (ax: number, az: number, bx: number, bz: number) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.ceil(len / 3);
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const t1 = (i + 1) / n;
      const px = ax + (bx - ax) * t0;
      const pz = az + (bz - az) * t0;
      const qx = ax + (bx - ax) * t1;
      const qz = az + (bz - az) * t1;
      const order = (d + len * t0) / per;
      c.cyl('site.fence', 'fencePost', 0.04, 0.04, 2.0, px, 0, pz, order, 6);
      const a = new THREE.Vector3(px, 1.0, pz);
      const b = new THREE.Vector3(qx, 1.0, qz);
      const g = new THREE.PlaneGeometry(a.distanceTo(b), 1.9);
      g.rotateY(-Math.atan2(qz - pz, qx - px));
      g.translate((px + qx) / 2, 1.0, (pz + qz) / 2);
      c.add('site.fence', 'fence', g, order);
    }
    d += len;
  };
  edge(x0, z1, x1, z1);
  edge(x1, z1, x1, z0);
  edge(x1, z0, x0, z0);
  edge(x0, z0, x0, z1);
}

/** Temporary access road, laydown yard and site trailers. */
export function buildAccess(c: Collector) {
  c.plane('site.access', 'gravelPlowed', LAYDOWN[0], LAYDOWN[1], LAYDOWN[2], LAYDOWN[3], 0.05, 0.1);
  c.plane('site.access', 'gravelPlowed', LAYDOWN[2], -76, 260, -68, 0.05, 0.0);
  c.plane('site.access', 'gravelPlowed', 66, -62, 74, 30, 0.051, 0.4); // haul route along the east side
  c.plane('site.access', 'gravelPlowed', -84, -76, 52, -70, 0.051, 0.6); // north haul route
  // Site trailers (temporary offices)
  const trailers: [number, number][] = [[60, -78], [60, -73], [70, -78]];
  trailers.forEach(([x, z], i) => {
    c.span('site.access', 'lightPanel', x - 6, 0.6, z - 1.5, x + 6, 3.4, z + 1.5, 0.2 + i * 0.1);
    c.span('site.access', 'steel', x - 6, 0, z - 1.4, x + 6, 0.6, z + 1.4, 0.2 + i * 0.1);
    c.span('site.access', 'glass', x - 3, 1.8, z + 1.49, x + 3, 2.6, z + 1.55, 0.2 + i * 0.1);
  });
}

/** Rough grading: the dirt pad within the work limits, revealed in strips (west → east). */
export function buildGrading(c: Collector) {
  const [x0, z0, x1, z1] = WORK_LIMITS;
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n;
    const b = x0 + ((x1 - x0) * (i + 1)) / n;
    c.plane('site.grading', i % 3 ? 'dirt' : 'dirtDark', a, z0 + 2, b, z1 - 2, 0.04, i / n);
  }
}

/**
 * Underground work (visible in open trenches while it is installed). Reveal order follows the
 * proposal: 2027 site drainage and storm piping first, then 2028 water, sanitary, power and data.
 */
export function buildUtilities(c: Collector) {
  type Run = [number, number, number, number, 'pipeStorm' | 'pipe' | 'conduit', number];
  const drainage: Run[] = [
    [0, -58, 0, 62, 'pipeStorm', 0.5], // collector
    [-46, -70, -46, 62, 'pipeStorm', 0.5], // west storm main
    [46, -70, 46, 62, 'pipeStorm', 0.5], // east storm main
    [-46, 62, 0, 62, 'pipeStorm', 0.5],
    [46, 62, 0, 62, 'pipeStorm', 0.5],
  ];
  // Field herringbone laterals into the central collector
  for (let z = -54; z <= 54; z += 9) {
    drainage.push([-34, z, 0, z + 4, 'pipe', 0.25]);
    drainage.push([34, z, 0, z + 4, 'pipe', 0.25]);
  }
  const services: Run[] = [
    [-66, -60, -66, 30, 'pipe', 0.3], // water + sanitary, west buildings
    [64, -30, 64, 30, 'pipe', 0.3], // water + sanitary, east building
    [-66, 30, -66, 72, 'pipe', 0.3], // connection toward the campus mains (schematic)
    [-63, -56, -63, 28, 'conduit', 0.18], // power + data duct bank, west
    [-63, -56, 46, -66, 'conduit', 0.18], // to north light towers and scoreboard
    [-46, -66, -46, 66, 'conduit', 0.18], // west light towers
    [46, -66, 46, 66, 'conduit', 0.18], // east light towers
    [61, -30, 61, 30, 'conduit', 0.18], // east building power + data
  ];
  const all: { run: Run; order: number }[] = [
    ...drainage.map((run, i) => ({ run, order: (0.52 * i) / drainage.length })),
    ...services.map((run, i) => ({ run, order: 0.54 + (0.46 * i) / services.length })),
  ];
  for (const { run: [ax, az, bx, bz, mat, r], order } of all) {
    const len = Math.hypot(bx - ax, bz - az);
    const g = new THREE.PlaneGeometry(1.4, len);
    g.rotateX(-Math.PI / 2);
    g.rotateY(-Math.atan2(bz - az, bx - ax) + Math.PI / 2);
    g.translate((ax + bx) / 2, 0.045, (az + bz) / 2);
    c.add('site.utilities', 'trench', g, order);
    c.beam('site.utilities', mat, new THREE.Vector3(ax, 0.25, az), new THREE.Vector3(bx, 0.25, bz), r, order);
  }
}

/** Finished landscape, plaza and public paths. */
export function buildLandscape(c: Collector) {
  const [x0, z0, x1, z1] = WORK_LIMITS;
  const F = FIELD.surf;
  // grass surrounds (four strips around the field surface)
  c.plane('landscape', 'grass', x0, z0, x1, F[1], 0.06, 0.2);
  c.plane('landscape', 'grass', x0, F[3], x1, z1, 0.06, 0.4);
  c.plane('landscape', 'grass', x0, F[1], F[0], F[3], 0.06, 0.3);
  c.plane('landscape', 'grass', F[2], F[1], x1, F[3], 0.06, 0.35);
  // concrete aprons around buildings
  for (const b of [WSB, TW, ESB]) c.plane('landscape', 'concrete', b[0] - 2, b[1] - 2, b[2] + 2, b[3] + 2, 0.07, 0.25);
  c.plane('landscape', 'concrete', -60, 28.6, -38.4, 31, 0.071, 0.25);
  c.plane('landscape', 'concrete', 38.4, 28.6, 60, 31, 0.071, 0.25);
  // Plaza paving with a banded pattern
  const [px0, pz0, px1, pz1] = PLAZA;
  for (let i = 0; i < 10; i++) {
    const a = pz0 + ((pz1 - pz0) * i) / 10;
    const b = pz0 + ((pz1 - pz0) * (i + 1)) / 10;
    c.plane('landscape', i % 2 ? 'paving' : 'pavingDark', px0, a, px1, b, 0.08, 0.05 + i * 0.02);
  }
  c.plane('landscape', 'paving', CAMPUS_PATH[0], CAMPUS_PATH[1], CAMPUS_PATH[2], WORK_LIMITS[3] + 0.5, 0.081, 0.1);
  c.plane('landscape', 'paving', SOUTH_PATH[0], SOUTH_PATH[1], SOUTH_PATH[2], SOUTH_PATH[3], 0.081, 0.5);
  c.plane('landscape', 'paving', EAST_PATH[0], EAST_PATH[1], EAST_PATH[2], EAST_PATH[3], 0.081, 0.55);
  c.plane('landscape', 'paving', -38.4, 58.5, 38.4, 60, 0.08, 0.5);
  // Plaza furniture: planters with shrubs, benches, light poles, bike rack
  const rnd = mulberry32(410);
  for (const [x, z] of [[-74.5, 45.5], [-47.5, 45.5]] as [number, number][]) {
    c.span('landscape', 'planter', x - 1.5, 0, z - 1.5, x + 1.5, 0.6, z + 1.5, 0.3);
    const ico = new THREE.IcosahedronGeometry(1.1, 0);
    ico.scale(1, 0.8, 1);
    ico.translate(x, 1.3, z);
    c.add('landscape', 'tree', ico, 0.3);
  }
  for (const [x, z] of [[-70, 53], [-52, 53], [-72, 37], [-50, 37]] as [number, number][]) {
    c.span('landscape', 'wood', x - 1, 0.42, z - 0.25, x + 1, 0.5, z + 0.25, 0.4);
    c.span('landscape', 'steel', x - 0.9, 0, z - 0.2, x - 0.8, 0.42, z + 0.2, 0.4);
    c.span('landscape', 'steel', x + 0.8, 0, z - 0.2, x + 0.9, 0.42, z + 0.2, 0.4);
  }
  for (const [x, z] of [[-77, 32], [-45, 32], [-77, 55], [-45, 55], [-62, 70], [-62, 100], [0, 62], [30, 62], [-30, 62], [60, 40], [60, 0]] as [number, number][]) {
    c.cyl('landscape', 'galv', 0.08, 0.06, 6, x, 0, z, 0.5, 8);
    c.span('landscape', 'lamp', x - 0.3, 5.9, z - 0.2, x + 0.3, 6.1, z + 0.2, 0.5);
  }
  // Trees along the plaza edge and campus path (low-poly)
  const treePts: [number, number][] = [];
  for (let z = 70; z <= 140; z += 9) treePts.push([-69, z], [-55, z]);
  for (let x = -40; x <= 40; x += 10) treePts.push([x, 67]);
  treePts.push([-80, 36], [-80, 50], [-42, 50]);
  treePts.forEach(([x, z], i) => {
    const h = 5 + rnd() * 2;
    c.cyl('landscape', 'trunk', 0.18, 0.12, h * 0.45, x, 0, z, 0.6 + (i / treePts.length) * 0.35, 6);
    const g = new THREE.IcosahedronGeometry(1.8 + rnd() * 0.6, 0);
    g.scale(1, 1.2, 1);
    g.translate(x, h * 0.45 + 1.6, z);
    c.add('landscape', 'tree', g, 0.6 + (i / treePts.length) * 0.35);
  });
}

/** Instanced woodland for context and existing on-site trees. */
export function buildTrees(): { context: THREE.Group; onsite: THREE.Group; canopyMats: THREE.MeshStandardMaterial[] } {
  const rnd = mulberry32(2027);
  const contextPts: [number, number, number][] = [];
  const onsitePts: [number, number, number][] = [];
  const cluster = (cx: number, cz: number, r: number, n: number, out: [number, number, number][]) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const d = Math.sqrt(rnd()) * r;
      out.push([cx + Math.cos(a) * d, cz + Math.sin(a) * d * 0.7, 0.8 + rnd() * 0.6]);
    }
  };
  // Woodland west and east of Behrend Fields and along the gorge direction (schematic).
  cluster(-240, -40, 80, 140, contextPts);
  cluster(-150, -110, 40, 50, contextPts);
  cluster(260, -40, 70, 120, contextPts);
  cluster(240, 150, 70, 90, contextPts);
  cluster(-260, 160, 90, 120, contextPts);
  cluster(120, -120, 30, 30, contextPts);
  for (let x = -600; x < 600; x += 14) contextPts.push([x + rnd() * 6, CONTEXT.road.z - 24 - rnd() * 10, 0.7 + rnd() * 0.4]);
  // A few trees inside the work limits that selective clearing removes.
  cluster(-84, 20, 6, 8, onsitePts);
  cluster(70, 50, 5, 6, onsitePts);
  cluster(-84, -70, 6, 7, onsitePts);
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#4a6d36', roughness: 0.95 });
  const coniferMat = new THREE.MeshStandardMaterial({ color: '#2f4f2f', roughness: 0.95 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5b4632', roughness: 0.95 });
  const make = (pts: [number, number, number][]) => {
    const g = new THREE.Group();
    const canopyGeo = new THREE.IcosahedronGeometry(3, 0);
    canopyGeo.scale(1, 1.25, 1);
    const coneGeo = new THREE.ConeGeometry(2.6, 8, 7);
    const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 4, 5);
    const decid = pts.filter((_, i) => i % 3 !== 0);
    const conif = pts.filter((_, i) => i % 3 === 0);
    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, list: [number, number, number][], yOff: number) => {
      const m = new THREE.InstancedMesh(geo, mat, list.length);
      const mtx = new THREE.Matrix4();
      list.forEach(([x, z, s], i) => {
        mtx.compose(new THREE.Vector3(x, yOff * s, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i), new THREE.Vector3(s * 1.3, s * 1.3, s * 1.3));
        m.setMatrixAt(i, mtx);
      });
      m.castShadow = true;
      m.receiveShadow = false;
      return m;
    };
    g.add(mk(canopyGeo, canopyMat, decid, 6.5), mk(trunkGeo, trunkMat, decid, 2), mk(coneGeo, coniferMat, conif, 5), mk(trunkGeo, trunkMat, conif, 1));
    return g;
  };
  return { context: make(contextPts), onsite: make(onsitePts), canopyMats: [canopyMat] };
}
