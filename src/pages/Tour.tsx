import { useEffect, useRef, useState } from 'react';
import { Link, useNavigation, useSearchParams } from 'react-router-dom';
import { ViewerShell, usePrefersReducedMotion, isLowPower } from '../scenes/ViewerShell';
import { ViewerHUD } from '../scenes/ViewerHUD';
import { TourHotspots, TourScene } from '../features/tour/TourScene';
import { MiniMap } from '../features/tour/MiniMap';
import { tourBus } from '../features/tour/tourBus';
import { stopById, tourStops } from '../scenes/tourStops';
import { tourVeil, useTour, useViewer, walkInput } from '../state/viewerState';
import { budgetLines, formatMillions } from '../domain/budget';
import { SourceLink } from '../components/SourceLink';
import { runSchedule } from '../domain/schedule';
import { verticalLinks } from '../scenes/layout';
import type { BudgetId, GroupId } from '../domain/types';

/** First month (proposed schedule, normal weather) when a group passes 60 % — for "See how this was built". */
function buildMonth(group: GroupId): number {
  const r = runSchedule('normal');
  for (let m = 0; m < 48; m++) {
    const d = r.months[m].featuredDate;
    const idx = r.weather.findIndex((w) => w.date === d);
    const prog = r.tasks.reduce((acc, t, i) => (t.groupIds.includes(group) ? Math.max(acc, r.simulated[i][idx]) : acc), 0);
    if (prog >= 0.6) return m;
  }
  return 46;
}

function hold(dir: Partial<typeof walkInput>) {
  return {
    onPointerDown: (e: React.PointerEvent) => {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      Object.assign(walkInput, dir);
    },
    onPointerUp: () => Object.assign(walkInput, { forward: 0, strafe: 0, turn: 0 }),
    onPointerCancel: () => Object.assign(walkInput, { forward: 0, strafe: 0, turn: 0 }),
    onPointerLeave: () => Object.assign(walkInput, { forward: 0, strafe: 0, turn: 0 }),
  };
}

function useNarrow(q = '(max-width: 860px)') {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}

export default function Tour() {
  const narrow = useNarrow();
  const t = useTour();
  const v = useViewer();
  const [params, setParams] = useSearchParams();
  // Don't write ?stop= while the router is switching pages (it would cancel that navigation).
  const navigating = useNavigation().state !== 'idle';
  const reduced = usePrefersReducedMotion();
  const lowPower = isLowPower();
  const container = useRef<HTMLDivElement>(null);
  const north = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [cardOpen, setCardOpen] = useState(true);
  const stop = stopById(t.stopId);
  const stopIndex = tourStops.findIndex((s) => s.id === t.stopId);

  // Deep link: ?stop=…&mode=walk&budget=…
  useEffect(() => {
    const b = params.get('budget') as BudgetId | null;
    v.set({ highlightBudget: b && budgetLines.some((l) => l.id === b) ? b : null });
    useTour.setState({ mode: 'aerial', stopId: null, transition: null, message: null });
    return () => {
      v.set({ highlightBudget: null });
      if (document.pointerLockElement) document.exitPointerLock();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const linkApplied = useRef(false);
  useEffect(() => {
    if (!ready) return;
    const id = params.get('stop');
    const s = stopById(id);
    linkApplied.current = true;
    if (s) {
      useTour.setState({ stopId: s.id });
      const wantWalk = params.get('mode') === 'walk';
      const go = (): unknown =>
        tourBus.ready
          ? Promise.resolve(tourBus.goTo(s.id)).then(() => {
              if (wantWalk) useTour.setState({ mode: 'walk' });
            })
          : setTimeout(go, 100);
      go();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  // Same-page navigation to a different ?stop= (e.g. typed or linked while on the tour).
  const stopParam = params.get('stop');
  useEffect(() => {
    if (!ready || !linkApplied.current || !stopParam) return;
    if (stopParam !== useTour.getState().stopId && stopById(stopParam) && tourBus.ready) tourBus.goTo(stopParam);
  }, [stopParam, ready]);
  // Reflect the selected stop in the URL.
  useEffect(() => {
    if (!ready || !linkApplied.current || navigating) return;
    // Build from the live URL (router state can lag a store update within the same commit).
    const live = new URLSearchParams(window.location.search);
    const next = new URLSearchParams(live);
    if (t.stopId) next.set('stop', t.stopId);
    if (t.mode !== 'aerial') next.set('mode', t.mode);
    else next.delete('mode');
    if (next.toString() !== live.toString()) setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.stopId, t.mode, ready, navigating]);
  // Escape: close help, else leave eye level (pointer lock is released by the browser first).
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (useTour.getState().help) useTour.setState({ help: false });
      else if (!document.pointerLockElement && useTour.getState().mode !== 'aerial' && container.current?.contains(document.activeElement)) tourBus.aerial();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => {
    if (!t.message) return;
    const id = setTimeout(() => useTour.setState({ message: null }), 3500);
    return () => clearTimeout(id);
  }, [t.message]);

  const go = (id: string) => {
    setCardOpen(true);
    tourBus.goTo(id);
  };
  const next = () => go(tourStops[(stopIndex + 1 + tourStops.length) % tourStops.length].id);
  const prev = () => go(tourStops[(stopIndex - 1 + tourStops.length) % tourStops.length].id);
  const eyeMode = t.mode !== 'aerial';
  const feature = stop?.features.find((f) => f.id === t.featureId);
  const budget = (id: BudgetId) => budgetLines.find((l) => l.id === id)!;
  const stopCard = stop && (cardOpen || narrow) ? (
    <section className="stop-card" aria-labelledby="stop-h">
                  <button className="hud-btn stop-card-collapse" onClick={() => setCardOpen(false)} aria-label="Hide stop details">✕</button>
                  <p className="eyebrow">Stop {stopIndex + 1} of 15 · {stop.zone}</p>
                  <h2 id="stop-h">{stop.name}</h2>
                  <p>{stop.benefit}</p>
                  <div className="features" role="group" aria-label="Features to look at">
                    {stop.features.map((f, i) => (
                      <button key={f.id} aria-pressed={t.featureId === f.id} onClick={() => {
                        useTour.setState({ featureId: f.id });
                        if (eyeMode) tourBus.lookAt(f.at);
                      }}>
                        {i + 1}. {f.label}
                      </button>
                    ))}
                  </div>
                  {feature && <p className="feature-text">{feature.text}</p>}
                  <p className="tiny"><strong>JE Dunn:</strong> {stop.jeDunn}</p>
                  <p className="tiny">
                    {stop.sourceIds.map((sid, i) => (
                      <span key={sid}>{i > 0 && ' · '}<SourceLink id={sid} /></span>
                    ))}
                  </p>
                  <div className="stop-actions">
                    {stop.budgetIds.map((b) => (
                      <button key={b} className="btn btn--small" aria-pressed={v.highlightBudget === b} onClick={() => v.set({ highlightBudget: v.highlightBudget === b ? null : b })}>
                        {v.highlightBudget === b ? 'Clear highlight' : `Highlight: ${budget(b).label} ${formatMillions(budget(b).usd)}`}
                      </button>
                    ))}
                    <Link className="btn btn--small" to={`/construction?m=${buildMonth(stop.buildGroup)}&focus=${stop.buildGroup}`}>See how this was built</Link>
                    <Link className="btn btn--small btn--ghost" to={`/financials?cat=${stop.budgetIds[0]}`}>Budget details</Link>
                  </div>
                </section>
  ) : null;

  return (
    <div className="tour-layout">
      <aside className="tour-side" aria-label="Tour stops and controls">
        {narrow && stopCard}
        <div className="tour-side-head">
          <p className="eyebrow">Completed design · concept</p>
          <h1>Virtual tour</h1>
          <p className="tiny muted">Same 3D model as the construction timeline, in its completed state. Original concept geometry — not Google imagery.</p>
          <div className="seg seg--small tour-modes" role="group" aria-label="Navigation mode">
            <button aria-pressed={t.mode === 'aerial'} onClick={() => tourBus.aerial()}>Aerial</button>
            <button aria-pressed={t.mode === 'guided'} onClick={() => go(t.stopId ?? tourStops[0].id)}>Guided</button>
            <button aria-pressed={t.mode === 'walk'} onClick={() => {
              tourBus.enterWalk();
              container.current?.focus({ preventScroll: true });
            }}>Walk</button>
          </div>
          <div className="seg seg--small tour-modes" role="group" aria-label="Season">
            <button aria-pressed={t.season === 'summer'} onClick={() => useTour.setState({ season: 'summer' })}>Fall day</button>
            <button aria-pressed={t.season === 'winter'} onClick={() => useTour.setState({ season: 'winter' })}>Winter day</button>
          </div>
        </div>
        <ol className="stop-list">
          {tourStops.map((s, i) => (
            <li key={s.id}>
              <button aria-current={t.stopId === s.id} onClick={() => go(s.id)}>
                <span className="stop-num" aria-hidden="true">{i + 1}</span>
                <span>
                  {s.name}
                  <small>{s.zone} · {s.accessMode === 'staff-only' ? 'team/staff route' : s.accessMode === 'elevator' ? 'via elevator' : s.accessMode === 'stairs' ? 'aisle stairs' : 'step-free'}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div style={{ padding: '8px 16px 16px' }}>
          <Link className="btn btn--small" to="/construction">← Back to construction</Link>{' '}
          <button className="btn btn--small btn--ghost" onClick={() => useTour.setState({ help: true })}>Controls help</button>
          <p className="tiny muted" style={{ marginTop: 8 }}>
            Future expansion is shown only as a wireframe reserve when enabled — not included in $43.5M.{' '}
            <label className="inline-check"><input type="checkbox" checked={v.layers.expansion} onChange={(e) => v.setLayer('expansion', e.target.checked)} /> Show reserve</label>
          </p>
        </div>
      </aside>

      <div className="tour-stage" ref={container} tabIndex={-1}>
        <ViewerShell
          label={stop ? `3D eye-level view: ${stop.name}` : '3D aerial view of the completed stadium'}
          mode="tour"
          onReady={() => setReady(true)}
          overlay={
            <ViewerHUD northRef={north} legend={false} before={<TourHotspots />}>
              <div className="tour-toolbar" role="toolbar" aria-label="Tour view controls">
                {eyeMode ? (
                  <>
                    {t.traveling && (
                      <button className="hud-btn skip-btn" onClick={() => tourBus.skip()}>
                        Skip to stop ›
                      </button>
                    )}
                    <button className="hud-btn" onClick={prev} aria-label="Previous stop">‹ Prev</button>
                    <button className="hud-btn" onClick={next} aria-label="Next stop">Next ›</button>
                    <button className="hud-btn" aria-pressed={t.eye === 'seated'} onClick={() => useTour.setState({ eye: t.eye === 'seated' ? 'standing' : 'seated' })}>
                      <span className="hide-narrow">{t.eye === 'seated' ? 'Eye: seated 1.2 m' : 'Eye: standing 1.65 m'}</span>
                      <span className="show-narrow">{t.eye === 'seated' ? 'Seated' : 'Standing'}</span>
                    </button>
                    <button className="hud-btn hide-narrow" onClick={() => tourBus.resetStop()}>Reset view</button>
                    <button className="hud-btn hide-narrow" aria-pressed={t.pointerLock} onClick={() => {
                      const c = container.current?.querySelector('canvas');
                      if (document.pointerLockElement) document.exitPointerLock();
                      else c?.requestPointerLock?.();
                    }}>
                      {t.pointerLock ? 'Mouse look on (Esc)' : 'Mouse look'}
                    </button>
                    {t.level === 'ground' && stop && Math.hypot(stop.position[0] - verticalLinks[0].a.x, stop.position[2] - verticalLinks[0].a.z) < 60 && (
                      <button className="hud-btn hide-narrow" onClick={() => go('press')}>Elevator to press level</button>
                    )}
                    <button className="hud-btn" onClick={() => tourBus.aerial()}>Exit<span className="hide-narrow"> to aerial</span></button>
                  </>
                ) : (
                  <>
                    <button className="hud-btn" onClick={() => go(tourStops[0].id)}>Start guided tour</button>
                    <button className="hud-btn" aria-pressed={t.labels} onClick={() => useTour.setState({ labels: !t.labels })}>Labels</button>
                    <button className="hud-btn" aria-pressed={v.layers.roofCutaway} onClick={() => v.setLayer('roofCutaway', !v.layers.roofCutaway)}>
                      <span className="hide-narrow">Roof cutaway</span>
                      <span className="show-narrow">Roof</span>
                    </button>
                  </>
                )}
                <button className="hud-btn" onClick={() => useTour.setState({ help: true })} aria-label="Help">?</button>
              </div>
              {eyeMode && <MiniMap />}
              {eyeMode && (
                <div className="walk-pad" aria-label="On-screen movement controls">
                  <button className="tl" aria-label="Turn left" {...hold({ turn: 1 })}>⟲</button>
                  <button className="up" aria-label="Move forward" {...hold({ forward: 1 })}>▲</button>
                  <button className="tr" aria-label="Turn right" {...hold({ turn: -1 })}>⟳</button>
                  <button className="left" aria-label="Step left" {...hold({ strafe: -1 })}>◀</button>
                  <button className="down" aria-label="Move back" {...hold({ forward: -1 })}>▼</button>
                  <button className="right" aria-label="Step right" {...hold({ strafe: 1 })}>▶</button>
                </div>
              )}
              {!narrow && stopCard}
              {stop && !cardOpen && !narrow && (
                <button className="hud-btn" style={{ position: 'absolute', right: 12, top: 60 }} onClick={() => setCardOpen(true)}>Show stop details</button>
              )}
              {t.message && <div className="tour-msg" role="status">{t.message}</div>}
              <div
                className="transition-veil"
                ref={(el) => {
                  tourVeil.el = el;
                }}
                style={{ opacity: 0, pointerEvents: 'none' }}
                aria-hidden={!t.transition}
              >
                <span role="status">{t.transition ? `${t.transition}…` : ''}</span>
              </div>

              {t.help && (
                <div className="help-overlay" role="dialog" aria-modal="true" aria-labelledby="help-h">
                  <div className="modal">
                    <h2 id="help-h">Tour controls</h2>
                    <ul>
                      <li><strong>Aerial:</strong> drag to orbit, scroll/pinch to zoom, right-drag or two fingers to pan. Click a numbered marker to fly down.</li>
                      <li><strong>Guided:</strong> choose a stop from the list, the markers or <kbd>Prev</kbd>/<kbd>Next</kbd>; the camera walks a collision-checked route between stops.</li>
                      <li><strong>Walk:</strong> <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrow keys to move (hold <kbd>Shift</kbd> to go faster), <kbd>Q</kbd>/<kbd>E</kbd> to turn, drag to look, click a floor to walk there. On touch screens use the on-screen pad and drag to look.</li>
                      <li><strong>Mouse look</strong> is optional (pointer lock); press <kbd>Esc</kbd> to release it. <kbd>Esc</kbd> again returns to the aerial view.</li>
                      <li>Walls and floors are enforced: the camera cannot pass through walls. Stairs use a ramp proxy; the press level is reached by the conceptual elevator.</li>
                    </ul>
                    <button className="btn btn--primary" onClick={() => useTour.setState({ help: false })} autoFocus>Got it</button>
                  </div>
                </div>
              )}
            </ViewerHUD>
          }
        >
          {(model) => <TourScene model={model} reduced={reduced} lowPower={lowPower} container={container} north={north} />}
        </ViewerShell>
      </div>
    </div>
  );
}

