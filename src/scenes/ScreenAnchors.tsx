// Lightweight 3D→screen anchors: ordinary DOM elements (in the viewer overlay, so they stay in
// the page's accessibility tree and React tree) positioned each frame from 3D points.

import { useEffect, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface AnchorRec {
  pos: THREE.Vector3;
  el: HTMLElement | null;
}

const anchors = new Map<string, AnchorRec>();

export function Anchor({ id, position, className, children }: { id: string; position: [number, number, number]; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [x, y, z] = position;
  useEffect(() => {
    const rec: AnchorRec = { pos: new THREE.Vector3(x, y, z), el: ref.current };
    anchors.set(id, rec);
    return () => {
      if (anchors.get(id) === rec) anchors.delete(id);
    };
  }, [id, x, y, z]);
  return (
    <div ref={ref} className={`anchor ${className ?? ''}`} style={{ visibility: 'hidden' }}>
      {children}
    </div>
  );
}

/** Place inside <Canvas>: projects every registered anchor once per frame. */
export function AnchorProjector() {
  const v = useRef(new THREE.Vector3());
  useFrame(({ camera, size }) => {
    for (const a of anchors.values()) {
      if (!a.el) continue;
      v.current.copy(a.pos).project(camera);
      const sx = (v.current.x * 0.5 + 0.5) * size.width;
      const sy = (-v.current.y * 0.5 + 0.5) * size.height;
      const off = v.current.z > 1 || v.current.z < -1 || sx < -80 || sx > size.width + 80 || sy < -40 || sy > size.height + 40;
      a.el.style.visibility = off ? 'hidden' : 'visible';
      if (!off) a.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
    }
  });
  return null;
}
