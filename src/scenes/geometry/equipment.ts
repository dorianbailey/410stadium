// Original simplified construction equipment (low-poly). Shown only for active operations.

import * as THREE from 'three';
import { WSB, TW, ESB, PRESS, type Rect } from '../layout';

const M = {
  yellow: new THREE.MeshStandardMaterial({ color: '#e2a516', roughness: 0.55, metalness: 0.2 }),
  dark: new THREE.MeshStandardMaterial({ color: '#2a2d31', roughness: 0.8 }),
  white: new THREE.MeshStandardMaterial({ color: '#eceff2', roughness: 0.6 }),
  orange: new THREE.MeshStandardMaterial({ color: '#e36b1c', roughness: 0.6 }),
  glass: new THREE.MeshStandardMaterial({ color: '#7fa6c4', roughness: 0.1, metalness: 0.5 }),
  gray: new THREE.MeshStandardMaterial({ color: '#8a939b', roughness: 0.5, metalness: 0.5 }),
  steel: new THREE.MeshStandardMaterial({ color: '#7d5a4a', roughness: 0.6, metalness: 0.4 }),
  precast: new THREE.MeshStandardMaterial({ color: '#c8c4ba', roughness: 0.85 }),
  dirt: new THREE.MeshStandardMaterial({ color: '#7a5c40', roughness: 1 }),
  snow: new THREE.MeshStandardMaterial({ color: '#f1f4f8', roughness: 0.9 }),
  blanket: new THREE.MeshStandardMaterial({ color: '#f1a623', roughness: 0.9 }),
  enclosure: new THREE.MeshStandardMaterial({ color: '#f4f6f8', roughness: 0.9, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
  hiviz: new THREE.MeshStandardMaterial({ color: '#c6f02a', roughness: 0.7 }),
  hardhat: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }),
};

function box(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  return m;
}

export function excavator(): THREE.Group {
  const g = new THREE.Group();
  g.add(box(3.2, 0.9, 1.0, M.dark, 0, 0, -1.2), box(3.2, 0.9, 1.0, M.dark, 0, 0, 1.2));
  const upper = new THREE.Group();
  upper.position.y = 0.9;
  upper.add(box(3.0, 1.2, 2.6, M.yellow, -0.3, 0, 0), box(1.2, 1.4, 1.1, M.yellow, 0.6, 1.2, -0.7), box(0.9, 0.8, 0.02, M.glass, 0.6, 1.6, -0.15));
  const boom = new THREE.Group();
  boom.position.set(1.0, 1.0, 0.4);
  boom.add(box(4.2, 0.45, 0.45, M.yellow, 2.1, -0.2, 0));
  const stick = new THREE.Group();
  stick.position.set(4.1, 0, 0);
  stick.add(box(0.4, 3.0, 0.4, M.yellow, 0, -3.0, 0), box(0.9, 0.7, 1.0, M.dark, 0.2, -3.5, 0));
  boom.add(stick);
  upper.add(boom);
  g.add(upper);
  g.userData = { boom, stick, upper };
  return g;
}

export function crane(): THREE.Group {
  const g = new THREE.Group();
  g.add(box(10, 1.4, 2.6, M.yellow, 0, 0.6, 0), box(2.4, 1.6, 2.4, M.yellow, 4.2, 2.0, 0), box(0.6, 0.5, 6.5, M.gray, -3.5, 0.2, 0), box(0.6, 0.5, 6.5, M.gray, 3.0, 0.2, 0));
  for (const x of [-3.5, -1, 1.5, 3.5]) for (const z of [-1.1, 1.1]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 12), M.dark);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.55, z * 1.2);
    g.add(w);
  }
  const turret = new THREE.Group();
  turret.position.set(-1.5, 2.0, 0);
  turret.add(box(3.0, 1.2, 2.2, M.yellow));
  const boom = new THREE.Group();
  boom.position.set(0.8, 1.2, 0);
  boom.add(box(26, 0.7, 0.7, M.yellow, 13, -0.35, 0));
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 10, 4), M.dark);
  line.position.set(26, -5, 0);
  const hook = box(0.4, 0.6, 0.4, M.orange, 26, -10.4, 0);
  boom.add(line, hook);
  turret.add(boom);
  g.add(turret);
  g.userData = { boom, turret, line, hook };
  return g;
}

export function truck(kind: 'dump' | 'mixer' | 'plow'): THREE.Group {
  const g = new THREE.Group();
  g.add(box(7, 0.6, 2.3, M.dark, 0, 0.5, 0), box(2.0, 2.0, 2.3, kind === 'plow' ? M.orange : M.white, 2.6, 1.0, 0), box(0.05, 0.8, 1.9, M.glass, 3.62, 2.0, 0));
  for (const x of [-2.5, -1.2, 2.6]) for (const z of [-1.05, 1.05]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12), M.dark);
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.5, z);
    g.add(w);
  }
  if (kind === 'dump') g.add(box(4.6, 1.6, 2.4, M.yellow, -1.0, 1.1, 0));
  if (kind === 'mixer') {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 4.2, 14), M.white);
    drum.rotation.z = Math.PI / 2 - 0.2;
    drum.position.set(-1.0, 2.3, 0);
    drum.castShadow = true;
    g.add(drum);
    g.userData.drum = drum;
  }
  if (kind === 'plow') {
    const blade = box(0.3, 1.2, 3.2, M.orange, 4.2, 0.2, 0);
    blade.rotation.y = 0.35;
    g.add(blade, box(3.6, 1.2, 2.3, M.gray, -1.2, 1.1, 0));
  }
  return g;
}

export function materialStack(kind: 'steel' | 'precast'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'steel') {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) g.add(box(12, 0.35, 0.35, M.steel, 0, 0.2 + i * 0.45, -1.2 + j * 0.5));
    g.add(box(1, 0.2, 3.4, M.dark, -5, 0, 0), box(1, 0.2, 3.4, M.dark, 5, 0, 0));
  } else {
    for (let i = 0; i < 5; i++) g.add(box(10, 0.4, 0.9, M.precast, 0, i * 0.5, 0), box(10, 0.4, 0.9, M.precast, 0, i * 0.5, 1.2));
  }
  return g;
}

export function stockpiles(): THREE.Group {
  const g = new THREE.Group();
  const pts: [number, number, number][] = [[-70, -74, 5], [-55, -76, 4], [20, -76, 6], [35, -74, 4]];
  for (const [x, z, h] of pts) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(h * 1.6, h, 10), M.dirt);
    c.position.set(x, h / 2, z);
    c.castShadow = true;
    g.add(c);
  }
  return g;
}

export function snowPiles(): THREE.Group {
  const g = new THREE.Group();
  const pts: [number, number, number][] = [[50, -66, 2.2], [86, -64, 1.8], [64, -40, 1.6], [64, 10, 1.4], [-82, -72, 2.0], [0, -72, 1.6]];
  for (const [x, z, h] of pts) {
    const geo = new THREE.SphereGeometry(h * 1.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    geo.scale(1.4, h / (h * 1.6), 1);
    const c = new THREE.Mesh(geo, M.snow);
    c.position.set(x, 0, z);
    g.add(c);
  }
  return g;
}

/** Insulated curing blankets over foundation lines (cold-weather concrete protection). */
export function blankets(): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const z = -26 + k * 10;
      const b = box(18, 0.12, 4.0, M.blanket, s * 50, 0.6, z);
      g.add(b);
    }
  }
  g.add(box(10, 0.12, 30, M.blanket, -66, 0.15, -12), box(18, 0.12, 22, M.blanket, -54, 0.15, -44));
  return g;
}

/** Temporary weather enclosures wrapped around buildings before dry-in. */
export function enclosures(): THREE.Group {
  const g = new THREE.Group();
  const wrap = (r: Rect, h: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(r[2] - r[0] + 1, h, r[3] - r[1] + 1), M.enclosure);
    m.position.set((r[0] + r[2]) / 2, h / 2, (r[1] + r[3]) / 2);
    m.renderOrder = 4;
    g.add(m);
  };
  wrap(WSB, 4.9);
  wrap(TW, 4.9);
  wrap(ESB, 4.9);
  const p = new THREE.Mesh(new THREE.BoxGeometry(PRESS[2] - PRESS[0] + 1, 4, PRESS[3] - PRESS[1] + 1), M.enclosure);
  p.position.set((PRESS[0] + PRESS[2]) / 2, 11.8, 0);
  g.add(p);
  return g;
}

export function workerFigure(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.9, 3, 8), M.hiviz);
  body.position.y = 0.75;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), M.hardhat);
  head.position.y = 1.5;
  g.add(body, head);
  return g;
}

export function disposeEquipmentMaterials() {
  Object.values(M).forEach((m) => m.dispose());
}
