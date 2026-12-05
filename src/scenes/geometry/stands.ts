import * as THREE from 'three';
import type { Collector } from './builder';
import { aisleRange, blockZ0, REAR_Y, rowTopY, STAND } from '../layout';
import { generatePositions } from '../seating';
import { material, type GroupUniforms } from './materials';
import type { GroupId } from '../../domain/types';

const FRAME_Z = Array.from({ length: 11 }, (_, k) => -STAND.halfLen + k * 5.72);

/** Footings + raker steel + precast risers + walkways + ramps + rails for both stands. */
export function buildStands(c: Collector) {
  for (const side of [-1, 1] as const) {
    const half = side < 0 ? 0 : 0.5; // west first, then east
    const X = (ax: number) => side * ax;
    const lo = (a: number, b: number) => Math.min(X(a), X(b));
    const hi = (a: number, b: number) => Math.max(X(a), X(b));

    // --- Footings under every column line
    FRAME_Z.forEach((z, k) => {
      const order = half + (k / FRAME_Z.length) * 0.5;
      for (const ax of [42, 46, 50, 54, 58, 59.6]) c.box('foundation.footings', 'footing', 1.3, 0.6, 1.3, X(ax), 0, z, order);
    });

    // --- Steel: raker beams, columns, longitudinal ties
    FRAME_Z.forEach((z, k) => {
      const order = half + (k / FRAME_Z.length) * 0.5;
      const front = new THREE.Vector3(X(42), STAND.walkwayY - 0.45, z);
      const rear = new THREE.Vector3(X(58.6), REAR_Y - 0.45, z);
      c.beam('structure.steel', 'steel', front, rear, 0.45, order);
      for (const ax of [46, 50, 54, 58]) {
        const top = STAND.walkwayY - 0.45 + (ax - 42) * (STAND.rise / STAND.tread);
        // Columns start at grade (inside the footing) so they meet the finished floor once footings are covered.
        c.span('structure.steel', 'steel', X(ax) - 0.15, 0, z - 0.15, X(ax) + 0.15, top, z + 0.15, order);
        // White base collar where concourse columns meet the floor (installed with the finishes)
        if (ax === 54 || ax === 58) c.span('interior.finishes', 'baseTrim', X(ax) - 0.24, 0.16, z - 0.24, X(ax) + 0.24, 0.46, z + 0.24, 0.6);
      }
      c.span('structure.steel', 'steel', X(59.6) - 0.15, 0, z - 0.15, X(59.6) + 0.15, REAR_Y + 1.0, z + 0.15, order);
      c.span('structure.steel', 'steel', X(42) - 0.15, 0.6, z - 0.15, X(42) + 0.15, STAND.walkwayY - 0.45, z + 0.15, order);
    });
    for (const ax of [46, 50, 54, 58, 59.6]) {
      const y = ax === 59.6 ? REAR_Y - 0.4 : STAND.walkwayY - 0.75 + (ax - 42) * (STAND.rise / STAND.tread);
      c.span('structure.steel', 'steel', X(ax) - 0.12, y, -STAND.halfLen, X(ax) + 0.12, y + 0.3, STAND.halfLen, half + 0.48);
    }

    // --- Precast: front wall, walkway, treads per block, stepped aisles, rear walkway
    const G: GroupId = 'structure.risers';
    c.span(G, 'precast', lo(39.4, 39.6), 0, -STAND.halfLen, hi(39.4, 39.6), STAND.walkwayY, STAND.halfLen, half + 0.01);
    c.span(G, 'precast', lo(39.6, 42), STAND.walkwayY - 0.25, -STAND.halfLen, hi(39.6, 42), STAND.walkwayY, STAND.halfLen, half + 0.02);
    for (let b = 0; b < STAND.blocks; b++) {
      const z0 = blockZ0(b);
      const z1 = z0 + STAND.blockW;
      for (let r = 0; r < STAND.rows; r++) {
        const order = half + ((b + (r + 1) / STAND.rows) / STAND.blocks) * 0.5;
        const top = rowTopY(r);
        const xf = 42 + STAND.tread * r;
        c.span(G, 'precast', lo(xf, xf + STAND.tread), top - 0.15, z0, hi(xf, xf + STAND.tread), top, z1, order);
        c.span(G, 'precast', lo(xf, xf + 0.15), top - STAND.rise - 0.15, z0, hi(xf, xf + 0.15), top, z1, order);
      }
    }
    for (let a = 0; a <= STAND.blocks; a++) {
      const [z0, z1] = aisleRange(a);
      for (let r = 0; r < STAND.rows; r++) {
        const order = half + ((Math.min(a, STAND.blocks - 1) + (r + 1) / STAND.rows) / STAND.blocks) * 0.5;
        const top = rowTopY(r);
        const xf = 42 + STAND.tread * r;
        c.span(G, 'precast', lo(xf, xf + 0.4), top - 0.18 - 0.15, z0, hi(xf, xf + 0.4), top - 0.18, z1, order);
        c.span(G, 'precast', lo(xf + 0.4, xf + 0.8), top - 0.15, z0, hi(xf + 0.4, xf + 0.8), top, z1, order);
        c.span(G, 'precast', lo(xf, xf + 0.12), top - STAND.rise - 0.15, z0, hi(xf, xf + 0.12), top - 0.18, z1, order);
        c.span(G, 'precast', lo(xf + 0.4, xf + 0.5), top - 0.33, z0, hi(xf + 0.4, xf + 0.5), top, z1, order);
      }
    }
    c.span(G, 'precast', lo(58, 59.8), REAR_Y - 0.3, -STAND.halfLen, hi(58, 59.8), REAR_Y, STAND.halfLen, half + 0.5);
    // Accessible ramp along the south end and north stair
    const rampN = 12;
    for (let i = 0; i < rampN; i++) {
      const a0 = 42 + (14.4 * i) / rampN;
      const a1 = 42 + (14.4 * (i + 1)) / rampN;
      const y = STAND.walkwayY * (1 - (i + 0.5) / rampN);
      c.span(G, 'precast', lo(a0, a1), 0, STAND.halfLen, hi(a0, a1), y, STAND.halfLen + 2.0, half + 0.03);
    }
    c.span(G, 'precast', lo(39.6, 42), 0, STAND.halfLen, hi(39.6, 42), STAND.walkwayY, STAND.halfLen + 2.0, half + 0.03);
    for (let i = 0; i < 7; i++) {
      const zA = -STAND.halfLen - (2.4 * i) / 7;
      const zB = -STAND.halfLen - (2.4 * (i + 1)) / 7;
      c.span(G, 'precast', lo(39.6, 41.9), 0, zB, hi(39.6, 41.9), STAND.walkwayY * (1 - (i + 0.5) / 7), zA, half + 0.03);
    }
  }
}

/** Stand end walls (with the concourse opening), back cladding and under-stand closure. */
export function buildStandEnvelope(c: Collector) {
  for (const side of [-1, 1] as const) {
    const s = new THREE.Shape();
    s.moveTo(39.4, 0);
    s.lineTo(50, 0);
    s.lineTo(50, 4.45);
    s.lineTo(59.8, 4.45);
    s.lineTo(59.8, REAR_Y + 1.1);
    s.lineTo(58, REAR_Y + 0.6);
    s.lineTo(42, STAND.walkwayY + 0.6);
    s.lineTo(39.4, STAND.walkwayY + 0.6);
    s.lineTo(39.4, 0);
    for (const zFace of [-STAND.halfLen, STAND.halfLen]) {
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false });
      if (side < 0) {
        g.scale(-1, 1, 1);
      }
      g.translate(0, 0, zFace > 0 ? zFace - 0.3 : zFace);
      if (side < 0) {
        // mirrored geometry flips winding; recompute normals for lighting
        const idx = g.index;
        if (idx) {
          const arr = idx.array as Uint16Array | Uint32Array;
          for (let i = 0; i < arr.length; i += 3) [arr[i + 1], arr[i + 2]] = [arr[i + 2], arr[i + 1]];
        } else {
          const pos = g.attributes.position.array as Float32Array;
          for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) [pos[i + 3 + k], pos[i + 6 + k]] = [pos[i + 6 + k], pos[i + 3 + k]];
        }
        g.computeVertexNormals();
      }
      c.add('envelope.walls', 'concrete', g, side < 0 ? 0.05 : 0.55);
    }
    // Back cladding of the stand above the support-building roof
    const xa = side * 59.6;
    const xb = side * 60.0;
    c.span('envelope.walls', 'navyPanel', Math.min(xa, xb), 4.4, -STAND.halfLen, Math.max(xa, xb), REAR_Y + 1.1, STAND.halfLen, side < 0 ? 0.3 : 0.8);
    // Under-stand closure wall facing the concourse
    const ua = side * 49.7;
    const ub = side * 50.0;
    c.span('envelope.walls', 'concrete', Math.min(ua, ub), 0, -STAND.halfLen, Math.max(ua, ub), 4.5, STAND.halfLen, side < 0 ? 0.2 : 0.7);
  }
}

/** Rails installed with the seating. */
export function buildRails(c: Collector) {
  for (const side of [-1, 1] as const) {
    const g: GroupId = side < 0 ? 'seating.west' : 'seating.east';
    const X = (ax: number) => side * ax;
    // front rail on the front wall
    c.span(g, 'rail', Math.min(X(39.45), X(39.55)), STAND.walkwayY + 1.0, -STAND.halfLen, Math.max(X(39.45), X(39.55)), STAND.walkwayY + 1.07, STAND.halfLen, 0.95);
    for (let z = -STAND.halfLen; z <= STAND.halfLen; z += 2.86) c.span(g, 'rail', X(39.5) - 0.03, STAND.walkwayY, z - 0.03, X(39.5) + 0.03, STAND.walkwayY + 1.0, z + 0.03, 0.95);
    // glass infill
    c.span(g, 'glass', Math.min(X(39.48), X(39.52)), STAND.walkwayY + 0.1, -STAND.halfLen, Math.max(X(39.48), X(39.52)), STAND.walkwayY + 0.98, STAND.halfLen, 0.95);
    // rear rail
    c.span(g, 'rail', Math.min(X(59.7), X(59.8)), REAR_Y + 1.05, -STAND.halfLen, Math.max(X(59.7), X(59.8)), REAR_Y + 1.1, STAND.halfLen, 0.97);
    // aisle center handrails (sloped)
    for (let a = 1; a < STAND.blocks; a++) {
      const [z0, z1] = aisleRange(a);
      const zm = (z0 + z1) / 2;
      const p0 = new THREE.Vector3(X(42.2), STAND.walkwayY + 0.95, zm);
      const p1 = new THREE.Vector3(X(57.8), REAR_Y + 0.95, zm);
      c.beam(g, 'rail', p0, p1, 0.05, 0.96);
      for (let r = 2; r < STAND.rows; r += 4) {
        const ax = 42 + STAND.tread * r + 0.6;
        const y = rowTopY(r);
        c.span(g, 'rail', X(ax) - 0.025, y, zm - 0.025, X(ax) + 0.025, y + 0.95 + (0.6 * STAND.rise) / STAND.tread, zm + 0.025, 0.96);
      }
    }
    // ramp guard rails
    const rp0 = new THREE.Vector3(X(42), STAND.walkwayY + 1.0, STAND.halfLen + 2.0);
    const rp1 = new THREE.Vector3(X(56.4), 1.0, STAND.halfLen + 2.0);
    c.beam(g, 'rail', rp0, rp1, 0.05, 0.9);
    // wheelchair position markings on the platform
    for (let j = 0; j < 10; j++) {
      const z = blockZ0(STAND.accessibleBlock) + j + 0.5;
      c.span(g, 'accessibleMark', Math.min(X(40.75), X(41.95)), STAND.walkwayY, z - 0.42, Math.max(X(40.75), X(41.95)), STAND.walkwayY + 0.012, z + 0.42, 0.2 + j * 0.01);
    }
  }
}

export interface SeatMeshes {
  west: THREE.InstancedMesh[];
  east: THREE.InstancedMesh[];
  counts: { west: number[]; east: number[] };
}

/** Instanced seats (seat + companion). Install order = block by block, row by row. */
export function buildSeats(uniforms: Record<'seating.west' | 'seating.east', GroupUniforms>): SeatMeshes {
  const positions = generatePositions();
  const seatGeo = makeSeatGeometry();
  const out: SeatMeshes = { west: [], east: [], counts: { west: [], east: [] } };
  for (const side of ['west', 'east'] as const) {
    const g: 'seating.west' | 'seating.east' = side === 'west' ? 'seating.west' : 'seating.east';
    for (const type of ['seat', 'companion'] as const) {
      const list = positions.filter((p) => p.side === side && p.type === type).sort((a, b) => a.order - b.order);
      const mesh = new THREE.InstancedMesh(seatGeo, material(type === 'seat' ? 'seat' : 'companion', g, uniforms[g]), list.length);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), side === 'west' ? -Math.PI / 2 : Math.PI / 2);
      list.forEach((p, i) => {
        m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(1, 1, 1));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = `${g}:${type}`;
      mesh.userData.total = list.length;
      mesh.userData.orders = list.map((p) => p.order / 2000);
      mesh.computeBoundingSphere();
      out[side].push(mesh);
      out.counts[side].push(list.length);
    }
  }
  return out;
}

function makeSeatGeometry(): THREE.BufferGeometry {
  // Seat faces local -Z before rotation; rotation turns it toward the field.
  const pan = new THREE.BoxGeometry(0.44, 0.06, 0.4);
  pan.translate(0, 0.42, 0.02);
  const back = new THREE.BoxGeometry(0.44, 0.38, 0.05);
  back.translate(0, 0.64, 0.22);
  const stem = new THREE.BoxGeometry(0.08, 0.4, 0.08);
  stem.translate(0, 0.2, 0.05);
  const parts = [pan, back, stem].map((g) => g.toNonIndexed());
  const n = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of parts) {
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    uv.set(g.attributes.uv.array as Float32Array, o * 2);
    o += g.attributes.position.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('aOrder', new THREE.BufferAttribute(new Float32Array(n), 1));
  geo.setAttribute('aBudget', new THREE.BufferAttribute(new Float32Array(n).fill(2), 1));
  return geo;
}
