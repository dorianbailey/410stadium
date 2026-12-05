import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { CameraControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import CameraControlsImpl from 'camera-controls';
import * as THREE from 'three';
import type { CameraPreset } from '../state/viewerState';

export const PRESETS: Record<Exclude<CameraPreset, 'focus'>, [number, number, number, number, number, number]> = {
  home: [118, 78, 128, -8, 2, -4],
  top: [0, 340, 0.5, 0, 0, 0],
  approach: [-36, 8, 96, -60, 4, 30],
  stand: [56, 15, 6, -40, 4, -2],
  press: [-40, 24, 70, -62, 10, 0],
  field: [10, 55, 150, 0, 0, 0],
};

export interface CameraRigHandle {
  preset: (p: CameraPreset, box?: THREE.Box3) => Promise<void>;
  flyTo: (pos: THREE.Vector3, look: THREE.Vector3, smooth?: boolean) => Promise<void>;
  controls: () => CameraControlsImpl | null;
  setEnabled: (v: boolean) => void;
}

interface Props {
  enabled: boolean;
  reducedMotion: boolean;
  initial?: CameraPreset;
  northArrow?: React.RefObject<HTMLDivElement | null>;
}

/** Aerial orbit / zoom / pan with smooth preset transitions (Google Earth-style interaction idea). */
export const CameraRig = forwardRef<CameraRigHandle, Props>(function CameraRig({ enabled, reducedMotion, initial = 'home', northArrow }, ref) {
  const cc = useRef<CameraControlsImpl>(null);
  const { camera } = useThree();

  useEffect(() => {
    const c = cc.current;
    if (!c) return;
    const p = PRESETS[initial === 'focus' ? 'home' : initial];
    c.setLookAt(p[0], p[1], p[2], p[3], p[4], p[5], false);
    c.minDistance = 4;
    c.maxDistance = 900;
    c.maxPolarAngle = THREE.MathUtils.degToRad(88);
    c.dollyToCursor = true;
    c.smoothTime = 0.35;
    c.draggingSmoothTime = 0.12;
    c.setBoundary(new THREE.Box3(new THREE.Vector3(-500, -1, -500), new THREE.Vector3(500, 400, 500)));
    c.boundaryEnclosesCamera = false;
    c.touches.one = CameraControlsImpl.ACTION.TOUCH_ROTATE;
    c.touches.two = CameraControlsImpl.ACTION.TOUCH_DOLLY_TRUCK;
    c.touches.three = CameraControlsImpl.ACTION.TOUCH_TRUCK;
    // QA hook: position the aerial camera from scripts (no effect on app state).
    (window as unknown as { __cam?: (...a: number[]) => void }).__cam = (x, y, z, tx, ty, tz) => c.setLookAt(x, y, z, tx, ty, tz, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (cc.current) cc.current.enabled = enabled;
  }, [enabled]);

  useImperativeHandle(ref, () => ({
    preset: async (p, box) => {
      const c = cc.current;
      if (!c) return;
      if (p === 'focus' && box && !box.isEmpty()) {
        await c.fitToBox(box, !reducedMotion, { paddingTop: 8, paddingBottom: 8, paddingLeft: 8, paddingRight: 8 });
        await c.rotatePolarTo(THREE.MathUtils.degToRad(55), !reducedMotion);
        return;
      }
      const v = PRESETS[p === 'focus' ? 'home' : p];
      await c.setLookAt(v[0], v[1], v[2], v[3], v[4], v[5], !reducedMotion);
    },
    flyTo: async (pos, look, smooth = true) => {
      const c = cc.current;
      if (!c) return;
      await c.setLookAt(pos.x, pos.y, pos.z, look.x, look.y, look.z, smooth && !reducedMotion);
    },
    controls: () => cc.current,
    setEnabled: (v) => {
      if (cc.current) cc.current.enabled = v;
    },
  }));

  const tmp = new THREE.Vector3();
  useFrame(() => {
    if (northArrow?.current) {
      camera.getWorldDirection(tmp);
      const yaw = Math.atan2(tmp.x, -tmp.z); // 0 when looking north (-Z)
      northArrow.current.style.transform = `rotate(${(-yaw * 180) / Math.PI}deg)`;
    }
  });

  return <CameraControls ref={cc} makeDefault />;
});
