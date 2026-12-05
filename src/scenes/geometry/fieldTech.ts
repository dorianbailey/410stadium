import * as THREE from 'three';
import type { Collector } from './builder';
import { EXPANSION_RESERVE, FIELD, FOOTBALL, LIGHT_TOWERS, PLAZA, SCOREBOARD, SOCCER_GOALS_STOWED, type Rect } from '../layout';
import { bannerTexture, fieldTexture, scoreboardTexture, signTexture } from './textures';
import { texturedMaterial } from './materials';

/** Strip plane with UVs spanning the full rect (so one texture covers all strips). */
function stripPlane(r: Rect, y: number, n: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const orders: number[] = [];
  for (let i = 0; i < n; i++) {
    const x0 = r[0] + ((r[2] - r[0]) * i) / n;
    const x1 = r[0] + ((r[2] - r[0]) * (i + 1)) / n;
    const g = new THREE.PlaneGeometry(x1 - x0, r[3] - r[1]).toNonIndexed();
    g.rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, y, (r[1] + r[3]) / 2);
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let k = 0; k < pos.count; k++) uv.setXY(k, (pos.getX(k) - r[0]) / (r[2] - r[0]), 1 - (pos.getZ(k) - r[1]) / (r[3] - r[1]));
    parts.push(g);
    orders.push((i + 1) / n);
  }
  const count = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(count * 3);
  const nor = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const ord = new Float32Array(count);
  let o = 0;
  parts.forEach((g, i) => {
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    uv.set(g.attributes.uv.array as Float32Array, o * 2);
    ord.fill(orders[i] - 1 / n + 0.0001, o, o + g.attributes.position.count);
    o += g.attributes.position.count;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aOrder', new THREE.BufferAttribute(ord, 1));
  geo.setAttribute('aBudget', new THREE.BufferAttribute(new Float32Array(count).fill(3), 1));
  return geo;
}

export function buildField(c: Collector) {
  const r = FIELD.surf;
  // Drainage stone base in strips along the field
  const n = 12;
  for (let i = 0; i < n; i++) {
    const x0 = r[0] + ((r[2] - r[0]) * i) / n;
    const x1 = r[0] + ((r[2] - r[0]) * (i + 1)) / n;
    c.plane('field.base', 'gravel', x0, r[1], x1, r[3], 0.06, (i + 1) / n - 0.01);
  }
  c.span('field.base', 'concrete', r[0] - 0.3, 0, r[1] - 0.3, r[2] + 0.3, 0.12, r[1], 0.98);
  c.span('field.base', 'concrete', r[0] - 0.3, 0, r[3], r[2] + 0.3, 0.12, r[3] + 0.3, 0.98);
  // Turf with markings, rolled out in strips
  const turf = new THREE.Mesh(stripPlane(r, 0.085, 14), texturedMaterial(fieldTexture(), c.handle('field.turf').uniforms, { roughness: 0.95, exterior: true }));
  turf.receiveShadow = true;
  turf.name = 'field.turf:surface';
  c.handle('field.turf').root.add(turf);
  // Football goalposts on both end lines: offset base post, gooseneck, crossbar and uprights.
  const P = FOOTBALL.post;
  for (const sgn of [-1, 1]) {
    const zEnd = sgn * FOOTBALL.endZ;
    const zBase = sgn * (FOOTBALL.endZ + P.offset);
    c.cyl('field.turf', 'goalpost', 0.14, 0.14, P.crossbar - 0.35, 0, 0.07, zBase, 0.95, 12);
    c.cyl('field.turf', 'navyPanel', 0.3, 0.3, 1.8, 0, 0.07, zBase, 0.95, 12); // padding
    c.beam('field.turf', 'goalpost', new THREE.Vector3(0, P.crossbar - 0.3, zBase), new THREE.Vector3(0, P.crossbar, zEnd), 0.13, 0.95);
    c.beam('field.turf', 'goalpost', new THREE.Vector3(-P.width / 2, P.crossbar, zEnd), new THREE.Vector3(P.width / 2, P.crossbar, zEnd), 0.11, 0.95);
    for (const x of [-P.width / 2, P.width / 2]) {
      c.cyl('field.turf', 'goalpost', 0.06, 0.06, P.upright, x, P.crossbar, zEnd, 0.95, 10);
      c.span('field.turf', 'amber', x - 0.05, P.crossbar + P.upright, zEnd - 0.02, x + 0.05, P.crossbar + P.upright + 1.1, zEnd + 0.02, 0.95); // wind ribbon
    }
  }
  // End-zone pylons at the four corners of each end zone
  for (const zs of [FOOTBALL.goalZ, FOOTBALL.endZ])
    for (const sz of [-1, 1])
      for (const sx of [-1, 1]) c.span('field.turf', 'pylon', sx * FOOTBALL.halfW - 0.05, 0.07, sz * zs - 0.05, sx * FOOTBALL.halfW + 0.05, 0.52, sz * zs + 0.05, 0.99);
  // Portable soccer goals, stowed behind the end lines (frames; nets are added with commissioning)
  for (const [cx, zf] of SOCCER_GOALS_STOWED) {
    const sgn = Math.sign(zf);
    const zb = zf + sgn * 1.5;
    for (const x of [cx - 3.66, cx + 3.66]) {
      c.span('field.turf', 'goal', x - 0.06, 0.07, zf - 0.06, x + 0.06, 2.44, zf + 0.06, 0.95);
      c.span('field.turf', 'goal', x - 0.03, 0.07, Math.min(zf, zb), x + 0.03, 0.12, Math.max(zf, zb), 0.95);
      c.beam('field.turf', 'goal', new THREE.Vector3(x, 2.44, zf), new THREE.Vector3(x, 0.1, zb), 0.04, 0.95);
    }
    c.span('field.turf', 'goal', cx - 3.72, 2.38, zf - 0.06, cx + 3.72, 2.5, zf + 0.06, 0.95);
    c.span('field.turf', 'goal', cx - 3.66, 0.07, zb - 0.03, cx + 3.66, 0.12, zb + 0.03, 0.95);
  }
  // Covered team benches on the west sideline
  for (const [z0, z1] of [[-18, -8], [8, 18]]) {
    c.span('field.turf', 'wood', -37.4, 0.45, z0, -36.6, 0.5, z1, 0.97);
    c.span('field.turf', 'steel', -37.6, 0.0, z0, -37.5, 2.2, z0 + 0.1, 0.97);
    c.span('field.turf', 'steel', -37.6, 0.0, z1 - 0.1, -37.5, 2.2, z1, 0.97);
    c.span('field.turf', 'glass', -37.65, 0.3, z0, -37.55, 2.1, z1, 0.97);
    c.span('field.turf', 'navyPanel', -37.8, 2.2, z0, -36.2, 2.3, z1, 0.97);
  }
  // Corner flags
  for (const [x, z] of [[-34, -52.5], [34, -52.5], [-34, 52.5], [34, 52.5]] as [number, number][]) c.cyl('field.turf', 'amber', 0.02, 0.02, 1.5, x, 0.07, z, 0.99, 6);
}

export function buildScoreboard(c: Collector) {
  const { x, z, w, h, base } = SCOREBOARD;
  for (const px of [x - 6, x + 6]) c.span('technology.scoreboard', 'galv', px - 0.3, 0, z - 0.3, px + 0.3, base + h, z + 0.3, 0.3);
  c.span('technology.scoreboard', 'scoreboard', x - w / 2, base, z - 0.5, x + w / 2, base + h, z + 0.3, 0.6);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.6, h - 0.6), texturedMaterial(scoreboardTexture(false), c.handle('technology.scoreboard').uniforms, { emissive: '#ffffff', emissiveIntensity: 0.15 }));
  screen.position.set(x, base + h / 2, z + 0.32);
  screen.name = 'scoreboard:screen';
  c.loose('technology.scoreboard', screen, 0.9);
  return screen;
}

export function scoreboardOnTexture() {
  return scoreboardTexture(true);
}

/** Light towers rise segment by segment; lamp heads emissive once commissioned. */
export function buildLightTowers(c: Collector) {
  const H = 24;
  const segs = 6;
  LIGHT_TOWERS.forEach(([x, z], t) => {
    const base = t / LIGHT_TOWERS.length;
    c.span('foundation.slab', 'concrete', x - 1.2, 0, z - 1.2, x + 1.2, 0.5, z + 1.2, 0.5 + t * 0.1);
    for (let i = 0; i < segs; i++) {
      const r0 = 0.6 - (0.3 * i) / segs;
      const r1 = 0.6 - (0.3 * (i + 1)) / segs;
      c.cyl('technology.lighting', 'galv', r0, r1, H / segs, x, 0.5 + (H / segs) * i, z, base + ((i + 1) / segs) * (0.8 / LIGHT_TOWERS.length), 8);
    }
    // head frame facing the field
    const dir = new THREE.Vector3(-x, 0, -z).normalize();
    const yaw = Math.atan2(dir.x, dir.z);
    const head = new THREE.BoxGeometry(5, 3, 0.4);
    head.rotateY(yaw);
    head.translate(x + dir.x * 0.6, H + 1.6, z + dir.z * 0.6);
    c.add('technology.lighting', 'galv', head, base + 0.85 / LIGHT_TOWERS.length);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        const g = new THREE.BoxGeometry(0.9, 0.6, 0.3);
        g.translate(-1.6 + i * 1.07, -0.6 + j * 1.2, 0.3);
        g.rotateY(yaw);
        g.translate(x + dir.x * 0.6, H + 1.6, z + dir.z * 0.6);
        c.add('technology.lighting', 'lamp', g, base + 0.9 / LIGHT_TOWERS.length);
      }
  });
}

/** Plaza: monument, gates, ticket booth, signage (landscape) + commissioning banners & flags. */
export function buildPlaza(c: Collector) {
  // Entry monument (original wordmark, no logos)
  c.span('landscape', 'concrete', -66, 0, 48.4, -56, 1.2, 49.6, 0.3);
  c.span('landscape', 'navyPanel', -65.6, 1.2, 48.6, -56.4, 2.6, 49.4, 0.3);
  c.sign('landscape', signTexture('BEHREND STADIUM', { bg: '#041e42', w: 1024, h: 160, weight: 800 }), 9, 1.3, -61, 1.9, 49.42, 0, 0.35);
  c.sign('landscape', signTexture('BEHREND STADIUM', { bg: '#041e42', w: 1024, h: 160, weight: 800 }), 9, 1.3, -61, 1.9, 48.58, Math.PI, 0.35);
  // Gate line at z = 34 with overhead beam
  const gx = [-77.5, -71.5, -65.5, -59.5, -53.5, -47.5];
  for (const x of gx) c.span('landscape', 'navyPanel', x - 0.4, 0, 33.6, x + 0.4, 3.4, 34.4, 0.25);
  c.span('landscape', 'navyPanel', -78, 3.4, 33.7, -47, 3.9, 34.3, 0.26);
  for (let i = 0; i < gx.length - 1; i++) c.sign('landscape', signTexture(`GATE ${String.fromCharCode(65 + i)}`, { bg: '#1d65a6', w: 256, h: 96 }), 1.6, 0.55, (gx[i] + gx[i + 1]) / 2, 3.0, 34.32, 0, 0.27);
  // Ticket / check-in booth
  c.span('landscape', 'lightPanel', -72.5, 0, 38, -69.5, 2.8, 41, 0.28);
  c.span('landscape', 'glass', -72.3, 1.0, 40.98, -69.7, 2.2, 41.05, 0.28);
  c.span('landscape', 'navyPanel', -72.8, 2.8, 37.7, -69.2, 3.1, 41.3, 0.28);
  c.sign('landscape', signTexture('TICKETS · CHECK-IN', { bg: '#041e42', w: 512, h: 96 }), 2.8, 0.5, -71, 2.45, 41.06, 0, 0.29);
  // Wayfinding totems
  for (const [x, z, t] of [[-62, 58, 'Stadium entry ↑'], [-44, 62, 'East stand →'], [40, 63, 'East concourse ↑']] as [number, number, string][]) {
    c.span('landscape', 'navyPanel', x - 0.35, 0, z - 0.15, x + 0.35, 2.4, z + 0.15, 0.6);
    c.sign('landscape', signTexture(t, { bg: '#041e42', w: 512, h: 128 }), 0.7, 0.18, x, 1.9, z + 0.16, 0, 0.6);
  }
  void PLAZA;
}

export function buildCommissioning(c: Collector) {
  // Banners on the stand back cladding (exterior face)
  for (const side of [-1, 1]) {
    for (const z of [-18, 0, 18]) {
      const x = side * 60.05;
      c.sign('commissioning', bannerTexture(), 7, 1.4, x, 7.2, z, side < 0 ? -Math.PI / 2 : Math.PI / 2, 0.7);
    }
  }
  // Flagpoles at the plaza (flags are plain colors, no insignia)
  for (const [x, z] of [[-76, 51], [-74, 51], [-72, 51]] as [number, number][]) {
    c.cyl('commissioning', 'galv', 0.06, 0.05, 9, x, 0, z, 0.5, 8);
    c.span('commissioning', x === -74 ? 'navyPanel' : 'lightPanel', x + 0.06, 7.6, z - 0.02, x + 1.8, 8.8, z + 0.02, 0.5);
  }
  // Nets for the stowed soccer goals
  for (const [cx, zf] of SOCCER_GOALS_STOWED) {
    const zb = zf + Math.sign(zf) * 1.5;
    c.span('commissioning', 'net', cx - 3.66, 0.1, zb - 0.01, cx + 3.66, 2.44, zb + 0.01, 0.8);
    c.span('commissioning', 'net', cx - 3.66, 2.43, Math.min(zf, zb), cx + 3.66, 2.45, Math.max(zf, zb), 0.8);
  }
}

/** Future expansion reserve: wireframe only, explicitly unfunded. */
export function buildExpansionReserve(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'expansion-reserve';
  const [x0, z0, x1, z1] = EXPANSION_RESERVE;
  const rows = 10;
  const mat = new THREE.LineBasicMaterial({ color: '#f0a830', transparent: true, opacity: 0.9 });
  for (let r = 0; r < rows; r++) {
    const zf = z1 - (r * (z1 - z0)) / rows;
    const y = 0.4 + r * 0.38;
    const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(x1 - x0, 0.38, (z1 - z0) / rows));
    const l = new THREE.LineSegments(geo, mat);
    l.position.set((x0 + x1) / 2, y, zf - (z1 - z0) / rows / 2);
    g.add(l);
  }
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(x1 - x0, 4.2, z1 - z0)), new THREE.LineDashedMaterial({ color: '#f0a830', dashSize: 1, gapSize: 0.6 }));
  outline.computeLineDistances();
  outline.position.set((x0 + x1) / 2, 2.1, (z0 + z1) / 2);
  g.add(outline);
  return g;
}

/** Dashed construction-limit boundary (always available as a layer). */
export function buildWorkLimitLine(r: Rect): THREE.LineSegments {
  const pts = [
    new THREE.Vector3(r[0], 0.3, r[1]), new THREE.Vector3(r[2], 0.3, r[1]),
    new THREE.Vector3(r[2], 0.3, r[1]), new THREE.Vector3(r[2], 0.3, r[3]),
    new THREE.Vector3(r[2], 0.3, r[3]), new THREE.Vector3(r[0], 0.3, r[3]),
    new THREE.Vector3(r[0], 0.3, r[3]), new THREE.Vector3(r[0], 0.3, r[1]),
  ];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const line = new THREE.LineSegments(geo, new THREE.LineDashedMaterial({ color: '#f0a830', dashSize: 3, gapSize: 2 }));
  line.computeLineDistances();
  line.name = 'work-limits';
  return line;
}
