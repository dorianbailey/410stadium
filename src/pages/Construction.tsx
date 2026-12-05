import { Link } from 'react-router-dom';
import { TimeMachine } from '../features/construction/TimeMachine';
import { Gantt, RiskRegister, SnowChart, WeatherMatrix } from '../features/construction/ScheduleCharts';
import { SourceLink } from '../components/SourceLink';
import { SNOW_MULTIPLIER, TEMP_OFFSET_F, WEATHER_SEED } from '../domain/weather';
import project from '../data/project.json';

export default function Construction() {
  return (
    <div>
      <div className="section" style={{ paddingBottom: 0 }}>
        <p className="eyebrow">Construction time machine</p>
        <h1>Watch Behrend Fields become a stadium — month by month</h1>
        <p className="lede">
          Scrub all 48 months from January 2027 to December 2030. Every state comes from one dependency-aware schedule engine and a deterministic synthetic weather model built on Erie climate normals.
        </p>
      </div>
      <TimeMachine variant="full" />

      <section className="section" aria-labelledby="sched-h">
        <h2 id="sched-h">Two schedules, shown side by side — never merged</h2>
        <div className="grid-2">
          <div className="panel">
            <h3>Written proposal (contract baseline)</h3>
            <p>
              The written classroom proposal specifies construction from <strong>{project.contract.construction}</strong>, a fixed proposed price of $43,500,000 and full payment on signing. The month boundaries in this view are illustrative placeholders inside that seasonal window.
            </p>
            <p className="small muted">This model finds that the compressed window has little float: small weather losses cascade. That is a planning signal, not a feasibility finding.</p>
          </div>
          <div className="panel">
            <h3>Four-year concept (illustrative alternative)</h3>
            <p>
              The main visualization also shows an illustrative four-calendar-year physical build (2027–2030) requested for this presentation. It is <strong>not</strong> a revision to the written proposal and its dates are not contractual.
            </p>
            <p className="small muted">Scope and price are unchanged in this view, but the $43.5M estimate has not been validated for an extended schedule — longer general conditions, labor, escalation and weather protection could change cost.</p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="gantt-h" style={{ paddingTop: 0 }}>
        <h2 id="gantt-h">Planned vs. simulated sequence</h2>
        <Gantt />
      </section>

      <section className="section" aria-labelledby="matrix-h" style={{ paddingTop: 0 }}>
        <h2 id="matrix-h">How much does winter matter?</h2>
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
