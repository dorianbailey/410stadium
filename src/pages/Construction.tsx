import { Link } from 'react-router-dom';
import { TimeMachine } from '../features/construction/TimeMachine';
import { Gantt, RiskRegister, SnowChart, WeatherMatrix } from '../features/construction/ScheduleCharts';
import { SourceLink } from '../components/SourceLink';
import { SNOW_MULTIPLIER, TEMP_OFFSET_F, WEATHER_SEED } from '../domain/weather';
import project from '../data/project.json';
import { SCHEDULE } from '../features/construction/phase';
import { TASKS } from '../domain/tasks';
import { monthName } from '../domain/calendar';
import { useViewer } from '../state/viewerState';

/** Month to show in 3D for each proposal year (a representative state of that year's scope). */
const YEAR_VIEW: Record<number, number> = { 2027: 7, 2028: 21, 2029: 31, 2030: 45 };

const shortMonth = (iso: string) => `${monthName(Number(iso.slice(5, 7)), true)} ${iso.slice(0, 4)}`;

function YearByYear() {
  const setV = useViewer((s) => s.set);
  return (
    <div className="year-grid">
      {SCHEDULE.years.map((y) => {
        const tasks = TASKS.filter((t) => t.plannedStart <= `${y.year}-12-31` && t.plannedEnd >= `${y.year}-01-01`);
        return (
          <article key={y.year} className="panel year-card" aria-labelledby={`yr-${y.year}`}>
            <h3 id={`yr-${y.year}`}>{y.year}</h3>
            <p className="year-card__scope">{y.scope}</p>
            <h4 className="tiny muted">Modeled tasks this year</h4>
            <ul className="small">
              {tasks.map((t) => (
                <li key={t.id}>
                  {t.label} <span className="muted">({shortMonth(t.plannedStart)} – {shortMonth(t.plannedEnd)})</span>
                </li>
              ))}
            </ul>
            <button
              className="btn btn--small"
              onClick={() => {
                setV({ month: YEAR_VIEW[y.year], compare: 'none', playing: false });
                document.querySelector('.time-machine')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              See {y.year} in 3D
            </button>
          </article>
        );
      })}
    </div>
  );
}

export default function Construction() {
  return (
    <div>
      <div className="section" style={{ paddingBottom: 0 }}>
        <p className="eyebrow">Construction time machine</p>
        <h1>Watch Behrend Fields become a stadium — month by month</h1>
        <p className="lede">
          Scrub all 48 months of the proposed schedule, January 2027 through December 2030, to the Fall 2030 opening. Every state comes from one dependency-aware schedule engine and a deterministic synthetic weather model built on Erie climate normals.
        </p>
      </div>
      <TimeMachine variant="full" />

      <section className="section" aria-labelledby="sched-h">
        <p className="eyebrow">Final proposal · project period {project.contract.projectPeriod}</p>
        <h2 id="sched-h">Four-year construction schedule (2027–2030)</h2>
        <p className="lede">
          Construction runs from January 2027 through December 2030, with a target opening in <strong>{project.contract.targetOpening}</strong> and closeout by year-end. Each card shows the proposal&apos;s scope for that year and the tasks the timeline models inside it.
        </p>
        <YearByYear />
        <div className="panel" style={{ marginTop: 16 }}>
          <h3>Planning for Erie weather</h3>
          <p>{SCHEDULE.weatherPlan} <SourceLink id="climate" label="NWS Erie normals" /></p>
          <p className="small muted">{SCHEDULE.monthlyDetail} {project.contract.validation}</p>
        </div>
      </section>

      <section className="section" aria-labelledby="gantt-h" style={{ paddingTop: 0 }}>
        <h2 id="gantt-h">Planned vs. simulated sequence</h2>
        <Gantt />
      </section>

      <section className="section" aria-labelledby="matrix-h" style={{ paddingTop: 0 }}>
        <h2 id="matrix-h">Does the Fall 2030 opening hold in a harder winter?</h2>
        <WeatherMatrix />
      </section>

      <section className="section" aria-labelledby="snow-h" style={{ paddingTop: 0 }}>
        <h2 id="snow-h">Erie climate inputs</h2>
        <div className="grid-2">
          <SnowChart />
          <div className="panel">
            <h3>Weather methodology (illustrative)</h3>
            <ul className="small">
              <li>Synthetic daily weather is generated from the NWS 1991–2020 monthly normals with a fixed seed ({WEATHER_SEED}), keyed by weather mode and date, so every visit and every scrub reproduces the same days.</li>
              <li>Normal mode distributes each month&apos;s snowfall into clustered events whose total equals the normal (within rounding). Mild and heavy modes scale snowfall by {SNOW_MULTIPLIER.mild}× and {SNOW_MULTIPLIER.heavy}× and shift Nov–Mar temperatures by +{TEMP_OFFSET_F.mild}°F / {TEMP_OFFSET_F.heavy}°F; heavy mode adds designated multi-day lake-effect storms in January and February.</li>
              <li>Ground snow depth is tracked separately with simple settling and melt — monthly snowfall is never displayed as snow on the ground.</li>
              <li>Work rules are demo-only multipliers (normal 1, reduced 0.6–0.8, hold 0) by activity type — not OSHA or ACI thresholds, lift limits or engineering decisions. A real superintendent, engineers and trade partners set those.</li>
              <li>Planned progress uses a season-aware planning allowance (average productivity from 20 separate synthetic normal years). Simulated progress uses the day-by-day sample. The two are not double-counted, and completion is never forced.</li>
              <li>Five-day workweek; holidays not modeled. Work units are illustrative effort (planned workdays), not dollars or labor hours.</li>
            </ul>
            <p className="tiny">
              <SourceLink id="climate" label="NWS normals" /> · <SourceLink id="climate-station" label="NOAA NCEI station" /> · <SourceLink id="concrete" label="ACI" /> · <SourceLink id="cold-stress" label="OSHA" />
            </p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="risk-h" style={{ paddingTop: 0 }}>
        <h2 id="risk-h">Risk register</h2>
        <RiskRegister />
        <p style={{ marginTop: 16 }}>
          <Link className="btn btn--primary" to="/tour">Tour the completed stadium →</Link> <Link className="btn" to="/why-je-dunn">Why JE Dunn</Link>
        </p>
      </section>
    </div>
  );
}
