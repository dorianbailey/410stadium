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
import { fadeVeil, livePose, useTour, useViewer } from '../../state/viewerState';
import { COMPLETE_GROUPS } from '../../state/useSimulation';
import type { SceneState, StadiumModel } from '../../scenes/StadiumModel';
import { tourBus } from './tourBus';
import { findPath } from '../../scenes/navGraph';
import { insideRect, rooms, type Level } from '../../scenes/layout';
import type { TourStop } from '../../scenes/tourStops';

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
  const pending = useRef<{ stopId: string; fly: boolean } | null>(null);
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

  // Once the walk controller is mounted after leaving the aerial view, descend to the pending stop.
  useEffect(() => {
    if (!eyeMode || !pending.current) return;
    const { stopId, fly } = pending.current;
    pending.current = null;
    const s = stopById(stopId);
    if (!s) return;
    const id = requestAnimationFrame(() => {
      const look = new THREE.Vector3(...s.lookAt);
      if (fly) walk.current?.flyIn(s.position[0], s.position[1], s.position[2], look, isIndoor(s), `Entering ${s.name}`);
      else walk.current?.setPose(s.position[0], s.position[1], s.position[2], look);
    });
    return () => cancelAnimationFrame(id);
  }, [eyeMode]);

  useEffect(() => {
    tourBus.goTo = async (id: string) => {
      const s = stopById(id);
      if (!s) return;
      const cur = useTour.getState();
      useTour.setState({ stopId: id, featureId: null, message: null, level: s.floor });
      const look = new THREE.Vector3(...s.lookAt);
      if (cur.mode === 'aerial') {
        // Hand the camera to the walk controller, which descends smoothly from the current view.
        pending.current = { stopId: id, fly: !reduced };
        useTour.setState({ mode: 'guided' });
        return;
      }
      const from = walk.current?.pose();
      if (!from) return;
      const p = findPath(from, { x: s.position[0], y: s.position[1], z: s.position[2] });
      if (!p || reduced) {
        if (!p) {
          useTour.setState({ transition: `Moving to ${s.name}` });
          await fadeVeil(1, 200);
        }
        walk.current?.setPose(s.position[0], s.position[1], s.position[2], look);
        if (!p) {
          await fadeVeil(0, 200);
          useTour.setState({ transition: null });
        }
        return;
      }
      await walk.current?.walkTo(s.position[0], s.position[1], s.position[2], look);
    };
    tourBus.skip = () => walk.current?.skip();
    tourBus.aerial = async () => {
      const pose = walk.current?.pose();
      const inside = pose ? isIndoorPoint(pose.x, pose.y, pose.z) : false;
      if (inside && !reduced) {
        useTour.setState({ transition: 'Returning to the aerial view' });
        await fadeVeil(1, 200);
      }
      const p = camera.position.clone();
      if (inside) p.y += 24;
      useTour.setState({ mode: 'aerial', featureId: null, traveling: false });
      requestAnimationFrame(async () => {
        const c = rig.current?.controls();
        if (!c) return;
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);
        await c.setLookAt(p.x, p.y, p.z, p.x + dir.x * 10, p.y + dir.y * 10 - (inside ? 6 : 0), p.z + dir.z * 10, false);
        if (inside) {
          useTour.setState({ transition: null });
          void fadeVeil(0, 230);
        }
        await rig.current?.preset('home');
      });
    };
    tourBus.resetStop = () => {
      const s = stopById(useTour.getState().stopId);
      if (s) walk.current?.setPose(s.position[0], s.position[1], s.position[2], new THREE.Vector3(...s.lookAt));
    };
    tourBus.lookAt = (pt) => walk.current?.lookAt(new THREE.Vector3(...pt));
    tourBus.enterWalk = () => {
      const cur = useTour.getState();
      if (cur.mode === 'aerial') {
        const s = stopById(cur.stopId) ?? tourStops[0];
        pending.current = { stopId: s.id, fly: !reduced };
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

/** True when a point is inside a roofed room (concourse, team wing, press level…). */
function isIndoorPoint(x: number, y: number, z: number): boolean {
  return rooms.some((r) => insideRect(r.rect, x, z) && Math.abs(r.floorY - y) < 0.6);
}

function isIndoor(s: TourStop): boolean {
  return s.floor === ('press' as Level) || isIndoorPoint(s.position[0], s.position[1], s.position[2]);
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
        <ContextLabels show={t.labels} expansion={layers.expansion} />
        {tourStops.map((s, i) => (
          <Anchor key={s.id} id={`stop:${s.id}`} position={[s.position[0], s.position[1] + (s.floor === 'press' ? 5 : 4), s.position[2]]} priority={t.stopId === s.id ? 3 : 2}>
            <button className="stop-hotspot" aria-current={t.stopId === s.id} onClick={() => tourBus.goTo(s.id)} aria-label={`Go to stop ${i + 1}: ${s.name}`} title={s.name}>
              {i + 1}
              {t.stopId === s.id ? ` · ${s.name}` : ''}
            </button>
          </Anchor>
        ))}
      </div>
    );
  if (!stop || t.transition || t.traveling) return null;
  return (
    <div className="anchor-layer">
      {stop.features.map((f, i) => (
        <Anchor key={stop.id + f.id} id={`feat:${stop.id}:${f.id}`} position={f.at} priority={2}>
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
