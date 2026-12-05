import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ModelPrimitive } from '../../scenes/ModelPrimitive';
import { SceneLighting } from '../../scenes/SceneLighting';
import { CameraRig, type CameraRigHandle } from '../../scenes/CameraRig';
import { WalkController, type WalkHandle } from '../../scenes/WalkController';
import { AnchorProjector } from '../../scenes/ScreenAnchors';
import { stopById, tourStops } from '../../scenes/tourStops';
import { Anchor } from '../../scenes/ScreenAnchors';
import { ContextLabels } from '../../scenes/ContextLabels';
import { livePose, useTour, useViewer } from '../../state/viewerState';
import { COMPLETE_GROUPS } from '../../state/useSimulation';
import type { SceneState, StadiumModel } from '../../scenes/StadiumModel';
import { tourBus } from './tourBus';
import { findPath, pathLength } from '../../scenes/navGraph';

interface Props {
  model: StadiumModel;
  reduced: boolean;
  lowPower: boolean;
  container: React.RefObject<HTMLDivElement | null>;
  north: React.RefObject<HTMLDivElement | null>;
}

export function TourScene({ model, reduced, lowPower, container, north }: Props) {
  const t = useTour();
  const highlight = useViewer((s) => s.highlightBudget);
  const layers = useViewer((s) => s.layers);
  const rig = useRef<CameraRigHandle>(null);
  const walk = useRef<WalkHandle>(null);
  const pending = useRef<{ stopId: string } | null>(null);
  const { camera } = useThree();
  const eyeMode = t.mode !== 'aerial';
  const winter = t.season === 'winter';

  const state: SceneState = useMemo(
    () => ({
      groups: COMPLETE_GROUPS,
      tasks: [],
      month: winter ? 1 : 9,
      snowDepthIn: winter ? 5 : 0,
      snowfallIn: winter ? 1.5 : 0,
      rainIn: 0,
      tMeanF: winter ? 25 : 62,
      showPrecip: winter,
      snowCover: winter,
      preview: false,
      coordination: layers.coordination,
      roofCutaway: !eyeMode && layers.roofCutaway,
      highlightBudget: highlight,
      expansion: layers.expansion,
      context: true,
      workLimits: false,
      equipment: false,
      instant: true,
    }),
    [winter, layers.coordination, layers.roofCutaway, layers.expansion, eyeMode, highlight],
  );

  const eyeHeight = (stopId: string | null) => {
    const s = stopById(stopId);
    if (t.eye === 'seated') return 1.2;
    return s?.eyeHeight ?? 1.65;
  };

  // Apply a pending stop once the walk controller is mounted.
  useEffect(() => {
    if (!eyeMode || !pending.current) return;
    const s = stopById(pending.current.stopId);
    pending.current = null;
    if (!s) return;
    const id = requestAnimationFrame(() => walk.current?.setPose(s.position[0], s.position[1], s.position[2], new THREE.Vector3(...s.lookAt)));
    return () => cancelAnimationFrame(id);
  }, [eyeMode]);

  useEffect(() => {
    tourBus.goTo = async (id: string) => {
      const s = stopById(id);
      if (!s) return;
      const cur = useTour.getState();
      useTour.setState({ stopId: id, featureId: null, message: null, level: s.floor });
      const look = new THREE.Vector3(...s.lookAt);
      const eye = s.eyeHeight;
      if (cur.mode === 'aerial') {
        // Fly down from the aerial view to just above the stop, then hand over to eye level.
        const dir = new THREE.Vector3(s.position[0] - s.lookAt[0], 0, s.position[2] - s.lookAt[2]).normalize();
        const above = new THREE.Vector3(s.position[0] + dir.x * 6, s.position[1] + eye + 10, s.position[2] + dir.z * 6);
        if (!reduced) {
          // Never hang if the tab is throttled (background tabs pause animation frames).
          const within = (p: Promise<void> | undefined, ms: number) => Promise.race([p ?? Promise.resolve(), new Promise<void>((r) => setTimeout(r, ms))]);
          await within(rig.current?.flyTo(above, look, true), 2200);
          await within(rig.current?.flyTo(new THREE.Vector3(s.position[0], s.position[1] + eye, s.position[2]), look, true), 1800);
        }
        pending.current = { stopId: id };
        useTour.setState({ mode: 'guided' });
        return;
      }
      const from = walk.current?.pose();
      if (!from) return;
      const p = findPath(from, { x: s.position[0], y: s.position[1], z: s.position[2] });
      const len = p ? pathLength(p) : Infinity;
      if (!p || reduced) {
        useTour.setState({ transition: p ? null : `Moving to ${s.name}` });
        await new Promise((r) => setTimeout(r, reduced ? 50 : 500));
        walk.current?.setPose(s.position[0], s.position[1], s.position[2], look);
        useTour.setState({ transition: null });
        return;
      }
      const speed = Math.max(3, Math.min(14, len / 7));
      const ok = await walk.current?.walkTo(s.position[0], s.position[1], s.position[2], look, speed);
      if (!ok && useTour.getState().stopId === id) {
        /* interrupted by the user — leave them where they are */
      }
    };
    tourBus.aerial = async () => {
      const p = camera.position.clone();
      useTour.setState({ mode: 'aerial', featureId: null });
      requestAnimationFrame(async () => {
        const c = rig.current?.controls();
        if (!c) return;
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);
        await c.setLookAt(p.x, p.y, p.z, p.x + dir.x * 10, p.y + dir.y * 10, p.z + dir.z * 10, false);
        await rig.current?.preset('home');
      });
    };
    tourBus.resetStop = () => {
      const s = stopById(useTour.getState().stopId);
      if (s) walk.current?.setPose(s.position[0], s.position[1], s.position[2], new THREE.Vector3(...s.lookAt));
    };
    tourBus.lookAt = (pt) => {
      const pose = walk.current?.pose();
      if (!pose) return;
      walk.current?.setPose(pose.x, pose.y, pose.z, new THREE.Vector3(...pt));
    };
    tourBus.enterWalk = () => {
      const cur = useTour.getState();
      if (cur.mode === 'aerial') {
        const s = stopById(cur.stopId) ?? tourStops[0];
        pending.current = { stopId: s.id };
        useTour.setState({ stopId: s.id, mode: 'walk' });
      } else useTour.setState({ mode: 'walk' });
    };
    tourBus.ready = true;
    return () => {
      tourBus.ready = false;
    };
  }, [camera, reduced]);

  useEffect(() => {
    if (!eyeMode) livePose.eye = false;
  }, [eyeMode]);

  return (
    <>
      <SceneLighting month={state.month} condition={winter ? 'snow' : 'clear'} shadows={!lowPower} />
      <ModelPrimitive model={model} state={state} reducedMotion={reduced} />
      <AnchorProjector />
      {!eyeMode && <CameraRig ref={rig} enabled reducedMotion={reduced} northArrow={north} />}
      {eyeMode && (
        <>
          <WalkController ref={walk} active eyeHeight={eyeHeight(t.stopId)} reducedMotion={reduced} container={container} pickRoot={model.root} />
          <NorthFromCamera north={north} />
        </>
      )}
    </>
  );
}

function NorthFromCamera({ north }: { north: React.RefObject<HTMLDivElement | null> }) {
  const { camera } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    let id = 0;
    const loop = () => {
      if (north.current) {
        camera.getWorldDirection(v);
        const yaw = Math.atan2(v.x, -v.z);
        north.current.style.transform = `rotate(${(-yaw * 180) / Math.PI}deg)`;
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [camera, north, v]);
  return null;
}

/** DOM hotspots for the tour overlay (aerial stop markers or eye-level feature markers). */
export function TourHotspots() {
  const t = useTour();
  const layers = useViewer((s) => s.layers);
  const stop = stopById(t.stopId);
  if (t.mode === 'aerial')
    return (
      <div className="anchor-layer">
        <ContextLabels show={layers.labels} expansion={layers.expansion} />
        {tourStops.map((s, i) => (
          <Anchor key={s.id} id={`stop:${s.id}`} position={[s.position[0], s.position[1] + (s.floor === 'press' ? 5 : 4), s.position[2]]}>
            <button className="stop-hotspot" aria-current={t.stopId === s.id} onClick={() => tourBus.goTo(s.id)} aria-label={`Go to stop ${i + 1}: ${s.name}`} title={s.name}>
              {i + 1}
              {t.stopId === s.id ? ` · ${s.name}` : ''}
            </button>
          </Anchor>
        ))}
      </div>
    );
  if (!stop || t.transition) return null;
  return (
    <div className="anchor-layer">
      {stop.features.map((f, i) => (
        <Anchor key={stop.id + f.id} id={`feat:${stop.id}:${f.id}`} position={f.at}>
          <button
            className="feature-hotspot"
            aria-label={`Feature ${i + 1}: ${f.label}`}
            title={f.label}
            onClick={() => {
              useTour.setState({ featureId: f.id });
              tourBus.lookAt(f.at);
            }}
          >
            {i + 1}
          </button>
        </Anchor>
      ))}
    </div>
  );
}
