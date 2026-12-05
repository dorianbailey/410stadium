import { useMemo } from 'react';
import { runSchedule, type ScheduleResult } from '../../domain/schedule';
import { climate } from '../../domain/weather';
import { formatISO, toDayNumber } from '../../domain/calendar';
import { useViewer } from '../../state/viewerState';
import type { ScenarioId, WeatherMode } from '../../domain/types';
import { RISKS } from '../../data/content';
import { budgetLines } from '../../domain/budget';
import { SourceLink } from '../../components/SourceLink';

const START = toDayNumber('2027-01-01');
const END = toDayNumber('2031-12-31');

function firstDone(r: ScheduleResult, i: number): string | null {
  const d = r.simulated[i].findIndex((v) => v >= 1);
  return d >= 0 ? r.weather[d].date : null;
}
function firstStart(r: ScheduleResult, i: number): string | null {
  const d = r.simulated[i].findIndex((v) => v > 0);
  return d >= 0 ? r.weather[d].date : null;
}

/** Planned (light) vs simulated (dark) bars for every task, with the current month marker. */
export function Gantt() {
  const v = useViewer();
  const r = runSchedule(v.scenario, v.weather);
  const W = 1000;
  const L = 230;
  const rowH = 20;
  const H = r.tasks.length * rowH + 40;
  const x = (iso: string) => L + ((toDayNumber(iso) - START) / (END - START)) * (W - L - 10);
  const cur = L + ((v.month + 0.5) / 60) * (W - L - 10);
  return (
    <figure className="gantt panel">
      <figcaption>
        <strong>Task sequence — {v.scenario === 'concept-four-year' ? 'four-year concept' : 'written proposal baseline'}, {v.weather} weather.</strong>{' '}
        <span className="small muted">Light bar = planned window. Dark bar = simulated (weather-affected) execution, never forced to finish on time. Shaded = extended preview beyond Dec 2030.</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gantt chart of planned versus simulated task dates">
        <rect x={x('2031-01-01')} y={20} width={W - 10 - x('2031-01-01')} height={H - 20} fill="#f4efe4" />
        {[2027, 2028, 2029, 2030, 2031].map((y) => (
          <g key={y}>
            <line x1={x(`${y}-01-01`)} x2={x(`${y}-01-01`)} y1={14} y2={H} stroke="#c3ccd7" />
            <text x={x(`${y}-01-01`) + 4} y={12} fontSize="11" fill="#5a6779" fontWeight="700">{y}</text>
          </g>
        ))}
        {r.tasks.map((t, i) => {
          const y = 24 + i * rowH;
          const s = firstStart(r, i);
          const e = firstDone(r, i) ?? '2031-12-31';
          const late = !!firstDone(r, i) && firstDone(r, i)! > t.plannedEnd;
          return (
            <g key={t.id}>
              <text x={L - 6} y={y + 12} fontSize="11" textAnchor="end" fill="#243247">{t.label.length > 34 ? t.label.slice(0, 33) + '…' : t.label}</text>
              <rect x={x(t.plannedStart)} y={y + 2} width={Math.max(2, x(t.plannedEnd) - x(t.plannedStart))} height={rowH - 6} fill="#c9d6e8" rx="2" />
              {s && <rect x={x(s)} y={y + 6} width={Math.max(2, x(e) - x(s))} height={rowH - 14} fill={late ? '#b8730a' : '#1d3d70'} rx="2" />}
              {t.qualityGate && <circle cx={x(t.plannedStart) + 4} cy={y + rowH / 2 - 1} r={3} fill="#1d65a6"><title>Focus 4 checkpoint (proposed)</title></circle>}
            </g>
          );
        })}
        <line x1={cur} x2={cur} y1={16} y2={H} stroke="#c8322b" strokeWidth="2" />
      </svg>
      <details>
        <summary className="small">Table view of the same data</summary>
        <div className="table-wrap">
          <table>
            <caption>Planned vs. simulated task dates</caption>
            <thead><tr><th>Task</th><th>Planned</th><th>Simulated start</th><th>Simulated finish</th><th>Environment</th></tr></thead>
            <tbody>
              {r.tasks.map((t, i) => (
                <tr key={t.id}>
                  <td>{t.label}</td>
                  <td>{formatISO(t.plannedStart)} – {formatISO(t.plannedEnd)}</td>
                  <td>{firstStart(r, i) ? formatISO(firstStart(r, i)!) : '—'}</td>
                  <td>{firstDone(r, i) ? formatISO(firstDone(r, i)!) : 'after Dec 2031'}</td>
                  <td>{t.environment} · {t.sensitivity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

/** Completion under each weather mode for both scenarios (physical completion vs. full handover). */
export function WeatherMatrix() {
  const rows = useMemo(() => {
    const out: { scenario: ScenarioId; mode: WeatherMode; physical: string | null; handover: string | null; planned: string; held: number }[] = [];
    for (const scenario of ['concept-four-year', 'proposal-baseline'] as ScenarioId[])
      for (const mode of ['mild', 'normal', 'heavy'] as WeatherMode[]) {
        const r = runSchedule(scenario, mode);
        const phys = r.tasks.findIndex((t) => t.id === 'commissioning');
        out.push({ scenario, mode, physical: firstDone(r, phys), handover: r.simulatedCompletion, planned: r.plannedCompletion, held: r.months.slice(0, 48).reduce((a, m) => a + m.heldWorkdays, 0) });
      }
    return out;
  }, []);
  return (
    <div className="table-wrap panel">
      <table>
        <caption>Illustrative completion by weather mode (same scope, same price assumptions)</caption>
        <thead>
          <tr><th>Scenario</th><th>Weather</th><th>Commissioning complete (simulated)</th><th>Handover complete (simulated)</th><th>Planned handover</th><th className="num">Workdays with exterior work held, 2027–2030</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.scenario + r.mode}>
              <td>{r.scenario === 'concept-four-year' ? 'Four-year concept' : 'Written proposal'}</td>
              <td>{r.mode}</td>
              <td>{r.physical ? formatISO(r.physical) : 'beyond preview'}</td>
              <td>{r.handover ? formatISO(r.handover) : 'beyond preview'}</td>
              <td>{formatISO(r.planned)}</td>
              <td className="num">{r.held}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="tiny muted">Simulation outputs from synthetic weather. They illustrate sensitivity, not a contractor schedule, forecast or feasibility finding.</p>
    </div>
  );
}

/** Monthly normal snowfall chart with an accessible table alternative. */
export function SnowChart() {
  const max = 35;
  const W = 720;
  const H = 220;
  const bw = (W - 60) / 12;
  return (
    <figure className="snow-chart panel">
      <figcaption>
        <strong>Erie monthly normal snowfall, 1991–2020 (inches)</strong> · annual {climate.annualSnowfall} in · <SourceLink id="climate" label="NWS Erie normals" />
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bar chart of monthly normal snowfall; table follows">
        {[0, 10, 20, 30].map((t) => (
          <g key={t}>
            <line x1={40} x2={W - 10} y1={H - 30 - (t / max) * (H - 50)} y2={H - 30 - (t / max) * (H - 50)} stroke="#dfe5ec" />
            <text x={34} y={H - 26 - (t / max) * (H - 50)} fontSize="11" textAnchor="end" fill="#5a6779">{t}</text>
          </g>
        ))}
        {climate.monthly.map((m, i) => {
          const h = (m.snowIn / max) * (H - 50);
          return (
            <g key={m.month}>
              <rect x={44 + i * bw} y={H - 30 - h} width={bw - 8} height={h} fill="#1d65a6" rx="2" />
              <text x={44 + i * bw + (bw - 8) / 2} y={H - 14} fontSize="11" textAnchor="middle" fill="#243247">{m.name.slice(0, 3)}</text>
              {m.snowIn > 0 && <text x={44 + i * bw + (bw - 8) / 2} y={H - 34 - h} fontSize="10" textAnchor="middle" fill="#041e42" fontWeight="700">{m.snowIn}</text>}
            </g>
          );
        })}
      </svg>
      <details>
        <summary className="small">Data table</summary>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Month</th><th className="num">Snowfall (in)</th><th className="num">High °F</th><th className="num">Low °F</th><th className="num">Precip (in)</th></tr></thead>
            <tbody>
              {climate.monthly.map((m) => (
                <tr key={m.month}><td>{m.name}</td><td className="num">{m.snowIn}</td><td className="num">{m.highF}</td><td className="num">{m.lowF}</td><td className="num">{m.precipIn}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

export function RiskRegister() {
  return (
    <div className="table-wrap panel">
      <table>
        <caption>Winter and delivery risk register (proposed measures, residual uncertainty stated)</caption>
        <thead><tr><th>Risk category</th><th>Proposed mitigation</th><th>Residual uncertainty</th><th>Budget line</th></tr></thead>
        <tbody>
          {RISKS.map((r) => (
            <tr key={r.id}>
              <td><strong>{r.category}</strong></td>
              <td>{r.mitigation}</td>
              <td>{r.residual}</td>
              <td>{budgetLines.find((b) => b.id === r.budgetId)?.label}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="tiny muted">
        Cost risk is explained qualitatively; no dollars-per-snow-day figures are invented. Contingency for unknowns is already inside the $43.5M. <SourceLink id="cold-stress" label="OSHA cold stress" /> · <SourceLink id="concrete" label="ACI cold-weather concreting" />
      </p>
    </div>
  );
}
