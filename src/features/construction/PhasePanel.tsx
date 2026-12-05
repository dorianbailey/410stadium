import { useViewer } from '../../state/viewerState';
import { dominantGroup, phaseFor, phaseNote } from './phase';
import type { ScheduleResult } from '../../domain/schedule';
import type { Snapshot } from '../../domain/types';
import { TASKS, QUALITY_GATE_LABEL, OPENING_TASK, CLOSEOUT_TASK } from '../../domain/tasks';
import { simulatedFinish } from '../../domain/schedule';
import { formatISO, formatMonthIndex } from '../../domain/calendar';
import { SourceLink } from '../../components/SourceLink';
import { physicalPercent } from '../../state/useSimulation';
import { Link } from 'react-router-dom';

function pct(n: number) {
  return `${Math.round(n)}%`;
}

export function PhasePanel({ snapshot, result }: { snapshot: Snapshot; result: ScheduleResult }) {
  const v = useViewer();
  const tasks = TASKS;
  const phase = phaseFor(v.month);
  const dom = dominantGroup(snapshot);
  const note = phaseNote(dom, snapshot);
  const active = snapshot.tasks
    .map((t, i) => ({ t, task: tasks[i] }))
    .filter(({ t }) => t.started && t.simulated < 1 && (t.status.state === 'normal' || t.status.state === 'modified' || t.status.state === 'held'));
  const waiting = snapshot.tasks.map((t, i) => ({ t, task: tasks[i] })).filter(({ t }) => t.status.reason === 'Waiting on predecessor work' && t.simulated < 1);
  const held = active.filter(({ t }) => t.status.state === 'held');
  const working = active.filter(({ t }) => t.status.state !== 'held');
  const next = tasks.find((t, i) => !snapshot.tasks[i].done && t.groupIds.length && !snapshot.tasks[i].started);
  const physDone = physicalPercent(snapshot.groups) >= 99.9;
  const elapsed = ((v.month + 1) / 48) * 100;
  const openPlan = tasks.find((t) => t.id === OPENING_TASK)!.plannedEnd;
  const openSim = simulatedFinish(result, OPENING_TASK);
  const closePlan = tasks.find((t) => t.id === CLOSEOUT_TASK)!.plannedEnd;
  const closeSim = result.simulatedCompletion;
  const lateNote = !closeSim || closeSim > '2030-12-31';
  const gates = active.filter(({ task }) => task.qualityGate).map(({ task }) => ({ id: task.id, gate: QUALITY_GATE_LABEL[task.qualityGate!], label: task.label }));

  return (
    <article className="panel phase-panel" aria-labelledby="phase-h">
      <header>
        <p className="eyebrow">Proposed schedule · {phase.year}</p>
        <h3 id="phase-h">{phase.label}</h3>
        <p className="muted">{phase.work}</p>
        <p className="year-scope small"><strong>{phase.year} in the proposal:</strong> {phase.yearScope}</p>
      </header>
      <dl className="metrics">
        <div>
          <dt>Calendar elapsed</dt>
          <dd>{pct(elapsed)}<span className="bar"><i style={{ width: `${elapsed}%` }} /></span></dd>
        </div>
        <div>
          <dt>Scheduled work (plan)</dt>
          <dd>{pct(snapshot.plannedPercent)}<span className="bar bar--plan"><i style={{ width: `${snapshot.plannedPercent}%` }} /></span></dd>
        </div>
        <div>
          <dt>Simulated work (weather-affected)</dt>
          <dd>{pct(snapshot.simulatedPercent)}<span className="bar bar--sim"><i style={{ width: `${snapshot.simulatedPercent}%` }} /></span></dd>
        </div>
        <div>
          <dt>Fall 2030 opening target</dt>
          <dd className="small">
            Ready to open (testing &amp; training done): plan {formatISO(openPlan)} · simulated {openSim ? formatISO(openSim) : 'beyond Dec 2031 preview'}
            <br />
            Closeout: plan {formatISO(closePlan)} · simulated {closeSim ? formatISO(closeSim) : 'beyond Dec 2031 preview'}
          </dd>
        </div>
      </dl>
      <p className="tiny muted">Work percent = weighted earned work units ÷ total planned units (illustrative effort), not dollars spent.</p>
      {physDone && <p className="status-ok">Physical construction complete in this simulation{snapshot.groups.commissioning >= 1 ? ' — testing, commissioning and staff training done; the fall opening, seasonal tuning and closeout follow.' : '.'}</p>}
      {v.month === 47 && snapshot.simulatedPercent < 99.95 && (
        <p className="status-warn">
          Outstanding at {formatMonthIndex(47)}: {(100 - snapshot.simulatedPercent).toFixed(1)}% of work units.{' '}
          {result.simulatedCompletion ? `Extended preview: simulated completion ${formatISO(result.simulatedCompletion)}.` : ''} Not forced to 100%.
        </p>
      )}
      <div className="chips" aria-label="Work status">
        {working.map(({ task, t }) => (
          <span key={task.id} className={`chip chip--${t.status.state === 'modified' ? 'mod' : 'ok'}`} title={t.status.reason}>
            {t.status.state === 'modified' ? 'Modified: ' : 'Continuing: '}
            {task.label}
          </span>
        ))}
        {held.map(({ task, t }) => (
          <span key={task.id} className="chip chip--held" title={t.status.reason}>
            Held: {task.label}
          </span>
        ))}
        {!active.length && <span className="chip">No construction activity on this simulated day</span>}
      </div>
      {[...held, ...working.filter(({ t }) => t.status.state === 'modified')].slice(0, 3).map(({ task, t }) => (
        <p key={task.id} className="reason">
          <strong>{task.label}:</strong> {t.status.reason}. {t.status.mitigation && <em>Mitigation: {t.status.mitigation}.</em>}
        </p>
      ))}
      {waiting.length > 0 && <p className="tiny muted">Waiting on predecessors: {waiting.map(({ task }) => task.label).join(', ')}.</p>}
      {next && !physDone && <p className="tiny">Next milestone: <strong>{next.label}</strong> (planned {formatISO(next.plannedStart)}).</p>}
      {lateNote && (
        <p className="tiny muted">In this weather sample, closeout runs past December 2030. The model does not force the date; preconstruction planning and offsite fabrication are how JE Dunn would recover float.</p>
      )}
      <aside className="jed-note" aria-label="What is JE Dunn doing?">
        <h4>What is JE Dunn doing? <span className="tag">Proposed application</span></h4>
        <p className="jed-title">{note.title}</p>
        <p>{note.text}</p>
        {gates.length > 0 ? (
          <p className="gate">
            Focus 4 {gates.length > 1 ? 'checkpoints' : 'checkpoint'} now: {gates.map((g) => `${g.gate} (${g.label})`).join('; ')} — proposed; no inspection has been performed.
          </p>
        ) : (
          note.gate && <p className="gate">Focus 4 checkpoint: {note.gate} (proposed — no inspection has been performed)</p>
        )}
        <p className="cite">
          <SourceLink id={note.sourceId} /> · <Link to="/why-je-dunn">Why JE Dunn →</Link>
        </p>
      </aside>
    </article>
  );
}
