import timeline from '../../data/timeline.json';
import { monthIndexToYM, ymToMonthIndex } from '../../domain/calendar';
import type { GroupId, ScenarioId, Snapshot } from '../../domain/types';
import { PHASE_NOTES } from '../../data/content';
import { TASKS } from '../../domain/tasks';

export interface PhaseInfo {
  label: string;
  visual?: string;
  work: string;
  range: string;
  inWindow: boolean;
}

const ym = (s: string) => {
  const [y, m] = s.split('-').map(Number);
  return ymToMonthIndex(y, m);
};

export function phaseFor(scenario: ScenarioId, monthIndex: number): PhaseInfo {
  if (scenario === 'concept-four-year') {
    const q = timeline.concept.quarters.find((q) => monthIndex >= ym(q.start) && monthIndex <= ym(q.end))!;
    return { label: q.label, visual: q.visual, work: q.work, range: `${q.start} → ${q.end}`, inWindow: true };
  }
  const b = timeline.baseline;
  if (monthIndex < ym(b.start)) {
    const { year } = monthIndexToYM(monthIndex);
    return {
      label: year < 2029 ? 'Existing fields — before the written construction window' : 'Preconstruction before Fall 2029 mobilization',
      work: 'The written proposal starts physical work in Fall 2029; the site remains in its existing condition until then.',
      range: `before ${b.start}`,
      inWindow: false,
    };
  }
  const p = b.phases.find((p) => monthIndex >= ym(p.start) && monthIndex <= ym(p.end));
  if (p) return { label: p.label, work: p.label, range: `${p.start} → ${p.end}`, inWindow: true };
  return { label: 'After the written construction window', work: 'Handover activities complete; seasonal tuning and the one-year correction period follow.', range: `after ${b.end}`, inWindow: false };
}

/** The most relevant active physical group right now (for "What is JE Dunn doing?" and focus). */
export function dominantGroup(scenario: ScenarioId, snap: Snapshot): GroupId | null {
  const tasks = TASKS[scenario];
  let best: { g: GroupId; score: number } | null = null;
  snap.tasks.forEach((t, i) => {
    const task = tasks[i];
    if (!t.started || t.simulated >= 1 || !task.groupIds.length) return;
    const score = 1 - Math.abs(0.5 - t.simulated);
    if (!best || score > best.score) best = { g: task.groupIds[0], score };
  });
  return (best as { g: GroupId } | null)?.g ?? null;
}

export function phaseNote(group: GroupId | null, snap: Snapshot) {
  const done = snap.groups.commissioning >= 1;
  if (done) return PHASE_NOTES[PHASE_NOTES.length - 1];
  if (!group) return PHASE_NOTES[0];
  return PHASE_NOTES.find((n) => n.groups.includes(group)) ?? PHASE_NOTES[0];
}
