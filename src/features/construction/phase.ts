import timeline from '../../data/timeline.json';
import { monthIndexToYM, ymToMonthIndex } from '../../domain/calendar';
import type { GroupId, Snapshot } from '../../domain/types';
import { PHASE_NOTES } from '../../data/content';
import { TASKS } from '../../domain/tasks';

export interface PhaseInfo {
  label: string;
  visual?: string;
  work: string;
  range: string;
  /** The final proposal's scope statement for this calendar year. */
  yearScope: string;
  year: number;
}

const ym = (s: string) => {
  const [y, m] = s.split('-').map(Number);
  return ymToMonthIndex(y, m);
};

export const SCHEDULE = timeline.schedule;

export function yearScope(year: number): string {
  return SCHEDULE.years.find((y) => y.year === year)?.scope ?? '';
}

export function phaseFor(monthIndex: number): PhaseInfo {
  const q = SCHEDULE.quarters.find((q) => monthIndex >= ym(q.start) && monthIndex <= ym(q.end)) ?? SCHEDULE.quarters[SCHEDULE.quarters.length - 1];
  const { year } = monthIndexToYM(monthIndex);
  return { label: q.label, visual: q.visual, work: q.work, range: `${q.start} → ${q.end}`, yearScope: yearScope(year), year };
}

/** The most relevant active physical group right now (for "What is JE Dunn doing?" and focus). */
export function dominantGroup(snap: Snapshot): GroupId | null {
  let best: { g: GroupId; score: number } | null = null;
  snap.tasks.forEach((t, i) => {
    const task = TASKS[i];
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
