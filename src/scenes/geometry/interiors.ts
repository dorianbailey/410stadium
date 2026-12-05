import * as THREE from 'three';
import type { Collector } from './builder';
import type { GroupId } from '../../domain/types';
import { doors, openings, rooms, STAND, CORE_TOWER, PRESS_FLOOR_Y, type Rect, type Room } from '../layout';
import { menuBoardTexture, recognitionWallTexture, signTexture, whiteboardTexture, lockerWallTexture } from './textures';

const F: GroupId = 'interior.finishes';

function roomOrder(r: Room): number {
  const zc = (r.rect[1] + r.rect[3]) / 2;
  const base = r.level === 'press' ? 0.75 : r.zone === 'athletic' ? 0.05 : 0.35;
  return Math.min(0.98, base + ((zc + 60) / 120) * 0.2);
}

/** Inward-facing finish panels on each side of a room, with door/counter openings removed. */
function finishPanels(c: Collector, r: Room) {
  const [x0, z0, x1, z1] = r.rect;
  const y0 = r.floorY + 0.15;
  const y1 = r.floorY + r.height;
  const order = roomOrder(r);
  const t = 0.03;
  const sides: { axis: 'x' | 'z'; at: number; a: number; b: number; inward: number }[] = [
    { axis: 'x', at: x0, a: z0, b: z1, inward: 1 },
    { axis: 'x', at: x1, a: z0, b: z1, inward: -1 },
    { axis: 'z', at: z0, a: x0, b: x1, inward: 1 },
    { axis: 'z', at: z1, a: x0, b: x1, inward: -1 },
  ];
  for (const s of sides) {
    if (r.id.startsWith('concourse') && s.axis === 'z') continue; // concourse ends are open
    if (r.id === 'tunnel' && s.axis === 'x') continue;
    const gaps: { a: number; b: number; y0: number; y1: number }[] = [];
    for (const d of doors) {
      if (d.level !== r.level) continue;
      const [dx0, dz0, dx1, dz1] = d.rect;
      if (s.axis === 'x' && s.at >= dx0 - 0.35 && s.at <= dx1 + 0.35 && dz1 > s.a && dz0 < s.b) gaps.push({ a: dz0, b: dz1, y0: d.floorY, y1: d.floorY + d.height });
      if (s.axis === 'z' && s.at >= dz0 - 0.35 && s.at <= dz1 + 0.35 && dx1 > s.a && dx0 < s.b) gaps.push({ a: dx0, b: dx1, y0: d.floorY, y1: d.floorY + d.height });
    }
    for (const o of openings) {
      const [ox0, oz0, ox1, oz1] = o.rect;
      if (s.axis === 'x' && s.at >= ox0 - 0.35 && s.at <= ox1 + 0.35 && oz1 > s.a && oz0 < s.b) gaps.push({ a: oz0, b: oz1, y0: o.y0, y1: o.y1 });
      if (s.axis === 'z' && s.at >= oz0 - 0.35 && s.at <= oz1 + 0.35 && ox1 > s.a && ox0 < s.b) gaps.push({ a: ox0, b: ox1, y0: o.y0, y1: o.y1 });
    }
    gaps.sort((p, q) => p.a - q.a);
    const emit = (a: number, b: number, ya: number, yb: number) => {
      if (b - a < 0.01 || yb - ya < 0.01) return;
      if (s.axis === 'x') {
        const xa = s.inward > 0 ? s.at : s.at - t;
        c.span(F, r.wall, xa, ya, a, xa + t, yb, b, order);
      } else {
        const za = s.inward > 0 ? s.at : s.at - t;
        c.span(F, r.wall, a, ya, za, b, yb, za + t, order);
      }
    };
    let cur = s.a;
    for (const g of gaps) {
      const a = Math.max(s.a, g.a);
      const b = Math.min(s.b, g.b);
      emit(cur, a, y0, y1);
      emit(a, b, y0, Math.max(y0, g.y0));
      emit(a, b, Math.min(y1, g.y1), y1);
      cur = Math.max(cur, b);
    }
    emit(cur, s.b, y0, y1);
  }
}

function floorAndCeiling(c: Collector, r: Room) {
  const [x0, z0, x1, z1] = r.rect;
  const order = roomOrder(r);
  c.plane(F, r.floor, x0, z0, x1, z1, r.floorY + 0.16, order);
  if (r.id.startsWith('concourse')) {
    // Finished soffit following the underside of the raked stand
    const side = r.rect[0] < 0 ? -1 : 1;
    const ax = 50;
    const bx = 58;
    const ya = 4.45;
    const yb = 4.45 + (bx - ax) * 0.45;
    const len = Math.hypot(bx - ax, yb - ya);
    const g = new THREE.PlaneGeometry(len, z1 - z0);
    g.rotateX(Math.PI / 2);
    g.rotateZ(side * Math.atan2(yb - ya, bx - ax));
    g.translate(side * (ax + bx) / 2, (ya + yb) / 2 - 0.05, (z0 + z1) / 2);
    c.add(F, 'soffit', g, order);
    c.span(F, 'soffit', Math.min(side * 58, side * 60), yb - 0.06, z0, Math.max(side * 58, side * 60), yb - 0.04, z1, order);
    return;
  }
  // Ceiling: downward-facing plane + light panels
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(Math.PI / 2);
  g.translate((x0 + x1) / 2, r.floorY + r.height - 0.02, (z0 + z1) / 2);
  c.add(F, 'ceiling', g, order);
  const nx = Math.max(1, Math.floor((x1 - x0) / 3));
  const nz = Math.max(1, Math.floor((z1 - z0) / 3));
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const cx = x0 + ((x1 - x0) * (i + 0.5)) / nx;
      const cz = z0 + ((z1 - z0) * (j + 0.5)) / nz;
      c.span(F, 'ceilingLight', cx - 0.6, r.floorY + r.height - 0.06, cz - 0.3, cx + 0.6, r.floorY + r.height - 0.03, cz + 0.3, order);
    }
}

function lockers(c: Collector, mat: string, x0: number, z0: number, x1: number, z1: number, facing: 'x+' | 'x-' | 'z+' | 'z-', order: number) {
  const alongZ = facing.startsWith('x');
  const len = alongZ ? z1 - z0 : x1 - x0;
  const n = Math.floor(len / 0.76);
  for (let i = 0; i < n; i++) {
    const a = (alongZ ? z0 : x0) + i * 0.76 + 0.02;
    const b = a + 0.72;
    const sign = facing.endsWith('+') ? 1 : -1;
    if (alongZ) {
      const xBack = sign > 0 ? x0 : x1;
      const xFront = xBack + sign * 0.55;
      c.span(F, mat, Math.min(xBack, xFront), 0.16, a, Math.max(xBack, xFront), 2.2, b, order);
      // open cubby recess + bench seat
      c.span(F, 'rubberBlack', Math.min(xFront, xFront + sign * 0.01), 1.2, a + 0.06, Math.max(xFront, xFront + sign * 0.01), 2.0, b - 0.06, order);
      c.span(F, 'wood', Math.min(xFront, xFront + sign * 0.38), 0.45, a, Math.max(xFront, xFront + sign * 0.38), 0.5, b, order);
    } else {
      const zBack = sign > 0 ? z0 : z1;
      const zFront = zBack + sign * 0.55;
      c.span(F, mat, a, 0.16, Math.min(zBack, zFront), b, 2.2, Math.max(zBack, zFront), order);
      c.span(F, 'rubberBlack', a + 0.06, 1.2, Math.min(zFront, zFront + sign * 0.01), b - 0.06, 2.0, Math.max(zFront, zFront + sign * 0.01), order);
      c.span(F, 'wood', a, 0.45, Math.min(zFront, zFront + sign * 0.38), b, 0.5, Math.max(zFront, zFront + sign * 0.38), order);
    }
  }
}

function bench(c: Collector, r: Rect, order: number) {
  c.span(F, 'wood', r[0], 0.42, r[1], r[2], 0.5, r[3], order);
  c.span(F, 'steel', r[0] + 0.1, 0.16, r[1] + 0.1, r[2] - 0.1, 0.42, r[1] + 0.25, order);
  c.span(F, 'steel', r[0] + 0.1, 0.16, r[3] - 0.25, r[2] - 0.1, 0.42, r[3] - 0.1, order);
}

function desk(c: Collector, r: Rect, y: number, order: number, top = 'desk') {
  c.span(F, top, r[0], y + 0.72, r[1], r[2], y + 0.76, r[3], order);
  c.span(F, 'steel', r[0] + 0.05, y, r[1] + 0.05, r[0] + 0.1, y + 0.72, r[3] - 0.05, order);
  c.span(F, 'steel', r[2] - 0.1, y, r[1] + 0.05, r[2] - 0.05, y + 0.72, r[3] - 0.05, order);
}

function chair(c: Collector, x: number, y: number, z: number, order: number) {
  c.span(F, 'chair', x - 0.23, y + 0.45, z - 0.23, x + 0.23, y + 0.5, z + 0.23, order);
  c.span(F, 'chair', x - 0.03, y, z - 0.03, x + 0.03, y + 0.45, z + 0.03, order);
}

export function buildInteriors(c: Collector) {
  for (const r of rooms) {
    floorAndCeiling(c, r);
    finishPanels(c, r);
  }

  // ---------- West concourse ----------
  const recog = recognitionWallTexture();
  c.sign(F, recog, 24, 4, -50.06, 2.4, 0, -Math.PI / 2, 0.6);
  // overhead wayfinding
  const wf = (text: string, z: number, arrow: 'left' | 'right' | 'up' | 'none', rot = 0) =>
    c.sign(F, signTexture(text, { arrow, w: 768, h: 128 }), 3.2, 0.55, -55, 3.6, z, rot, 0.62);
  wf('Restrooms · Concessions', 20, 'up');
  wf('Elevator · Press level', -6, 'up');
  wf('Seating ramp · Exit', -2, 'up', Math.PI);
  wf('Sections W1–W5', 12, 'up', Math.PI);
  // door signs on the WSB front (facing the concourse, +x)
  const doorSign = (text: string, z: number, bg = '#1d3d70', w = 1.6) => c.sign(F, signTexture(text, { bg, w: 512, h: 128 }), w, 0.4, -59.95, 2.75, z, Math.PI / 2, 0.7);
  doorSign('WOMEN', 25.1);
  doorSign('MEN', 19.1);
  doorSign('STAFF ONLY · OPERATIONS', -1.0, '#4a4f57', 2.2);
  doorSign('ELEVATOR · PRESS LEVEL', -11.2, '#1d3d70', 2.4);
  doorSign('STORAGE · STAFF', -20.0, '#4a4f57', 1.8);
  c.sign(F, signTexture('TEAM & STAFF ONLY', { bg: '#7a2a24', w: 512, h: 128 }), 1.8, 0.45, -54, 2.75, -28.55, 0, 0.7);
  // menu boards above the counter (concourse side)
  c.sign(F, menuBoardTexture(), 7.6, 1.9, -59.95, 3.45, 9.6, Math.PI / 2, 0.75, { emissive: '#ffffff', emissiveIntensity: 0.35 });
  // queue rails
  for (const z of [6.4, 9.6, 12.8]) {
    c.span(F, 'queueRail', -59.0, 0.95, z - 0.02, -55.5, 1.0, z + 0.02, 0.7);
    c.span(F, 'queueRail', -55.55, 0.16, z - 0.03, -55.45, 1.0, z + 0.03, 0.7);
  }
  // concourse light fixtures under the rake
  for (const side of [-1, 1]) for (let z = -24; z <= 24; z += 6) c.span(F, 'ceilingLight', side * 55 - 0.5, 4.45, z - 0.15, side * 55 + 0.5, 4.5, z + 0.15, 0.6);
  // bins & a drinking fountain
  c.span(F, 'equipmentBlue', -50.6, 0.16, 16, -50.1, 1.0, 16.6, 0.7);
  c.span(F, 'stainless', -50.4, 0.6, -15, -50.0, 1.0, -14.2, 0.7);

  // ---------- Concessions ----------
  c.span(F, 'stainless', -60.9, 0.16, 5.6, -60.3, 0.95, 13.6, 0.72);
  c.span(F, 'counterTop', -61.0, 0.95, 5.6, -59.9, 1.02, 13.6, 0.72);
  c.span(F, 'shutter', -60.35, 2.5, 5.6, -60.1, 2.75, 13.6, 0.72); // rolled-up shutter housing
  c.span(F, 'stainless', -63.6, 0.16, 5.6, -62.9, 0.9, 13.6, 0.73); // back counter
  for (let z = 6.2; z < 13.2; z += 1.4) c.span(F, 'equipment', -63.5, 0.9, z, -63.0, 1.5, z + 0.9, 0.73);
  c.span(F, 'stainless', -63.9, 2.2, 5.8, -62.6, 2.7, 13.4, 0.73); // hood
  c.span(F, 'stainless', -67.6, 0.16, 8.0, -66.0, 0.92, 12.0, 0.73); // prep island
  c.span(F, 'cooler', -72.0, 0.16, 4.3, -68.2, 2.6, 7.4, 0.73); // walk-in cooler
  c.span(F, 'doorFrame', -68.22, 0.2, 5.2, -68.15, 2.2, 6.4, 0.73);
  for (let y = 0.4; y < 2.3; y += 0.6) c.span(F, 'stainless', -72.0, y, 7.6, -71.3, y + 0.04, 16.2, 0.74); // shelving
  for (let z = 8; z < 16; z += 1.1) c.span(F, 'cushion', -71.9, 0.44, z, -71.4, 0.8, z + 0.6, 0.74);

  // ---------- Restrooms ----------
  const stalls = (x0: number, _x1: number, zWall: number, dir: number, n: number, accessibleLast: boolean) => {
    let x = x0;
    for (let i = 0; i < n; i++) {
      const w = accessibleLast && i === n - 1 ? 1.9 : 1.0;
      const zf = zWall + dir * 1.8;
      c.span(F, 'partition', x - 0.02, 0.35, Math.min(zWall, zf), x + 0.02, 2.1, Math.max(zWall, zf), 0.76);
      c.span(F, 'partition', x + 0.05, 0.35, Math.min(zf, zf + dir * 0.03), x + w - 0.65, 2.1, Math.max(zf, zf + dir * 0.03), 0.76);
      c.span(F, 'fixture', x + w / 2 - 0.2, 0.16, Math.min(zWall + dir * 0.05, zWall + dir * 0.75), x + w / 2 + 0.2, 0.55, Math.max(zWall + dir * 0.05, zWall + dir * 0.75), 0.76);
      if (accessibleLast && i === n - 1) c.span(F, 'stainless', x + 0.2, 0.85, Math.min(zWall, zWall + dir * 0.05), x + w - 0.2, 0.9, Math.max(zWall, zWall + dir * 0.05), 0.76);
      x += w;
    }
    c.span(F, 'partition', x - 0.02, 0.35, Math.min(zWall, zWall + dir * 1.8), x + 0.02, 2.1, Math.max(zWall, zWall + dir * 1.8), 0.76);
  };
  stalls(-72.0, -63.6, 28.3, -1, 7, true);
  stalls(-72.0, -65.0, 22.3, -1, 6, true);
  const sinks = (x0: number, x1: number, zWall: number, dir: number) => {
    c.span(F, 'counterTop', x0, 0.82, Math.min(zWall, zWall + dir * 0.6), x1, 0.88, Math.max(zWall, zWall + dir * 0.6), 0.77);
    for (let x = x0 + 0.5; x < x1 - 0.3; x += 1.0) c.span(F, 'fixture', x - 0.22, 0.84, Math.min(zWall + dir * 0.1, zWall + dir * 0.5), x + 0.22, 0.9, Math.max(zWall + dir * 0.1, zWall + dir * 0.5), 0.77);
    c.span(F, 'glassInterior', x0, 1.2, Math.min(zWall, zWall + dir * 0.02), x1, 2.0, Math.max(zWall, zWall + dir * 0.02), 0.77);
  };
  sinks(-70.6, -64.4, 22.5, 1);
  sinks(-70.6, -64.6, 16.5, 1);
  for (let x = -63.6; x < -61.4; x += 0.8) c.span(F, 'fixture', x, 0.6, 16.5, x + 0.4, 1.2, 16.85, 0.77); // urinals

  // ---------- Operations (MEP equipment is mep.finish) ----------
  const M: GroupId = 'mep.finish';
  c.span(M, 'equipmentBlue', -72.0, 0.16, -7.8, -67.4, 2.6, -3.0, 0.5); // AHU
  c.span(M, 'duct', -70.5, 2.6, -6.2, -69.0, 3.7, -4.6, 0.5);
  c.span(M, 'duct', -70.5, 3.3, -6.2, -61.0, 3.8, -4.6, 0.5);
  for (let z = -1.5; z < 3.8; z += 0.9) c.span(M, 'equipment', -72.0, 0.16, z, -70.9, 2.3, z + 0.85, 0.55); // switchgear
  for (let z = -1.4; z < 3.6; z += 0.9) c.span(M, 'screen', -70.88, 1.6, z + 0.1, -70.86, 1.9, z + 0.7, 0.55);
  c.cyl(M, 'cooler', 0.45, 0.45, 1.9, -68.6, 0.16, 3.3, 0.55, 16); // water heater
  c.cyl(M, 'cooler', 0.45, 0.45, 1.9, -66.9, 0.16, 3.3, 0.55, 16);
  c.span(M, 'pipe', -69.6, 2.2, 3.1, -64.4, 2.35, 3.25, 0.55);
  c.cyl(M, 'fire', 0.1, 0.1, 3.6, -65.2, 0.16, 3.6, 0.55, 10); // fire riser
  c.span(M, 'fire', -65.45, 1.2, 3.45, -64.95, 1.45, 3.8, 0.55);
  for (const z of [-7.5, -2.5, 1.5]) c.span(M, 'conduit', -71.9, 3.4, z, -60.4, 3.5, z + 0.12, 0.55);
  c.span(M, 'pipe', -66, 3.6, -8.0, -65.8, 3.75, 4.0, 0.55);
  desk(c, [-63.4, -8.1, -61.4, -6.7], 0, 0.8);
  c.span(F, 'screen', -63.2, 0.95, -8.0, -61.6, 1.5, -7.95, 0.8);
  chair(c, -62.4, 0, -6.2, 0.8);
  c.sign(F, signTexture('FACILITY OPERATIONS', { bg: '#4a4f57', w: 768, h: 128 }), 3.0, 0.5, -60.36, 3.2, -1.0, -Math.PI / 2, 0.8);

  // ---------- Core: elevator & stair ----------
  c.span(F, 'elevator', -67.9, 0.16, -12.6, -67.8, 2.4, -10.6, 0.8);
  c.span(F, 'doorFrame', -67.95, 2.4, -12.7, -67.8, 2.6, -10.5, 0.8);
  for (let i = 0; i < 12; i++) c.span(F, 'concrete', -71.9, 0.16, -14.0 + i * 0.28, -69.6, 0.16 + (i + 1) * 0.3, -13.72 + i * 0.28, 0.8);
  c.sign(F, signTexture('PRESS LEVEL', { arrow: 'up', w: 512, h: 128 }), 1.6, 0.4, -67.7, 2.9, -11.6, Math.PI / 2, 0.8);
  // press-level elevator door
  c.span(F, 'elevator', -67.7, PRESS_FLOOR_Y, -12.6, -67.6, PRESS_FLOOR_Y + 2.3, -10.6, 0.9);

  // ---------- Storage ----------
  for (const x of [-72.0, -67.8, -64.2]) {
    const x1 = x === -72.0 ? -70.8 : x + 1.2;
    const z0 = x === -72.0 ? -28.3 : -26.0;
    const z1 = x === -72.0 ? -14.3 : -16.0;
    for (let y = 0.3; y < 2.4; y += 0.7) c.span(F, 'stainless', x, y, z0, x1, y + 0.04, z1, 0.5);
    for (let z = z0 + 0.3; z < z1 - 0.6; z += 1.3) c.span(F, 'cushion', x + 0.1, 0.34, z, x1 - 0.1, 0.7, z + 0.8, 0.5);
  }

  // ---------- Team corridor & tunnel ----------
  c.sign(F, lockerWallTexture('TO FIELD →', '#041e42'), 3.4, 0.55, -52.15, 2.6, -46.8, -Math.PI / 2, 0.2);
  c.sign(F, signTexture('HOME', { bg: '#1d3d70', w: 512, h: 128 }), 1.2, 0.35, -55.85, 2.7, -36, Math.PI / 2, 0.2);
  c.sign(F, signTexture('VISITORS', { bg: '#4a4f57', w: 512, h: 128 }), 1.4, 0.35, -52.15, 2.7, -52, -Math.PI / 2, 0.2);
  c.sign(F, signTexture('ATHLETIC TRAINING', { bg: '#1d65a6', w: 768, h: 128 }), 1.9, 0.32, -52.15, 2.7, -32, -Math.PI / 2, 0.2);
  c.sign(F, lockerWallTexture('BEHREND', '#1d3d70'), 4.2, 0.65, -45, 2.5, -40.65, Math.PI, 0.2);
  // tunnel stripe & lights
  for (let x = -51.5; x < -38.6; x += 1.5) c.span(F, 'ceilingLight', x, 2.92, -43.2, x + 0.8, 2.96, -42.8, 0.2);

  // ---------- Home locker ----------
  lockers(c, 'lockerHome', -62.4, -43.4, -61.85, -41.6, 'x+', 0.15);
  lockers(c, 'lockerHome', -62.4, -40.2, -61.85, -29.5, 'x+', 0.15);
  lockers(c, 'lockerHome', -61.8, -44.0, -56.2, -43.45, 'z+', 0.15);
  lockers(c, 'lockerHome', -61.8, -29.45, -56.2, -28.9, 'z-', 0.15);
  c.span(F, 'door', -62.42, 0.16, -41.5, -62.38, 2.2, -40.3, 0.15); // to showers/WC
  c.sign(F, signTexture('SHOWERS · WC', { bg: '#1d3d70', w: 512, h: 128 }), 1.1, 0.28, -62.35, 2.45, -40.9, Math.PI / 2, 0.15);
  bench(c, [-59.9, -41.0, -58.5, -32.0], 0.15);
  c.sign(F, whiteboardTexture('GAME PLAN'), 3.2, 1.4, -56.15, 1.6, -40.7, -Math.PI / 2, 0.15);
  c.sign(F, lockerWallTexture('HOME', '#041e42'), 5.2, 0.8, -62.35, 3.2, -35.0, Math.PI / 2, 0.15);

  // ---------- Coaches & officials ----------
  desk(c, [-63.0, -54.0, -59.0, -50.0], 0, 0.1, 'wood');
  for (const [x, z] of [[-63.5, -52], [-58.5, -52], [-61, -54.5], [-61, -49.5]] as [number, number][]) chair(c, x, 0, z, 0.1);
  c.span(F, 'screen', -65.68, 1.2, -54.0, -65.64, 2.3, -50.5, 0.1);
  c.sign(F, whiteboardTexture('COACHES'), 2.6, 1.2, -60.8, 1.6, -57.65, 0, 0.1);

  // ---------- Visitor locker ----------
  lockers(c, 'lockerVisitor', -51.9, -57.7, -46.3, -57.15, 'z+', 0.1);
  lockers(c, 'lockerVisitor', -46.25, -57.1, -45.7, -45.6, 'x-', 0.1);
  bench(c, [-50.2, -55.2, -49.6, -48.8], 0.1);
  bench(c, [-49.2, -55.2, -48.6, -48.8], 0.1);
  c.span(F, 'door', -45.72, 0.16, -50.0, -45.68, 2.2, -48.8, 0.1);
  c.sign(F, lockerWallTexture('VISITORS', '#4a4f57'), 3.6, 0.6, -49, 3.1, -57.64, 0, 0.1);

  // ---------- Athletic training ----------
  for (const z of [-39.0, -35.6]) {
    c.span(F, 'table', -49.6, 0.75, z, -47.6, 0.85, z + 2.0, 0.2);
    c.span(F, 'steel', -49.4, 0.16, z + 0.2, -47.8, 0.75, z + 1.8, 0.2);
  }
  for (let y = 0.4; y < 2.2; y += 0.55) c.span(F, 'stainless', -42.9, y, -40.4, -42.3, y + 0.04, -30.0, 0.2);
  for (let z = -40; z < -30.4; z += 0.9) c.span(F, 'cushion', -42.85, 0.44, z, -42.4, 0.74, z + 0.6, 0.2);
  c.span(F, 'equipmentBlue', -45.4, 0.16, -40.4, -43.6, 1.0, -38.4, 0.2); // carts
  c.span(F, 'cooler', -51.8, 0.16, -30.2, -50.6, 1.6, -29.0, 0.2); // ice/hydration
  c.span(F, 'stainless', -51.8, 0.8, -32.9, -51.2, 0.9, -31.6, 0.2);

  // ---------- Press level ----------
  const PY = PRESS_FLOOR_Y;
  desk(c, [-61.0, -4.2, -60.2, 4.2], PY, 0.88, 'counterTop');
  desk(c, [-63.6, -2.8, -62.8, 2.8], PY, 0.88, 'counterTop');
  for (let z = -3.6; z <= 3.6; z += 1.2) {
    chair(c, -61.5, PY, z, 0.88);
    c.span(F, 'screen', -60.95, PY + 0.77, z - 0.25, -60.9, PY + 1.1, z + 0.25, 0.88);
  }
  for (let z = -2.4; z <= 2.4; z += 1.2) chair(c, -64.1, PY, z, 0.88);
  c.span(F, 'screen', -66.18, PY + 1.3, -3.0, -66.14, PY + 2.2, -0.5, 0.88);
  c.span(F, 'screen', -66.18, PY + 1.3, 0.5, -66.14, PY + 2.2, 3.0, 0.88);
  desk(c, [-61.0, -8.8, -60.2, -4.8], PY, 0.9, 'counterTop');
  c.span(F, 'equipment', -61.0, PY + 0.76, -8.0, -60.4, PY + 0.95, -5.6, 0.9); // PA console
  chair(c, -61.6, PY, -6.8, 0.9);
  desk(c, [-61.0, 4.8, -60.2, 8.8], PY, 0.9, 'counterTop');
  c.span(F, 'chair', -63.6, PY, 7.0, -63.2, PY + 1.3, 7.4, 0.9); // tripod
  c.span(F, 'rubberBlack', -63.8, PY + 1.3, 6.9, -63.0, PY + 1.7, 7.5, 0.9); // camera
  c.sign(F, signTexture('ON AIR', { bg: '#7a2a24', w: 256, h: 96 }), 0.8, 0.3, -66.16, PY + 2.4, 6.8, Math.PI / 2, 0.9, { emissive: '#ffffff', emissiveIntensity: 0.5 });
  c.sign(F, signTexture('PRESS BOX', { bg: '#041e42', w: 512, h: 128 }), 1.6, 0.4, -66.45, PY + 2.4, 0, -Math.PI / 2, 0.9);
  c.sign(F, signTexture('PA · GAME CONTROL', { bg: '#1d3d70', w: 512, h: 128 }), 1.5, 0.35, -66.45, PY + 2.4, -6.8, -Math.PI / 2, 0.9);
  c.sign(F, signTexture('BROADCAST', { bg: '#1d3d70', w: 512, h: 128 }), 1.4, 0.35, -66.45, PY + 2.4, 6.8, -Math.PI / 2, 0.9);
  // Exterior project wordmark on the press box fascia (original text)
  c.sign('envelope.walls', signTexture('BEHREND STADIUM', { bg: '#041e42', w: 1024, h: 128, weight: 800 }), 12, 1.1, -59.2, 14.15, 0, Math.PI / 2, 0.9);
  // Stand section signs on the rear parapet (field side)
  for (let b = 0; b < STAND.blocks; b++) {
    const z = -STAND.halfLen + STAND.aisleW + b * (STAND.blockW + STAND.aisleW) + STAND.blockW / 2;
    c.sign('seating.west', signTexture(`W${b + 1}`, { bg: '#1d3d70', w: 128, h: 128 }), 0.9, 0.9, -59.55, 9.4, z, Math.PI / 2, 0.98);
    c.sign('seating.east', signTexture(`E${b + 1}`, { bg: '#1d3d70', w: 128, h: 128 }), 0.9, 0.9, 59.55, 9.4, z, -Math.PI / 2, 0.98);
  }
  // Core tower sign
  c.sign('envelope.walls', signTexture('PRESS', { bg: '#041e42', w: 256, h: 128 }), 2.6, 1.3, (CORE_TOWER[0] + CORE_TOWER[2]) / 2, 12.2, CORE_TOWER[1] - 0.05, Math.PI, 0.9);
}

/** Color-coded rough-in routes (ducts blue, conduit orange, water green). */
export function buildMEPRough(c: Collector) {
  const R: GroupId = 'mep.rough';
  // West support building trunk lines
  c.span(R, 'duct', -67.5, 3.3, -28, -66.5, 3.8, 28, 0.2);
  for (const z of [-20, -11, -2, 10, 19, 25]) c.span(R, 'duct', -66.5, 3.45, z - 0.3, -61, 3.75, z + 0.3, 0.3);
  c.span(R, 'conduit', -61.0, 3.85, -28, -60.8, 3.95, 28, 0.25);
  c.span(R, 'pipe', -71.5, 3.6, 4, -71.3, 3.75, 28, 0.4);
  for (const z of [6, 12, 18, 24]) c.span(R, 'pipe', -71.5, 3.6, z, -63, 3.7, z + 0.15, 0.45);
  // Team wing
  c.span(R, 'duct', -54.5, 3.3, -57.5, -53.5, 3.8, -29, 0.1);
  for (const z of [-55, -50, -42, -36, -31]) {
    c.span(R, 'duct', -65, 3.45, z - 0.25, -54.5, 3.7, z + 0.25, 0.15);
    c.span(R, 'duct', -53.5, 3.45, z - 0.25, -43, 3.7, z + 0.25, 0.15);
  }
  c.span(R, 'conduit', -52.4, 3.85, -57.5, -52.25, 3.95, -29, 0.12);
  c.span(R, 'pipe', -65.5, 3.6, -57, -65.3, 3.75, -29, 0.14);
  // Press box power/data tray and feed down the core
  c.span(R, 'conduit', -67.8, PRESS_FLOOR_Y + 2.7, -9, -67.6, PRESS_FLOOR_Y + 2.8, 9, 0.8);
  c.span(R, 'conduit', -63.2, 0.2, -13.0, -63.0, PRESS_FLOOR_Y + 2.8, -12.8, 0.75);
  // Feeds to light towers & scoreboard (under the concourse ceilings / in trenches)
  c.span(R, 'conduit', -55.5, 4.0, -28.6, -55.3, 4.1, 28.6, 0.5);
  c.span(R, 'conduit', 55.3, 4.0, -28.6, 55.5, 4.1, 28.6, 0.6);
  c.span(R, 'pipe', 64, 3.6, -28, 64.2, 3.75, 28, 0.7);
  c.span(R, 'duct', 63.5, 3.3, -28, 64.5, 3.8, 28, 0.7);
}
