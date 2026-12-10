// Eye-level navigation: keyboard/touch walking, drag-to-look, optional pointer lock,
// click-to-move along validated A* paths, guided transfers between tour stops (routeFollower.ts),
// and the smooth descent from the aerial view to eye level.

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { findPath, surfaceFrom, tryMove } from './navGraph';
import { livePose, setVeil, useTour, walkInput } from '../state/viewerState';
import type { Level } from './layout';
import { GUIDE, guidedCruise, planRoute, skipRoute, stepRoute, walkedLength, type Route } from './routeFollower';

export interface WalkHandle {
  setPose: (x: number, y: number, z: number, lookAt: THREE.Vector3) => void;
  /** Guided transfer along a validated route; resolves true on arrival, false if interrupted. */
  walkTo: (x: number, y: number, z: number, lookAt: THREE.Vector3 | null) => Promise<boolean>;
  /** Smooth descent from wherever the camera is (aerial) to an eye-level pose; indoor stops end with a fade. */
  flyIn: (x: number, y: number, z: number, lookAt: THREE.Vector3, indoor: boolean, label: string) => Promise<void>;
  /** Turn smoothly to face a point. */
  lookAt: (p: THREE.Vector3) => void;
  /** Finish the current transfer behind a short fade. */
  skip: () => void;
  pose: () => { x: number; y: number; z: number; yaw: number; pitch: number };
}

interface Flight {
  t: number;
  dur: number;
  p0: THREE.Vector3;
  c1: THREE.Vector3;
  c2: THREE.Vector3;
  p1: THREE.Vector3;
  q0: THREE.Quaternion;
  q1: THREE.Quaternion;
  end: { x: number; y: number; z: number; yaw: number; pitch: number };
  indoor: boolean;
  label: string;
  fadeT: number;
  resolve: () => void;
}

const EYE_NEAR = 0.15; // the body keeps ≥0.3 m from walls, so a short near plane never clips them
const EYE_FAR = 3000; // beyond the sky dome
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface Props {
  active: boolean;
  eyeHeight: number;
  reducedMotion: boolean;
  container: React.RefObject<HTMLDivElement | null>;
  pickRoot: THREE.Object3D;
}

const WALK = 3.6; // m/s, normal walking speed (quick; the stadium is large)
const RUN = 7.2; // m/s with Shift
const PITCH = THREE.MathUtils.degToRad(70);

function levelFor(y: number): Level {
  return y > 9 ? 'press' : y > 0.6 ? 'stands' : 'ground';
}

export const WalkController = forwardRef<WalkHandle, Props>(function WalkController({ active, eyeHeight, reducedMotion, container, pickRoot }, ref) {
  const { camera, gl } = useThree();
  const pose = useRef({ x: -50, y: 0, z: 54, yaw: 0, pitch: 0 });
  const keys = useRef(new Set<string>());
  const path = useRef<{ route: Route; look: THREE.Vector3 | null; guided: boolean; resolve: (ok: boolean) => void; label: string | null } | null>(null);
  const flight = useRef<Flight | null>(null);
  const lookTarget = useRef<{ yaw: number; pitch: number } | null>(null);
  const eye = useRef(eyeHeight);
  const camY = useRef<number | null>(null);
  const setTour = useTour((s) => s.set);

  // Eye level needs a short near plane; restore the aerial settings when walk mode ends.
  useEffect(() => {
    if (!active) return;
    const cam = camera as THREE.PerspectiveCamera;
    const prev = { near: cam.near, far: cam.far };
    cam.near = EYE_NEAR;
    cam.far = EYE_FAR;
    cam.updateProjectionMatrix();
    return () => {
      cam.near = prev.near;
      cam.far = prev.far;
      cam.updateProjectionMatrix();
      setVeil(0);
    };
  }, [active, camera]);

  function endRoute(ok: boolean) {
    const pf = path.current;
    if (!pf) return;
    path.current = null;
    setVeil(0);
    useTour.setState({ traveling: false, transition: null });
    pf.resolve(ok);
  }

  useImperativeHandle(ref, () => ({
    setPose: (x, y, z, look) => {
      endRoute(false);
      flight.current = null;
      pose.current.x = x;
      pose.current.y = y;
      pose.current.z = z;
      camY.current = null;
      const d = new THREE.Vector3(look.x - x, look.y - (y + eye.current), look.z - z);
      pose.current.yaw = Math.atan2(-d.x, -d.z);
      pose.current.pitch = Math.max(-PITCH, Math.min(PITCH, Math.atan2(d.y, Math.hypot(d.x, d.z))));
      lookTarget.current = null;
    },
    walkTo: (x, y, z, look) =>
      new Promise<boolean>((resolve) => {
        endRoute(false);
        flight.current = null;
        const p = findPath(pose.current, { x, y, z });
        if (!p) {
          resolve(false);
          return;
        }
        if (reducedMotion) {
          const last = p[p.length - 1];
          pose.current.x = last.x;
          pose.current.y = last.y;
          pose.current.z = last.z;
          camY.current = null;
          if (look) lookAtPoint(look, true);
          resolve(true);
          return;
        }
        lookTarget.current = null;
        path.current = { route: planRoute(p, guidedCruise(walkedLength(p)), { compress: true }), look, guided: true, resolve, label: null };
        useTour.setState({ traveling: true });
      }),
    flyIn: (x, y, z, look, indoor, label) =>
      new Promise<void>((resolve) => {
        endRoute(false);
        const eyeY = y + eye.current;
        const d = new THREE.Vector3(look.x - x, look.y - eyeY, look.z - z);
        const end = { x, y, z, yaw: Math.atan2(-d.x, -d.z), pitch: Math.max(-PITCH, Math.min(PITCH, Math.atan2(d.y, Math.hypot(d.x, d.z)))) };
        if (reducedMotion) {
          Object.assign(pose.current, end);
          camY.current = null;
          resolve();
          return;
        }
        // Outdoor stops: descend all the way to eye level. Indoor stops: stop above the roof line,
        // then fade inside, so the camera never flies through a roof or wall.
        const back = new THREE.Vector3(-d.x, 0, -d.z).normalize();
        const p1 = indoor ? new THREE.Vector3(x + back.x * 14, eyeY + 16, z + back.z * 14) : new THREE.Vector3(x, eyeY, z);
        const p0 = camera.position.clone();
        const lookPt = indoor ? new THREE.Vector3(x, y + 2, z) : look.clone();
        const m = new THREE.Matrix4().lookAt(p1, lookPt, new THREE.Vector3(0, 1, 0));
        const q1 = new THREE.Quaternion().setFromRotationMatrix(m);
        const c1 = p0.clone().lerp(p1, 0.35);
        c1.y = Math.max(p0.y, p1.y + 18);
        const c2 = p1.clone().addScaledVector(back, indoor ? 6 : 10);
        c2.y = p1.y + (indoor ? 6 : 9);
        const dur = THREE.MathUtils.clamp(p0.distanceTo(p1) / 67.5, 1.2, 2.3);
        flight.current = { t: 0, dur, p0, c1, c2, p1, q0: camera.quaternion.clone(), q1, end, indoor, label, fadeT: 0, resolve };
        useTour.setState({ traveling: true });
      }),
    lookAt: (p) => lookAtPoint(p, !!reducedMotion),
    skip: () => {
      if (path.current) skipRoute(path.current.route);
    },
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
        if (path.current && !path.current.guided) endRoute(false);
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
      endRoute(false);
      path.current = { route: planRoute(p, 1.6), look: null, guided: false, resolve: () => undefined, label: null };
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
    const P = pose.current;

    // Descent from the aerial view (camera driven directly; the pose is applied on landing).
    const f = flight.current;
    if (f) {
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / f.dur);
        const e = ease(f.t);
        const u = 1 - e;
        camera.position.set(0, 0, 0)
          .addScaledVector(f.p0, u * u * u)
          .addScaledVector(f.c1, 3 * u * u * e)
          .addScaledVector(f.c2, 3 * u * e * e)
          .addScaledVector(f.p1, e * e * e);
        camera.quaternion.slerpQuaternions(f.q0, f.q1, ease(Math.min(1, f.t * 1.15)));
        if (f.t >= 1 && !f.indoor) {
          Object.assign(P, f.end);
          camY.current = null;
        }
      }
      if (f.t >= 1) {
        if (f.indoor) {
          // Fade in, move inside, fade out.
          f.fadeT += dt;
          const F = 0.25;
          if (f.fadeT < F) setVeil(f.fadeT / F);
          else {
            if (P.x !== f.end.x || P.z !== f.end.z || P.y !== f.end.y) {
              Object.assign(P, f.end);
              camY.current = null;
              useTour.setState({ transition: f.label });
            }
            setVeil(Math.max(0, 1 - (f.fadeT - F - 0.17) / F));
          }
          if (f.fadeT < 2 * F + 0.17) return;
        }
        flight.current = null;
        setVeil(0);
        useTour.setState({ traveling: false, transition: null });
        f.resolve();
      } else {
        livePose.eye = false;
        return;
      }
    }

    const k = keys.current;
    // Turning (Q/E or on-screen buttons)
    const turn = (k.has('q') ? 1 : 0) - (k.has('e') ? 1 : 0) + walkInput.turn;
    P.yaw += turn * dt * 1.4;
    // Manual movement (slower on stairs and ramps)
    const fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0) + walkInput.forward;
    const str = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0) + walkInput.strafe;
    const arrowTurn = (k.has('arrowleft') ? 1 : 0) - (k.has('arrowright') ? 1 : 0);
    P.yaw += arrowTurn * dt * 1.6;
    if (fwd || str) {
      if (path.current) endRoute(false);
      const sp = (k.has('shift') ? RUN : WALK) * dt;
      const sin = Math.sin(P.yaw);
      const cos = Math.cos(P.yaw);
      const dx = (-sin * fwd + cos * str) * sp;
      const dz = (-cos * fwd - sin * str) * sp;
      let r = tryMove(P, dx, dz);
      const run = Math.hypot(r.x - P.x, r.z - P.z);
      if (run > 1e-4 && Math.abs(r.y - P.y) / run > 0.05) r = tryMove(P, dx * 0.55, dz * 0.55); // stairs and ramps
      P.x = r.x;
      P.y = r.y;
      P.z = r.z;
    }

    // Route following (guided transfers and click-to-move)
    const pf = path.current;
    if (pf) {
      const res = stepRoute(pf.route, P, dt);
      if (res.veil !== null) setVeil(res.veil);
      if (res.label !== pf.label) {
        pf.label = res.label;
        useTour.setState({ transition: res.label });
      }
      if (pf.route.phase === 'ride' || pf.route.phase === 'jump') camY.current = null;
      if (res.done) {
        if (pf.look) lookAtPoint(pf.look, false);
        endRoute(true);
      }
    }

    if (lookTarget.current) {
      const dy = Math.atan2(Math.sin(lookTarget.current.yaw - P.yaw), Math.cos(lookTarget.current.yaw - P.yaw));
      const lim = GUIDE.maxTurn * dt;
      P.yaw += Math.max(-lim, Math.min(lim, dy * Math.min(1, dt * 4)));
      P.pitch += (lookTarget.current.pitch - P.pitch) * Math.min(1, dt * 3);
      if (Math.abs(dy) < 0.004 && Math.abs(lookTarget.current.pitch - P.pitch) < 0.004) lookTarget.current = null;
    }
    // Height follows the floor with light smoothing (stairs, ramps, small level changes).
    const targetY = P.y + eye.current;
    camY.current = camY.current === null ? targetY : camY.current + (targetY - camY.current) * Math.min(1, dt * 9);
    camera.position.set(P.x, camY.current, P.z);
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
