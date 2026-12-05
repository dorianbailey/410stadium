import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useViewer } from '../../state/viewerState';
import { sceneStateFrom, useSimulation } from '../../state/useSimulation';
import { ViewerShell, usePrefersReducedMotion, isLowPower } from '../../scenes/ViewerShell';
import { ModelPrimitive } from '../../scenes/ModelPrimitive';
import { SceneLighting } from '../../scenes/SceneLighting';
import { CameraRig, type CameraRigHandle } from '../../scenes/CameraRig';
import { ContextLabels } from '../../scenes/ContextLabels';
import { AnchorProjector } from '../../scenes/ScreenAnchors';
import { TimelineControls } from './TimelineControls';
import { PhasePanel } from './PhasePanel';
import { WeatherPanel } from './WeatherPanel';
import { formatISO, formatMonthIndex } from '../../domain/calendar';
import { dayCondition } from '../../domain/weather';
import { dominantGroup, phaseFor } from './phase';
import { ViewerHUD } from '../../scenes/ViewerHUD';
import type { ScenarioId, WeatherMode } from '../../domain/types';
import type { StadiumModel } from '../../scenes/StadiumModel';
import { ALL_GROUPS } from '../../domain/schedule';
import type { GroupId } from '../../domain/types';

const SCEN: Record<string, ScenarioId> = { concept: 'concept-four-year', baseline: 'proposal-baseline' };
const SCEN_R: Record<ScenarioId, string> = { 'concept-four-year': 'concept', 'proposal-baseline': 'baseline' };

/** Read & write ?scenario=&m=&weather=&coord=&focus= so states are deep-linkable. Invalid values fall back. */
function useUrlState() {
  const [params, setParams] = useSearchParams();
  const st = useViewer();
  const key = params.toString();
  // Apply URL → state whenever the query changes (also for same-route navigation).
  useEffect(() => {
    const s = useViewer.getState();
    const sc = SCEN[params.get('scenario') ?? ''];
    const m = Number(params.get('m'));
    const w = params.get('weather') as WeatherMode | null;
    const patch: Partial<typeof s> = {};
    if (sc && sc !== s.scenario) patch.scenario = sc;
    if (params.has('m') && Number.isInteger(m) && m >= 0 && m <= 47 && m !== s.month) patch.month = m;
    if (w && ['normal', 'heavy', 'mild'].includes(w) && w !== s.weather) patch.weather = w;
    if (params.get('coord') === '1' && !s.layers.coordination) patch.layers = { ...s.layers, coordination: true, roofCutaway: true };
    const focus = params.get('focus');
    if (focus && (ALL_GROUPS as string[]).includes(focus) && focus !== s.focusGroup) {
      patch.focusGroup = focus;
      patch.compare = 'none';
    }
    if (Object.keys(patch).length) s.set({ ...patch, playing: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  // State → URL (replace, never during playback).
  useEffect(() => {
    const cur = useViewer.getState(); // live state: the URL→state effect may have just updated it
    if (cur.playing) return;
    const live = new URLSearchParams(window.location.hash.split('?')[1] ?? '');
    const next = new URLSearchParams(live);
    next.set('scenario', SCEN_R[cur.scenario]);
    next.set('m', String(cur.month));
    next.set('weather', cur.weather);
    if (cur.layers.coordination) next.set('coord', '1');
    else next.delete('coord');
    if (next.toString() !== live.toString()) setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [st.scenario, st.month, st.weather, st.layers.coordination, st.playing]);
}

export function TimeMachine({ variant }: { variant: 'hero' | 'full' }) {
  const initialHash = useRef(window.location.hash);
  useUrlState();
  const v = useViewer();
  const { result, snapshot } = useSimulation();
  const reduced = usePrefersReducedMotion();
  const rig = useRef<CameraRigHandle>(null);
  const north = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const engaged = variant === 'full' || v.engaged;
  const lowPower = isLowPower();

  const state = useMemo(
    () => sceneStateFrom(snapshot, { compare: v.compare, showPrecip: v.showPrecip, layers: v.layers, highlightBudget: v.highlightBudget }),
    [snapshot, v.compare, v.showPrecip, v.layers, v.highlightBudget],
  );
  const cond = dayCondition(snapshot.weather);
  const lightingCond = !v.showPrecip ? (cond === 'rain' ? 'overcast' : 'clear') : cond === 'heavy-snow' ? 'storm' : cond === 'snow' ? 'snow' : cond === 'rain' ? 'rain' : snapshot.weather.snowDepthIn > 1 || snapshot.weather.groundWet ? 'overcast' : 'clear';
  const phase = phaseFor(v.scenario, v.month);
  const dom = dominantGroup(v.scenario, snapshot);

  // Camera requests from the store (presets / construction focus)
  const modelRef = useRef<StadiumModel | null>(null);
  useEffect(() => {
    if (!v.camera.nonce) return;
    const m = modelRef.current;
    const box = v.camera.preset === 'focus' && m ? m.bounds(((v.focusGroup as GroupId | null) ?? dom) ?? 'structure.steel') : undefined;
    rig.current?.preset(v.camera.preset, box);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.camera.nonce]);

  // Fullscreen
  const toggleFullscreen = useCallback(() => {
    const el = container.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.().catch(() => undefined);
  }, []);
  useEffect(() => {
    const on = () => setFullscreen(document.fullscreenElement === container.current);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  // Hero: start on the completed design (fall 2030) unless a deep link chose a month.
  useEffect(() => {
    if (variant === 'hero' && !/[?&]m=/.test(initialHash.current) && useViewer.getState().month === 0) useViewer.getState().set({ month: 45 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Disengage hero on Escape
  useEffect(() => {
    if (variant !== 'hero' || !v.engaged) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') v.set({ engaged: false });
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [variant, v]);

  const dateLabel = `${formatMonthIndex(v.month)} · ${phase.label}`;

  return (
    <section className={`time-machine time-machine--${variant}`} aria-label="Construction time machine">
      <div className="tm-stage">
        <ViewerShell
          label={`3D construction view, ${dateLabel}`}
          mode="timeline"
          containerRef={container}
          onReady={() => {
            if (useViewer.getState().focusGroup) setTimeout(() => useViewer.getState().requestCamera('focus'), 150);
          }}
          className={`${engaged ? 'is-engaged' : 'is-idle'} ${fullscreen ? 'is-fullscreen' : ''}`}
          overlay={
            <ViewerHUD
              northRef={north}
              before={<ContextLabels show={v.layers.labels} expansion={v.layers.expansion} />}
              chip={
                <>
                  <strong>{v.compare === 'completed' ? 'Completed design' : v.compare === 'existing' ? 'Existing site (before)' : formatMonthIndex(v.month)}</strong>
                  <span>{v.compare === 'none' ? phase.label : 'Same camera, comparison state'}</span>
                  {v.compare === 'none' && <span className="chip-sub">Snapshot: {formatISO(snapshot.date, true)} (simulated)</span>}
                </>
              }
              onFullscreen={toggleFullscreen}
              fullscreen={fullscreen}
              engageOverlay={
                !engaged ? (
                  <button className="engage-btn" onClick={() => v.set({ engaged: true })}>
                    <span>Click to explore in 3D</span>
                    <small>Drag to orbit · scroll or pinch to zoom · Esc to release</small>
                  </button>
                ) : null
              }
            />
          }
        >
          {(model) => {
            modelRef.current = model;
            return (
              <>
                <SceneLighting month={state.month} condition={lightingCond} shadows={!lowPower} />
                <ModelPrimitive model={model} state={state} reducedMotion={reduced} />
                <CameraRig ref={rig} enabled={engaged} reducedMotion={reduced} northArrow={north} />
                <AnchorProjector />
              </>
            );
          }}
        </ViewerShell>
      </div>
      <p className="tm-caption">
        Illustrative four-year physical construction scenario, 2027–2030. Written proposal baseline: Fall 2029–Fall 2030. Switch scenarios to compare. Dates, weather and costs are conceptual.
      </p>
      <TimelineControls result={result} snapshot={snapshot} variant={variant} />
      <div className="tm-panels">
        <PhasePanel snapshot={snapshot} result={result} />
        <WeatherPanel snapshot={snapshot} result={result} compact={variant === 'hero'} />
      </div>
      {variant === 'hero' && (
        <p className="tm-more">
          <Link className="btn btn--ghost" to={`/construction?scenario=${SCEN_R[v.scenario]}&m=${v.month}&weather=${v.weather}`}>
            Open the full construction view: weather methodology, schedule comparison and risk register →
          </Link>
        </p>
      )}
    </section>
  );
}
