import { useViewer } from '../../state/viewerState';
import type { ScheduleResult } from '../../domain/schedule';
import type { Snapshot } from '../../domain/types';
import { climate, climateMonth, CONDITION_LABEL, dayCondition, WEATHER_MODE_LABEL } from '../../domain/weather';
import { formatISO, monthIndexToYM, monthName } from '../../domain/calendar';
import { SourceLink } from '../../components/SourceLink';
import { TASKS } from '../../domain/tasks';

export function WeatherPanel({ snapshot, result, compact }: { snapshot: Snapshot; result: ScheduleResult; compact?: boolean }) {
  const v = useViewer();
  const { month } = monthIndexToYM(v.month);
  const norm = climateMonth(month);
  const w = snapshot.weather;
  const cond = dayCondition(w);
  const ms = result.months[v.month];
  const tasks = TASKS[v.scenario];
  const exteriorHeld = snapshot.tasks.filter((t, i) => t.status.state === 'held' && tasks[i].environment === 'outdoor');
  const continuing = snapshot.tasks.filter((t, i) => t.started && t.simulated < 1 && t.status.state !== 'held' && t.status.state !== 'idle' && tasks[i].environment !== 'outdoor');
  const explain =
    exteriorHeld.length > 0
      ? `${CONDITION_LABEL[cond]} on this simulated day: exposed exterior work is held or modified, while ${continuing.length ? 'protected, interior or offsite work continues' : 'crews resequence to protected work where possible'}.`
      : w.snowfallIn > 0 || w.snowDepthIn >= 1
        ? 'Snow is present, but the active tasks on this day are protected, offsite or not weather-sensitive at these conditions.'
        : 'Conditions on this simulated day allow planned work to proceed.';
  return (
    <article className="panel weather-panel" aria-labelledby="wx-h">
      <header>
        <p className="eyebrow">Erie winter planning</p>
        <h3 id="wx-h">{monthName(month)} climate vs. simulated day</h3>
      </header>
      <div className="wx-grid">
        <section>
          <h4>Climate normal (1991–2020)</h4>
          <p className="big">{norm.snowIn.toFixed(1)} in <small>normal monthly snowfall</small></p>
          <p className="small">High {norm.highF}°F · Low {norm.lowF}°F · Precip {norm.precipIn} in</p>
          <p className="tiny muted">Erie International Airport station (proxy for Behrend). Monthly snowfall is accumulated snowfall, not snow on the ground. <SourceLink id="climate" label="NWS normals" /></p>
        </section>
        <section className="sim">
          <h4>Simulated conditions <span className="tag tag--amber">synthetic</span></h4>
          <p className="big">{formatISO(w.date, true)}</p>
          <p className="small">
            {CONDITION_LABEL[cond]} · {w.tMaxF}°/{w.tMinF}°F
            {w.snowfallIn > 0 && ` · ${w.snowfallIn.toFixed(1)} in new snow`}
            {w.rainIn > 0.04 && ` · ${w.rainIn.toFixed(2)} in rain`}
          </p>
          <p className="small">Modeled snow on ground ≈ {w.snowDepthIn.toFixed(1)} in</p>
          <p className="tiny muted">
            {WEATHER_MODE_LABEL[v.weather]} · this month: {ms.snowfallIn.toFixed(1)} in simulated snowfall, {ms.heldWorkdays} workdays with exterior work held
            {ms.stormDays > 0 && `, ${ms.stormDays} storm day${ms.stormDays > 1 ? 's' : ''}`}. Not a forecast.
          </p>
        </section>
      </div>
      <p className="wx-explain">{explain}</p>
      {!compact && (
        <p className="tiny">
          Example: {climate.monthly[0].name} averages {climate.monthly[0].snowIn} in of snowfall. In a heavy illustrative storm, exposed grading pauses, protected concrete depends on approved curing measures, and offsite fabrication continues — JE Dunn&apos;s preconstruction planning lets work packages be coordinated around these constraints.{' '}
          <SourceLink id="concrete" label="ACI cold-weather concreting" /> · <SourceLink id="cold-stress" label="OSHA cold stress" />
        </p>
      )}
      <div className="wx-compare">
        <button className="btn btn--small" onClick={() => v.set({ weather: v.weather === 'heavy' ? 'normal' : 'heavy' })}>
          {v.weather === 'heavy' ? 'Back to normal winter' : 'Compare: heavy lake-effect winter'}
        </button>
      </div>
    </article>
  );
}
