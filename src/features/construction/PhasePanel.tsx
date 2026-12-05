import { useViewer } from '../../state/viewerState';
import { dominantGroup, phaseFor, phaseNote } from './phase';
import { simulatedFinish, type ScheduleResult } from '../../domain/schedule';
import type { Snapshot } from '../../domain/types';
import { TASKS, QUALITY_GATE_LABEL, OPENING_TASK, CLOSEOUT_TASK } from '../../domain/tasks';
import { formatISO, formatMonthIndex } from '../../domain/calendar';
import { SourceLink } from '../../components/SourceLink';
import { physicalPercent } from '../../state/useSimulation';
import { Link } from 'react-router-dom';

const pct = (n: number) => `${Math.round(n)}%`;

function activity(snapshot: Snapshot) {
  const rows = snapshot.tasks.map((t, i) => ({ t, task: TASKS[i] }));
  const active = rows.filter(({ t }) => t.started && t.simulated < 1 && (t.status.state === 'normal' || t.status.state === 'modified' || t.status.state === 'held'));
  return { active, held: active.filter(({ t }) => t.status.state === 'held'), working: active.filter(({ t }) => t.status.state !== 'held') };
}

/** Progress tab: what is being built this month, against the plan. */
export function PhasePanel({ snapshot, result }: { snapshot: Snapshot; result: ScheduleResult }) {
  const v = useViewer();
  const phase = phaseFor(v.month);
  const { held, working } = activity(snapshot);
  const chips = [...held.map((x) => ({ ...x, kind: 'held' as const })), ...working.map((x) => ({ ...x, kind: x.t.status.state === 'modified' ? ('mod' as const) : ('ok' as const) }))];
  const shown = chips.slice(0, 3);
  const physDone = physicalPercent(snapshot.groups) >= 99.9;
  const openPlan = TASKS.find((t) => t.id === OPENING_TASK)!.plannedEnd;
  const openSim = simulatedFinish(result, OPENING_TASK);
  const closeSim = result.simulatedCompletion;
  const closePlan = TASKS.find((t) => t.id === CLOSEOUT_TASK)!.plannedEnd;
  const firstHeld = held[0];

  return (
    <article className="panel phase-panel" aria-labelledby="phase-h">
      <p className="eyebrow">{formatMonthIndex(v.month)} · proposed schedule</p>
      <h3 id="phase-h">{phase.label}</h3>
      <p className="phase-work">{phase.work}</p>
      <p className="year-scope small">
        <strong>{phase.year} in the proposal:</strong> {phase.yearScope}
      </p>
      <div className="progress2" aria-label="Work complete">
        <div title="Planned work units complete by this date">
          <span>Planned</span>
          <span className="bar bar--plan"><i style={{ width: `${snapshot.plannedPercent}%` }} /></span>
          <b>{pct(snapshot.plannedPercent)}</b>
        </div>
        <div title="Work units complete in the weather-affected simulation (not dollars spent)">
          <span>Simulated</span>
          <span className="bar bar--sim"><i style={{ width: `${snapshot.simulatedPercent}%` }} /></span>
          <b>{pct(snapshot.simulatedPercent)}</b>
        </div>
      </div>
      {physDone ? (
        <p className="status-ok">{snapshot.groups.commissioning >= 1 ? 'Built, tested and staff trained — ready for the Fall 2030 opening.' : 'Physical construction complete in this simulation.'}</p>
      ) : (
        shown.length > 0 && (
          <div className="chips" aria-label="Work status">
            {shown.map(({ task, t, kind }) => (
              <span key={task.id} className={`chip chip--${kind}`} title={t.status.reason}>
                {kind === 'held' ? 'Held: ' : kind === 'mod' ? 'Modified: ' : ''}
                {task.label}
              </span>
            ))}
            {chips.length > shown.length && <span className="chip">+{chips.length - shown.length} more</span>}
          </div>
        )
      )}
      {firstHeld && !physDone && (
        <p className="reason small">
          <strong>Why held:</strong> {firstHeld.t.status.reason}.{firstHeld.t.status.mitigation && ` ${firstHeld.t.status.mitigation}.`}
        </p>
      )}
      <p className="opening small">
        <strong>Fall 2030 opening:</strong> ready {formatISO(openPlan)} planned
        {openSim && openSim !== openPlan ? `, ${formatISO(openSim)} simulated` : openSim ? ', on plan here' : ', not reached in this preview'}
        {closeSim && closeSim > closePlan ? ` · closeout ${formatISO(closeSim)}` : ''}.
      </p>
      {v.month === 47 && snapshot.simulatedPercent < 99.95 && (
        <p className="status-warn small">{(100 - snapshot.simulatedPercent).toFixed(1)}% of work still open at December 2030 — the model does not force completion.</p>
      )}
    </article>
  );
}

/** JE Dunn tab: the documented method behind what is happening this month. */
export function JedPanel({ snapshot }: { snapshot: Snapshot }) {
  const note = phaseNote(dominantGroup(snapshot), snapshot);
  const { active } = activity(snapshot);
  const gates = active.filter(({ task }) => task.qualityGate).map(({ task }) => `${QUALITY_GATE_LABEL[task.qualityGate!]} (${task.label})`);
  return (
    <article className="panel jed-panel" aria-labelledby="jed-h">
      <p className="eyebrow">What JE Dunn is doing · proposed application</p>
      <h3 id="jed-h">{note.title}</h3>
      <p>{note.text}</p>
      {(gates.length > 0 || note.gate) && (
        <p className="gate small">
          <strong>Focus 4 checkpoint:</strong> {gates.length ? gates.join('; ') : note.gate} — proposed; no inspection has been performed.
        </p>
      )}
      <p className="cite small">
        <SourceLink id={note.sourceId} /> · <Link to="/why-je-dunn">Why JE Dunn →</Link>
      </p>
    </article>
  );
}
