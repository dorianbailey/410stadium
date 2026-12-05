import { describe, expect, it } from 'vitest';
import { TASKS } from '../domain/tasks';
import { checkDag } from '../domain/validation';
import { runSchedule, snapshotForMonth, ALL_GROUPS } from '../domain/schedule';
import type { Task } from '../domain/types';

const PHYSICAL = ALL_GROUPS.filter((g) => g !== 'site.existing');

describe('task network', () => {
  it('both scenarios are acyclic with no missing dependencies', () => {
    for (const s of Object.values(TASKS)) expect(checkDag(s).errors).toEqual([]);
  });
  it('detects cycles and missing dependencies', () => {
    const base = TASKS['concept-four-year'];
    const cyc: Task[] = base.map((t) => (t.id === 'precon' ? { ...t, dependencies: ['handover'] } : t));
    expect(checkDag(cyc).errors.join()).toMatch(/cycle/);
    const missing: Task[] = base.map((t) => (t.id === 'precon' ? { ...t, dependencies: ['nope'] } : t));
    expect(checkDag(missing).errors.join()).toMatch(/missing/);
  });
  it('scenarios are genuinely different date sets', () => {
    const a = TASKS['concept-four-year'].find((t) => t.id === 'steel')!;
    const b = TASKS['proposal-baseline'].find((t) => t.id === 'steel')!;
    expect(a.plannedStart).not.toBe(b.plannedStart);
    const physical = TASKS['proposal-baseline'].filter((t) => t.groupIds.length);
    expect(physical.every((t) => t.plannedStart >= '2029-09-01')).toBe(true);
  });
});

describe('sequencing engine', () => {
  const r = runSchedule('concept-four-year', 'normal');
  it('January 2027 shows the existing site with no construction', () => {
    const s = snapshotForMonth(r, 0);
    for (const g of PHYSICAL) expect(s.groups[g]).toBe(0);
  });
  it('phases advance in the expected years', () => {
    const at = (mi: number) => snapshotForMonth(r, mi).groups;
    expect(at(8)['site.grading']).toBeGreaterThan(0.5); // Sep 2027
    expect(at(20)['foundation.slab']).toBeGreaterThan(0); // Sep 2028
    expect(at(20)['structure.steel']).toBeGreaterThan(0);
    expect(at(32)['envelope.walls']).toBeGreaterThan(0); // Sep 2029
    expect(at(30)['field.turf']).toBe(0);
    expect(at(46)['field.turf']).toBe(1); // Nov 2030
    expect(at(46)['seating.west']).toBe(1);
  });
  it('never shows dependent work ahead of its prerequisites', () => {
    for (let mi = 0; mi < 48; mi++) {
      const g = snapshotForMonth(r, mi).groups;
      if (g['envelope.roof'] > 0) expect(g['structure.steel']).toBeGreaterThan(0.84);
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
    const heavy = runSchedule('concept-four-year', 'heavy');
    const mild = runSchedule('concept-four-year', 'mild');
    const heldHeavy = heavy.months.slice(0, 48).reduce((a, m) => a + m.heldWorkdays, 0);
    const heldMild = mild.months.slice(0, 48).reduce((a, m) => a + m.heldWorkdays, 0);
    expect(heldHeavy).toBeGreaterThan(heldMild);
    const i = heavy.tasks.findIndex((t) => t.id === 'drainage');
    const doneHeavy = heavy.simulated[i].findIndex((v) => v >= 1);
    const doneMild = mild.simulated[i].findIndex((v) => v >= 1);
    expect(doneHeavy).toBeGreaterThan(doneMild);
  });
  it('indoor and offsite work continues during a storm that holds exterior work', () => {
    const heavy = runSchedule('concept-four-year', 'heavy');
    const stormIdx = heavy.weather.findIndex((w) => w.date >= '2028-01-01' && w.storm && w.snowfallIn >= 6);
    expect(stormIdx).toBeGreaterThan(0);
    const fab = heavy.tasks.findIndex((t) => t.id === 'steelfab');
    const day = heavy.weather[stormIdx];
    const wd = new Date(day.date + 'T00:00:00Z').getUTCDay();
    if (wd >= 1 && wd <= 5) expect(heavy.simulated[fab][stormIdx]).toBeGreaterThan(heavy.simulated[fab][stormIdx - 1]);
  });
  it('progress percent is weighted earned work units, and completion is never forced', () => {
    const base = runSchedule('proposal-baseline', 'heavy');
    const dec = snapshotForMonth(base, 47);
    expect(dec.plannedPercent).toBeGreaterThan(dec.simulatedPercent);
    expect(base.simulatedCompletion === null || base.simulatedCompletion > base.plannedCompletion).toBe(true);
  });
});
