// Lightweight 3D→screen anchors: ordinary DOM elements (in the viewer overlay, so they stay in
// the page's accessibility tree and React tree) positioned each frame from 3D points.
// Anchors given a priority are decluttered: where two would overlap on screen, the higher
// priority (then the nearer) one stays and shows a "+N" count; the others are hidden.
// Prioritized anchors that would be clipped by the viewer's edge are hidden too.

import { useEffect, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface AnchorRec {
  pos: THREE.Vector3;
  el: HTMLElement | null;
  priority: number | null;
  w: number;
  h: number;
  measuredAt: number;
}

const anchors = new Map<string, AnchorRec>();

export function Anchor({ id, position, className, children, priority }: { id: string; position: [number, number, number]; className?: string; children: ReactNode; priority?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [x, y, z] = position;
  useEffect(() => {
    const rec: AnchorRec = { pos: new THREE.Vector3(x, y, z), el: ref.current, priority: priority ?? null, w: 0, h: 0, measuredAt: -1 };
    anchors.set(id, rec);
    return () => {
      if (anchors.get(id) === rec) anchors.delete(id);
    };
  }, [id, x, y, z, priority]);
  return (
    <div ref={ref} className={`anchor ${className ?? ''}`} style={{ visibility: 'hidden' }}>
      {children}
    </div>
  );
}

const PAD = 4;

/** Place inside <Canvas>: projects every registered anchor once per frame and declutters prioritized ones. */
export function AnchorProjector() {
  const v = useRef(new THREE.Vector3());
  const frame = useRef(0);
  useFrame(({ camera, size }) => {
    const f = ++frame.current;
    const items: { a: AnchorRec; sx: number; sy: number; z: number }[] = [];
    for (const a of anchors.values()) {
      if (!a.el) continue;
      v.current.copy(a.pos).project(camera);
      const sx = (v.current.x * 0.5 + 0.5) * size.width;
      const sy = (-v.current.y * 0.5 + 0.5) * size.height;
      const off = v.current.z > 1 || v.current.z < -1 || sx < -80 || sx > size.width + 80 || sy < -40 || sy > size.height + 40;
      if (off) {
        a.el.style.visibility = 'hidden';
        continue;
      }
      if (a.priority === null) {
        a.el.style.visibility = 'visible';
        a.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
        continue;
      }
      // Measure occasionally (sizes rarely change), not every frame.
      if (a.measuredAt < 0 || f - a.measuredAt > 120) {
        a.w = a.el.offsetWidth;
        a.h = a.el.offsetHeight;
        a.measuredAt = f;
      }
      items.push({ a, sx, sy, z: v.current.z });
    }
    items.sort((p, q) => q.a.priority! - p.a.priority! || p.z - q.z);
    const placed: { r: [number, number, number, number]; a: AnchorRec; more: number }[] = [];
    for (const it of items) {
      const r: [number, number, number, number] = [it.sx - it.a.w / 2 - PAD, it.sy - it.a.h / 2 - PAD, it.sx + it.a.w / 2 + PAD, it.sy + it.a.h / 2 + PAD];
      // A label that would be cut off by the viewer's edge is hidden rather than shown half-visible.
      if (r[0] + PAD < 0 || r[2] - PAD > size.width || r[1] + PAD < 0 || r[3] - PAD > size.height) {
        it.a.el!.style.visibility = 'hidden';
        continue;
      }
      const hit = placed.find((p) => r[0] < p.r[2] && r[2] > p.r[0] && r[1] < p.r[3] && r[3] > p.r[1]);
      if (hit) {
        it.a.el!.style.visibility = 'hidden';
        hit.more++;
        continue;
      }
      it.a.el!.style.visibility = 'visible';
      it.a.el!.style.transform = `translate(${it.sx.toFixed(1)}px, ${it.sy.toFixed(1)}px) translate(-50%, -50%)`;
      placed.push({ r, a: it.a, more: 0 });
    }
    for (const p of placed) {
      const m = p.more ? `+${p.more}` : '';
      if ((p.a.el!.dataset.more ?? '') !== m) p.a.el!.dataset.more = m;
    }
  });
  return null;
}
