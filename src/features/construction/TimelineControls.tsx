import { useEffect, useRef, useState } from 'react';
import { useViewer, type Layers } from '../../state/viewerState';
import { formatMonthIndex, monthIndexToYM } from '../../domain/calendar';
import { phaseFor } from './phase';
import type { ScheduleResult } from '../../domain/schedule';
import type { Snapshot } from '../../domain/types';
import { WEATHER_MODE_LABEL } from '../../domain/weather';

const INTERVAL: Record<number, number> = { 0.5: 2400, 1: 1200, 2: 600, 4: 300 };

const LAYER_LABELS: [keyof Layers, string][] = [
  ['labels', 'Site labels'],
  ['context', 'Campus context'],
  ['limits', 'Work limits'],
  ['equipment', 'Equipment'],
  ['preview', 'Design preview'],
  ['coordination', 'Coordination view (MEP)'],
  ['roofCutaway', 'Roof cutaway'],
  ['expansion', 'Future expansion reserve'],
];

export function TimelineControls({ result, snapshot, variant }: { result: ScheduleResult; snapshot: Snapshot; variant: 'hero' | 'full' }) {
  const v = useViewer();
  const [announce, setAnnounce] = useState('');
  const timer = useRef<number | null>(null);

  // Playback: one month per tick, stops at the end unless looping; pauses when hidden.
  useEffect(() => {
    if (!v.playing) return;
    timer.current = window.setInterval(() => {
      const s = useViewer.getState();
      if (s.month >= 47) {
        if (s.loop) s.setMonth(0);
        else s.set({ playing: false });
        return;
      }
      s.setMonth(s.month + 1);
    }, INTERVAL[v.speed]);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [v.playing, v.speed]);
  useEffect(() => {
    const vis = () => {
      if (document.hidden) useViewer.getState().set({ playing: false });
    };
    document.addEventListener('visibilitychange', vis);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      useViewer.getState().set({ playing: false });
    };
  }, []);
  // Announce deliberate date changes (not every playback frame)
  useEffect(() => {
    if (v.playing) return;
    setAnnounce(`${formatMonthIndex(v.month)}: ${phaseFor(v.scenario, v.month).label}. Simulated work ${snapshot.simulatedPercent.toFixed(0)} percent complete.`);
  }, [v.month, v.scenario, v.playing, snapshot.simulatedPercent]);

  const go = (m: number) => {
    v.set({ compare: 'none' });
    v.setMonth(m);
  };
  const phase = phaseFor(v.scenario, v.month);
  const ticks = Array.from({ length: 16 }, (_, i) => i * 3);
  const months = result.months.slice(0, 48);

  return (
    <div className="tm-controls" role="group" aria-label="Timeline controls">
      <div className="tm-row tm-row--top">
        <fieldset className="seg" aria-label="Schedule scenario">
          <legend className="visually-hidden">Schedule scenario</legend>
          <button aria-pressed={v.scenario === 'concept-four-year'} onClick={() => v.set({ scenario: 'concept-four-year' })}>
            Four-year concept <small>2027–2030 · illustrative</small>
          </button>
          <button aria-pressed={v.scenario === 'proposal-baseline'} onClick={() => v.set({ scenario: 'proposal-baseline' })}>
            Written proposal <small>Fall 2029–Fall 2030</small>
          </button>
        </fieldset>
        <fieldset className="seg seg--weather" aria-label="Simulated weather mode">
          <legend className="visually-hidden">Simulated weather mode</legend>
          {(['normal', 'heavy', 'mild'] as const).map((w) => (
            <button key={w} aria-pressed={v.weather === w} onClick={() => v.set({ weather: w })}>
              {WEATHER_MODE_LABEL[w]}
            </button>
          ))}
        </fieldset>
      </div>

      <div className="tm-row tm-scrub">
        <button className="icon-btn" onClick={() => go(v.month - 1)} disabled={v.month <= 0} aria-label="Previous month">‹</button>
        <div className="scrub-wrap">
          <input
            type="range"
            min={0}
            max={47}
            step={1}
            value={v.month}
            aria-label="Construction month"
            aria-valuetext={`${formatMonthIndex(v.month)} — ${phase.label}`}
            onChange={(e) => {
              v.set({ playing: false });
              go(Number(e.target.value));
            }}
            className="scrubber"
            onKeyDown={(e) => {
              if (e.key === ' ') {
                e.preventDefault();
                v.set({ playing: !v.playing, compare: 'none' });
              }
            }}
          />
          <div className="scrub-ticks" aria-hidden="true">
            {ticks.map((t) => (
              <span key={t} style={{ left: `${(t / 47) * 100}%` }} className={months[t]?.month === 1 ? 'major' : ''} />
            ))}
          </div>
          <div className="scrub-snow" aria-hidden="true">
            {months.map((m, i) => (
              <span key={i} style={{ left: `${(i / 47) * 100}%`, height: `${Math.min(100, m.snowfallIn * 2.4)}%` }} />
            ))}
          </div>
        </div>
        <button className="icon-btn" onClick={() => go(v.month + 1)} disabled={v.month >= 47} aria-label="Next month">›</button>
        <output className="scrub-date" aria-hidden="true">{formatMonthIndex(v.month)}</output>
      </div>

      <div className="tm-row tm-row--play">
        <div className="years" role="group" aria-label="Jump to year">
          {[2027, 2028, 2029, 2030].map((y) => (
            <button key={y} aria-pressed={monthIndexToYM(v.month).year === y} onClick={() => go((y - 2027) * 12)}>
              {y}
            </button>
          ))}
        </div>
        <button
          className="btn btn--primary"
          onClick={() => (v.playing ? v.set({ playing: false }) : v.set({ playing: true, compare: 'none', month: v.month >= 44 ? 0 : v.month }))}
          aria-pressed={v.playing}
        >
          {v.playing ? 'Pause' : v.month >= 44 ? 'Play from Jan 2027' : 'Play'}
        </button>
        <button className="btn" onClick={() => go(0)}>Restart</button>
        <label className="inline-field">
          Speed
          <select value={v.speed} onChange={(e) => v.set({ speed: Number(e.target.value) as 0.5 | 1 | 2 | 4 })}>
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
            <option value={4}>4×</option>
          </select>
        </label>
        <label className="inline-check">
          <input type="checkbox" checked={v.loop} onChange={(e) => v.set({ loop: e.target.checked })} /> Loop
        </label>
        <button className="btn btn--ghost" onClick={() => v.reset()}>Reset scenario</button>
      </div>

      <div className="tm-row tm-row--view">
        <div className="seg seg--small" role="group" aria-label="Before and after (same camera)">
          <button aria-pressed={v.compare === 'existing'} onClick={() => v.set({ compare: v.compare === 'existing' ? 'none' : 'existing', playing: false })}>Before</button>
          <button aria-pressed={v.compare === 'none'} onClick={() => v.set({ compare: 'none' })}>Simulated work to date</button>
          <button aria-pressed={v.compare === 'completed'} onClick={() => v.set({ compare: v.compare === 'completed' ? 'none' : 'completed', playing: false })}>Completed design</button>
        </div>
        <div className="seg seg--small" role="group" aria-label="Camera views">
          <button onClick={() => v.requestCamera('home')}>Home view</button>
          <button onClick={() => v.requestCamera('top')}>Top-down</button>
          <button onClick={() => v.requestCamera('approach')}>Site approach</button>
          <button onClick={() => v.requestCamera('stand')}>Stand view</button>
          <button onClick={() => {
            v.set({ focusGroup: null });
            v.requestCamera('focus');
          }}>Construction focus</button>
        </div>
        <label className="inline-check" title="Visual only: does not change the simulated schedule">
          <input type="checkbox" checked={v.showPrecip} onChange={(e) => v.set({ showPrecip: e.target.checked })} /> Show weather visuals
        </label>
      </div>

      {variant === 'full' && (
        <details className="tm-layers">
          <summary>Layers</summary>
          <div className="layer-grid">
            {LAYER_LABELS.map(([k, label]) => (
              <label key={k} className="inline-check">
                <input type="checkbox" checked={v.layers[k]} onChange={(e) => v.setLayer(k, e.target.checked)} /> {label}
              </label>
            ))}
          </div>
        </details>
      )}
      <p className="visually-hidden" aria-live="polite">{announce}</p>
    </div>
  );
}
