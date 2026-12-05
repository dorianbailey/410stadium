// Eye-level navigation: keyboard/touch walking, drag-to-look, optional pointer lock,
// click-to-move along validated A* paths, and guided path following between tour stops.

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { findPath, surfaceFrom, tryMove, type PathPoint } from './navGraph';
import { livePose, useTour, walkInput } from '../state/viewerState';
import type { Level } from './layout';

export interface WalkHandle {
  setPose: (x: number, y: number, z: number, lookAt: THREE.Vector3) => void;
  walkTo: (x: number, y: number, z: number, lookAt: THREE.Vector3 | null, speed?: number) => Promise<boolean>;
  pose: () => { x: number; y: number; z: number; yaw: number; pitch: number };
}

interface Props {
  active: boolean;
  eyeHeight: number;
  reducedMotion: boolean;
  container: React.RefObject<HTMLDivElement | null>;
  pickRoot: THREE.Object3D;
}

const WALK = 1.5; // m/s, normal walking speed
const RUN = 3.2;
const PITCH = THREE.MathUtils.degToRad(70);

function levelFor(y: number): Level {
  return y > 9 ? 'press' : y > 0.6 ? 'stands' : 'ground';
}

export const WalkController = forwardRef<WalkHandle, Props>(function WalkController({ active, eyeHeight, reducedMotion, container, pickRoot }, ref) {
  const { camera, gl } = useThree();
  const pose = useRef({ x: -50, y: 0, z: 54, yaw: 0, pitch: 0 });
  const keys = useRef(new Set<string>());
  const path = useRef<{ pts: PathPoint[]; i: number; speed: number; look: THREE.Vector3 | null; resolve: (ok: boolean) => void } | null>(null);
  const lookTarget = useRef<{ yaw: number; pitch: number } | null>(null);
  const eye = useRef(eyeHeight);
  const fade = useRef(0);
  const setTour = useTour((s) => s.set);

  useImperativeHandle(ref, () => ({
    setPose: (x, y, z, look) => {
      pose.current.x = x;
      pose.current.y = y;
      pose.current.z = z;
      const d = new THREE.Vector3(look.x - x, look.y - (y + eye.current), look.z - z);
      pose.current.yaw = Math.atan2(-d.x, -d.z);
      pose.current.pitch = Math.max(-PITCH, Math.min(PITCH, Math.atan2(d.y, Math.hypot(d.x, d.z))));
      path.current?.resolve(false);
      path.current = null;
    },
    walkTo: (x, y, z, look, speed = WALK) =>
      new Promise<boolean>((resolve) => {
        const p = findPath(pose.current, { x, y, z });
        path.current?.resolve(false);
        if (!p) {
          path.current = null;
          resolve(false);
          return;
        }
        if (reducedMotion) {
          const last = p[p.length - 1];
          pose.current.x = last.x;
          pose.current.y = last.y;
          pose.current.z = last.z;
          if (look) lookAtPoint(look, true);
          resolve(true);
          return;
        }
        path.current = { pts: p, i: 1, speed, look, resolve };
      }),
    pose: () => ({ ...pose.current }),
  }));

  function lookAtPoint(look: THREE.Vector3, instant: boolean) {
    const d = new THREE.Vector3(look.x - pose.current.x, look.y - (pose.current.y + eye.current), look.z - pose.current.z);
    const yaw = Math.atan2(-d.x, -d.z);
    const pitch = Math.max(-PITCH, Math.min(PITCH, Math.atan2(d.y, Math.hypot(d.x, d.z))));
    if (instant) {
      pose.current.yaw = yaw;
      pose.current.pitch = pitch;
      lookTarget.current = null;
    } else lookTarget.current = { yaw, pitch };
  }

  // Keyboard (only when the viewer has focus or pointer lock; never steals typing or Tab)
  useEffect(() => {
    if (!active) return;
    const pressed = keys.current;
    const inside = () => !!container.current && (container.current.contains(document.activeElement) || document.pointerLockElement === gl.domElement);
    const down = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (!inside()) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', 'q', 'e'].includes(k)) {
        keys.current.add(k);
        if (k.startsWith('arrow')) e.preventDefault();
        if (path.current) {
          path.current.resolve(false);
          path.current = null;
        }
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const blur = () => keys.current.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      pressed.clear();
    };
  }, [active, container, gl]);

  // Drag-to-look, pointer lock look and click-to-move
  useEffect(() => {
    if (!active) return;
    const el = gl.domElement;
    let dragging = false;
    let moved = 0;
    let lx = 0;
    let ly = 0;
    const raycaster = new THREE.Raycaster();
    const onDown = (e: PointerEvent) => {
      if (document.pointerLockElement === el) return;
      dragging = true;
      moved = 0;
      lx = e.clientX;
      ly = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (document.pointerLockElement === el) {
        pose.current.yaw -= e.movementX * 0.0025;
        pose.current.pitch = Math.max(-PITCH, Math.min(PITCH, pose.current.pitch - e.movementY * 0.0025));
        return;
      }
      if (!dragging) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      moved += Math.abs(dx) + Math.abs(dy);
      lx = e.clientX;
      ly = e.clientY;
      const s = e.pointerType === 'touch' ? 0.006 : 0.004;
      pose.current.yaw += dx * s;
      pose.current.pitch = Math.max(-PITCH, Math.min(PITCH, pose.current.pitch + dy * s));
      lookTarget.current = null;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (moved > 6) return;
      // Click-to-move: first visible surface under the pointer must be a walkable floor.
      const r = el.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      raycaster.far = 80;
      const hits = raycaster.intersectObject(pickRoot, true).filter((h) => (h.object as THREE.Mesh).visible && !(h.object.name || '').includes('#preview') && h.object.type !== 'Points' && h.object.type !== 'LineSegments');
      const hit = hits[0];
      if (!hit || !hit.face) {
        setTour({ message: 'No walkable surface there.' });
        return;
      }
      const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      const surf = n.y > 0.7 ? surfaceFrom(hit.point.x, hit.point.z, hit.point.y) : null;
      if (!surf || Math.abs(surf.y - hit.point.y) > 0.45) {
        setTour({ message: 'That spot is not a walkable floor — try the floor area nearer the destination.' });
        return;
      }
      const p = findPath(pose.current, { x: hit.point.x, y: surf.y, z: hit.point.z });
      if (!p) {
        setTour({ message: 'No connected route to that spot from here.' });
        return;
      }
      setTour({ message: null });
      path.current?.resolve(false);
      path.current = { pts: p, i: 1, speed: WALK * 1.6, look: null, resolve: () => undefined };
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    const plChange = () => setTour({ pointerLock: document.pointerLockElement === el });
    document.addEventListener('pointerlockchange', plChange);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerlockchange', plChange);
      if (document.pointerLockElement === el) document.exitPointerLock();
    };
  }, [active, gl, camera, pickRoot, setTour]);

  useFrame((_, dtRaw) => {
    if (!active) return;
    const dt = Math.min(0.1, dtRaw); // collision sub-steps at 0.15 m, so larger steps stay wall-safe
    eye.current += (eyeHeight - eye.current) * Math.min(1, dt * 6);
    const k = keys.current;
    const P = pose.current;
    // Turning (Q/E or on-screen buttons)
    const turn = (k.has('q') ? 1 : 0) - (k.has('e') ? 1 : 0) + walkInput.turn;
    P.yaw += turn * dt * 1.4;
    // Manual movement
    const fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0) + walkInput.forward;
    const str = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0) + walkInput.strafe;
    const arrowTurn = (k.has('arrowleft') ? 1 : 0) - (k.has('arrowright') ? 1 : 0);
    P.yaw += arrowTurn * dt * 1.6;
    if (fwd || str) {
      const sp = (k.has('shift') ? RUN : WALK) * dt;
      const sin = Math.sin(P.yaw);
      const cos = Math.cos(P.yaw);
      const dx = (-sin * fwd + cos * str) * sp;
      const dz = (-cos * fwd - sin * str) * sp;
      const r = tryMove(P, dx, dz);
      P.x = r.x;
      P.y = r.y;
      P.z = r.z;
      if (path.current) {
        path.current.resolve(false);
        path.current = null;
      }
    }
    // Path following
    const pf = path.current;
    if (pf) {
      const target = pf.pts[pf.i];
      if (target.link && fade.current === 0) {
        fade.current = 0.0001;
        setTour({ transition: target.link });
      }
      if (fade.current > 0) {
        fade.current += dt;
        if (fade.current > 0.9) {
          P.x = target.x;
          P.y = target.y;
          P.z = target.z;
          pf.i++;
          fade.current = 0;
          setTour({ transition: null });
        }
      } else {
        const dx = target.x - P.x;
        const dz = target.z - P.z;
        const dist = Math.hypot(dx, dz);
        const step = pf.speed * dt;
        if (dist <= step) {
          P.x = target.x;
          P.y = target.y;
          P.z = target.z;
          pf.i++;
        } else {
          P.x += (dx / dist) * step;
          P.z += (dz / dist) * step;
          const s = surfaceFrom(P.x, P.z, P.y);
          if (s) P.y = s.y;
          const wantYaw = Math.atan2(-dx, -dz);
          let dy = wantYaw - P.yaw;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          P.yaw += dy * Math.min(1, dt * 3);
          P.pitch += (-0.05 - P.pitch) * Math.min(1, dt * 2);
        }
      }
      if (pf.i >= pf.pts.length) {
        path.current = null;
        if (pf.look) lookAtPoint(pf.look, false);
        pf.resolve(true);
      }
    }
    if (lookTarget.current) {
      let dy = lookTarget.current.yaw - P.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      P.yaw += dy * Math.min(1, dt * 3);
      P.pitch += (lookTarget.current.pitch - P.pitch) * Math.min(1, dt * 3);
      if (Math.abs(dy) < 0.002) lookTarget.current = null;
    }
    camera.position.set(P.x, P.y + eye.current, P.z);
    camera.rotation.set(P.pitch, P.yaw, 0, 'YXZ');
    livePose.x = P.x;
    livePose.y = P.y;
    livePose.z = P.z;
    livePose.yaw = P.yaw;
    livePose.level = levelFor(P.y);
    livePose.eye = true;
  });

  return null;
});
