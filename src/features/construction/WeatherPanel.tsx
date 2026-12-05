import { useViewer } from '../../state/viewerState';
import type { ScheduleResult } from '../../domain/schedule';
import type { Snapshot } from '../../domain/types';
import { climateMonth, CONDITION_LABEL, dayCondition, WEATHER_MODE_SHORT } from '../../domain/weather';
import { formatISO, monthIndexToYM, monthName } from '../../domain/calendar';
import { SourceLink } from '../../components/SourceLink';
import { TASKS } from '../../domain/tasks';

/** Weather tab: this month's Erie normal next to the simulated day shown in 3D. */
export function WeatherPanel({ snapshot, result }: { snapshot: Snapshot; result: ScheduleResult }) {
  const v = useViewer();
  const { month } = monthIndexToYM(v.month);
  const norm = climateMonth(month);
  const w = snapshot.weather;
  const cond = dayCondition(w);
  const ms = result.months[v.month];
  const exteriorHeld = snapshot.tasks.some((t, i) => t.status.state === 'held' && TASKS[i].environment === 'outdoor');
  const explain = exteriorHeld
    ? 'Exposed exterior work is held today; protected, interior and offsite work continues.'
    : w.snowfallIn > 0 || w.snowDepthIn >= 1
      ? 'Snow is present, but today’s active work is protected or not weather-sensitive.'
      : 'Conditions allow planned work to proceed.';
  return (
    <article className="panel weather-panel" aria-labelledby="wx-h">
      <h3 id="wx-h" className="visually-hidden">{monthName(month)} weather</h3>
      <div className="wx-compact">
        <section>
          <h4>{monthName(month)} normal</h4>
          <p className="big">{norm.snowIn.toFixed(1)} in</p>
          <p className="small">snowfall · {norm.highF}° / {norm.lowF}°F</p>
        </section>
        <section className="sim">
          <h4>
            Simulated day <span className="tag tag--amber">synthetic</span>
          </h4>
          <p className="big">{formatISO(w.date)}</p>
          <p className="small">
            {CONDITION_LABEL[cond]} · {w.tMaxF}° / {w.tMinF}°F{w.snowfallIn > 0 ? ` · ${w.snowfallIn.toFixed(1)} in new snow` : ''}
          </p>
          <p className="small">Snow on ground ≈ {w.snowDepthIn.toFixed(1)} in</p>
        </section>
      </div>
      <p className="wx-explain">{explain}</p>
      <p className="tiny muted">
        {WEATHER_MODE_SHORT[v.weather]} winter · {ms.snowfallIn.toFixed(1)} in simulated snowfall this month · {ms.heldWorkdays} workdays with exterior work held. Erie airport normals 1991–2020 (<SourceLink id="climate" label="NWS" />); simulated days are not a forecast.
      </p>
    </article>
  );
}
