import { describe, expect, it } from 'vitest';
import { CLOSEOUT_TASK, OPENING_TASK, TASKS, parseDep } from '../domain/tasks';
import { checkDag } from '../domain/validation';
import { runSchedule, simulatedFinish, snapshotForMonth, ALL_GROUPS } from '../domain/schedule';
import { toDayNumber } from '../domain/calendar';
import timeline from '../data/timeline.json';
import project from '../data/project.json';
import type { Task } from '../domain/types';

const PHYSICAL = ALL_GROUPS.filter((g) => g !== 'site.existing');
const task = (id: string) => TASKS.find((t) => t.id === id)!;
const year = (iso: string) => Number(iso.slice(0, 4));

describe('proposed task network (January 2027 – December 2030)', () => {
  it('is acyclic with no missing dependencies', () => {
    expect(checkDag(TASKS).errors).toEqual([]);
  });
  it('detects cycles and missing dependencies', () => {
    const cyc: Task[] = TASKS.map((t) => (t.id === 'precon' ? { ...t, dependencies: ['handover'] } : t));
    expect(checkDag(cyc).errors.join()).toMatch(/cycle/);
    const missing: Task[] = TASKS.map((t) => (t.id === 'precon' ? { ...t, dependencies: ['nope'] } : t));
    expect(checkDag(missing).errors.join()).toMatch(/missing/);
  });
  it('fits the project period and matches the contract terms', () => {
    expect(TASKS[0].plannedStart >= '2027-01-01').toBe(true);
    for (const t of TASKS) expect(t.plannedEnd <= '2030-12-31', t.id).toBe(true);
    expect(project.contract.projectPeriod).toBe('January 2027 through December 2030');
    expect(project.contract.targetOpening).toBe('Fall 2030');
    expect(timeline.schedule.start).toBe('2027-01');
    expect(timeline.schedule.end).toBe('2030-12');
  });
  it('puts each year’s scope from the proposal in that year', () => {
    // 2027: surveying, mobilization, grading, drainage and early foundations
    for (const id of ['precon', 'mobilize', 'grading', 'drainage']) expect(year(task(id).plannedEnd), id).toBe(2027);
    expect(year(task('footings').plannedStart)).toBe(2027);
    // 2028: foundation completion, underground utilities, structural steel and grandstands
    for (const id of ['footings', 'utilities', 'slabs', 'steel', 'risers']) expect(year(task(id).plannedEnd), id).toBe(2028);
    // 2029: enclosure, roofing, building systems and interior construction
    for (const id of ['roof', 'walls', 'mepRough', 'partitions']) {
      expect(year(task(id).plannedStart), id).toBe(2029);
      expect(year(task(id).plannedEnd), id).toBe(2029);
    }
    expect(year(task('finishes').plannedStart)).toBe(2029);
    // 2030: locker rooms, concessions, seating, playing surface, testing and staff training; fall opening; closeout by year-end
    for (const id of ['finishes', 'mepFinish', 'seating', 'fieldBase', 'turf', 'commissioning', 'handover']) expect(year(task(id).plannedEnd), id).toBe(2030);
    expect(task(OPENING_TASK).label).toMatch(/staff training/);
    expect(task(OPENING_TASK).plannedEnd).toBe('2030-09-30');
    expect(task(CLOSEOUT_TASK).plannedEnd <= '2030-12-31').toBe(true);
  });
  it('the plan never starts a task before its prerequisites allow', () => {
    const r = runSchedule('normal');
    const idx = new Map(r.tasks.map((t, i) => [t.id, i]));
    for (const t of r.tasks) {
      const d = toDayNumber(t.plannedStart) - r.startDay;
      for (const dep of t.dependencies.map(parseDep)) {
        expect(r.planned[idx.get(dep.id)!][Math.max(0, d - 1)], `${t.id} ← ${dep.id}`).toBeGreaterThanOrEqual(dep.threshold - 1e-3);
      }
    }
  });
});

describe('sequencing engine', () => {
  const r = runSchedule('normal');
  it('January 2027 shows the existing site with no construction', () => {
    const s = snapshotForMonth(r, 0);
    for (const g of PHYSICAL) expect(s.groups[g]).toBe(0);
  });
  it('phases advance in the expected years', () => {
    const at = (mi: number) => snapshotForMonth(r, mi).groups;
    expect(at(8)['site.grading']).toBeGreaterThan(0.5); // Sep 2027
    expect(at(20)['foundation.slab']).toBe(1); // Sep 2028
    expect(at(20)['structure.steel']).toBeGreaterThan(0);
    expect(at(24)['structure.risers']).toBe(1); // Jan 2029: grandstands done in 2028
    expect(at(32)['envelope.walls']).toBeGreaterThan(0); // Sep 2029
    expect(at(30)['field.turf']).toBe(0);
    expect(at(45)['field.turf']).toBe(1); // Oct 2030
    expect(at(45)['seating.west']).toBe(1);
    expect(at(45).commissioning).toBe(1);
  });
  it('never shows dependent work ahead of its prerequisites', () => {
    for (let mi = 0; mi < 48; mi++) {
      const g = snapshotForMonth(r, mi).groups;
      if (g['envelope.roof'] > 0) expect(g['structure.steel']).toBe(1);
      if (g['seating.west'] > 0) expect(g['structure.risers']).toBe(1);
      if (g['field.turf'] > 0) expect(g['field.base']).toBe(1);
      if (g['interior.finishes'] > 0) expect(g['interior.partitions']).toBeGreaterThan(0.49);
      if (g['structure.risers'] > 0) expect(g['structure.steel']).toBeGreaterThan(0.59);
    }
  });
  it('scrubbing backwards reproduces identical state', () => {
    const forward = Array.from({ length: 48 }, (_, i) => JSON.stringify(snapshotForMonth(r, i)));
    const backward = Array.from({ length: 48 }, (_, i) => JSON.stringify(snapshotForMonth(r, 47 - i))).reverse();
    expect(backward).toEqual(forward);
  });
  it('heavy lake-effect mode holds exterior work and slows outdoor progress vs mild', () => {
    const heavy = runSchedule('heavy');
    const mild = runSchedule('mild');
    const heldHeavy = heavy.months.slice(0, 48).reduce((a, m) => a + m.heldWorkdays, 0);
    const heldMild = mild.months.slice(0, 48).reduce((a, m) => a + m.heldWorkdays, 0);
    expect(heldHeavy).toBeGreaterThan(heldMild);
    // Winter-exposed work (foundations through winter 2027–28, grandstand lifts into December 2028) finishes later.
    for (const id of ['footings', 'risers']) expect(simulatedFinish(heavy, id)! > simulatedFinish(mild, id)!, id).toBe(true);
  });
  it('indoor and offsite work continues during a storm that holds exterior work', () => {
    const heavy = runSchedule('heavy');
    const stormIdx = heavy.weather.findIndex((w) => w.date >= '2028-01-01' && w.storm && w.snowfallIn >= 6);
    expect(stormIdx).toBeGreaterThan(0);
    const fab = heavy.tasks.findIndex((t) => t.id === 'steelfab');
    const day = heavy.weather[stormIdx];
    const wd = new Date(day.date + 'T00:00:00Z').getUTCDay();
    if (wd >= 1 && wd <= 5) expect(heavy.simulated[fab][stormIdx]).toBeGreaterThan(heavy.simulated[fab][stormIdx - 1]);
  });
  it('the Fall 2030 opening and year-end closeout hold in every weather mode; completion is never forced', () => {
    for (const mode of ['mild', 'normal', 'heavy'] as const) {
      const m = runSchedule(mode);
      const ready = simulatedFinish(m, OPENING_TASK)!;
      expect(ready >= '2030-09-01' && ready <= '2030-12-20', `${mode} ready ${ready}`).toBe(true);
      expect(m.simulatedCompletion! <= '2030-12-31', `${mode} closeout`).toBe(true);
    }
    // Progress comes from earned work units: a heavy winter puts simulated work behind plan mid-project.
    const heavy = runSchedule('heavy');
    const behind = Array.from({ length: 48 }, (_, i) => snapshotForMonth(heavy, i)).some((s) => s.plannedPercent - s.simulatedPercent > 1);
    expect(behind).toBe(true);
  });
});
