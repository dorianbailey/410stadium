import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import type { SceneState, StadiumModel } from './StadiumModel';

let singleton: StadiumModel | null = null;
let building: Promise<StadiumModel> | null = null;

/** Build the procedural model once per page session (shared by timeline and tour). */
export function getModel(): Promise<StadiumModel> {
  if (singleton) return Promise.resolve(singleton);
  if (!building) {
    building = import('./StadiumModel').then(({ StadiumModel }) => {
      const t0 = performance.now();
      singleton = new StadiumModel();
      (window as unknown as { __stadiumBuildMs: number }).__stadiumBuildMs = Math.round(performance.now() - t0);
      return singleton;
    });
  }
  return building;
}

export function peekModel(): StadiumModel | null {
  return singleton;
}

export function ModelPrimitive({ model, state, reducedMotion }: { model: StadiumModel; state: SceneState; reducedMotion: boolean }) {
  useEffect(() => {
    model.setState(state);
  }, [model, state]);
  useFrame((s, dt) => {
    model.tick(dt, s.camera, reducedMotion);
  });
  return <primitive object={model.root} dispose={null} />;
}
