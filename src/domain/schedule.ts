// Deterministic sequencing engine for the proposed 2027–2030 schedule. Planned progress uses a season-aware planning allowance;
// simulated progress uses the synthetic daily weather sample. Nothing is forced to finish on time.

import type { DayWeather, GroupId, MonthSummary, Snapshot, Task, TaskDayStatus, TaskSnapshot, WeatherMode, Sensitivity, Environment } from './types';
import { TASKS, parseDep } from './tasks';
import { checkDag } from './validation';
import { dayStatus, idleStatus } from './activity';
import { generateWeather, WEATHER_SEED } from './weather';
import { daysInMonth, fromDayNumber, isWorkday, monthIndexToYM, toDayNumber, monthStart } from './calendar';

export const SIM_START = '2027-01-01';
export const SIM_END = '2031-12-31'; // includes a one-year extended preview beyond Dec 2030
export const ALL_GROUPS: GroupId[] = [
  'site.existing', 'site.fence', 'site.access', 'site.grading', 'site.utilities',
  'foundation.footings', 'foundation.slab', 'structure.steel', 'structure.risers',
  'envelope.roof', 'envelope.walls', 'mep.rough', 'mep.finish', 'interior.partitions',
  'interior.finishes', 'seating.west', 'seating.east', 'field.base', 'field.turf',
  'technology.scoreboard', 'technology.lighting', 'landscape', 'commissioning',
];

const factorCache = new Map<string, number>();

/**
 * Planning allowance: average daily productivity for a month, sensitivity and environment
 * across 20 synthetic *normal* years generated with a separate planning seed.
 */
export function planningFactor(month: number, env: Environment, sens: Sensitivity): number {
  const key = `${month}|${env}|${sens}`;
  const hit = factorCache.get(key);
  if (hit !== undefined) return hit;
  const days = generateWeather('2001-01-01', '2020-12-31', 'normal', 9001);
  const sums = new Map<string, { s: number; n: number }>();
  for (const w of days) {
    if (!isWorkday(w.date)) continue;
    const m = Number(w.date.slice(5, 7));
    for (const [e, s] of COMBOS) {
      const k = `${m}|${e}|${s}`;
      const v = sums.get(k) ?? { s: 0, n: 0 };
      v.s += dayStatus(w, e, s).multiplier;
      v.n += 1;
      sums.set(k, v);
    }
  }
  for (const [k, v] of sums) factorCache.set(k, Math.max(0.05, v.s / v.n));
  return factorCache.get(key) ?? 1;
}

const COMBOS: [Environment, Sensitivity][] = [];
for (const t of TASKS) {
  if (!COMBOS.some(([e, s]) => e === t.environment && s === t.sensitivity)) COMBOS.push([t.environment, t.sensitivity]);
}

export interface ScheduleResult {
  mode: WeatherMode;
  seed: number;
  tasks: Task[];
  order: string[];
  startDay: number;
  weather: DayWeather[];
  planned: Float32Array[]; // [taskIdx][day]
  simulated: Float32Array[];
  plannedCompletion: string;
  simulatedCompletion: string | null;
  months: MonthSummary[]; // 60 months: Jan 2027 – Dec 2031
}

const resultCache = new Map<string, ScheduleResult>();

export function runSchedule(mode: WeatherMode, seed = WEATHER_SEED): ScheduleResult {
  const key = `${mode}|${seed}`;
  const hit = resultCache.get(key);
  if (hit) return hit;
  const tasks = TASKS;
  const { order, errors } = checkDag(tasks);
  if (errors.length) throw new Error(errors.join('; '));
  const weather = generateWeather(SIM_START, SIM_END, mode, seed);
  const startDay = toDayNumber(SIM_START);
  const nDays = weather.length;
  const idx = new Map(tasks.map((t, i) => [t.id, i]));
  const planned = tasks.map(() => new Float32Array(nDays));
  const simulated = tasks.map(() => new Float32Array(nDays));
  const rates = tasks.map((t) => {
    let allowance = 0;
    for (let n = toDayNumber(t.plannedStart); n <= toDayNumber(t.plannedEnd); n++) {
      const iso = fromDayNumber(n);
      if (isWorkday(iso)) allowance += planningFactor(Number(iso.slice(5, 7)), t.environment, t.sensitivity);
    }
    return allowance; // units of "allowance-days"; progress per day = factor / allowance
  });
  const deps = tasks.map((t) => t.dependencies.map(parseDep).map((d) => ({ i: idx.get(d.id)!, threshold: d.threshold })));
  const ordered = order.map((id) => idx.get(id)!);
  const pStart = tasks.map((t) => toDayNumber(t.plannedStart) - startDay);
  const pEnd = tasks.map((t) => toDayNumber(t.plannedEnd) - startDay);

  for (let d = 0; d < nDays; d++) {
    const w = weather[d];
    const work = isWorkday(w.date);
    const month = Number(w.date.slice(5, 7));
    for (const i of ordered) {
      const t = tasks[i];
      const prevP = d > 0 ? planned[i][d - 1] : 0;
      const prevS = d > 0 ? simulated[i][d - 1] : 0;
      let p = prevP;
      if (work && d >= pStart[i] && d <= pEnd[i]) p = Math.min(1, prevP + planningFactor(month, t.environment, t.sensitivity) / rates[i]);
      if (d >= pEnd[i]) p = 1;
      planned[i][d] = p;
      let s = prevS;
      if (work && d >= pStart[i] && prevS < 1) {
        // Dependencies evaluated on the previous day's end-of-day state (deterministic, order-free).
        const ready = deps[i].every(({ i: j, threshold }) => (d > 0 ? simulated[j][d - 1] : 0) >= threshold - 1e-6);
        if (ready) s = Math.min(1, prevS + dayStatus(w, t.environment, t.sensitivity).multiplier / rates[i]);
      }
      simulated[i][d] = s >= 0.9995 ? 1 : s;
    }
  }

  const completionOf = (arr: Float32Array[]) => {
    for (let d = 0; d < nDays; d++) if (arr.every((a) => a[d] >= 1)) return weather[d].date;
    return null;
  };

  const result: ScheduleResult = {
    mode,
    seed,
    tasks,
    order,
    startDay,
    weather,
    planned,
    simulated,
    plannedCompletion: completionOf(planned) ?? tasks[tasks.length - 1].plannedEnd,
    simulatedCompletion: completionOf(simulated),
    months: [],
  };
  result.months = buildMonths(result);
  resultCache.set(key, result);
  return result;
}

function exteriorHeldOnDay(r: ScheduleResult, d: number): boolean {
  return r.tasks.some((t, i) => {
    if (t.environment !== 'outdoor') return false;
    const s = r.simulated[i][d];
    const started = d > 0 ? r.simulated[i][d - 1] > 0 || s > 0 : s > 0;
    const active = started && (d > 0 ? r.simulated[i][d - 1] : 0) < 1 && d + r.startDay >= toDayNumber(t.plannedStart);
    return active && dayStatus(r.weather[d], t.environment, t.sensitivity).state === 'held';
  });
}

function buildMonths(r: ScheduleResult): MonthSummary[] {
  const out: MonthSummary[] = [];
  for (let mi = 0; mi < 60; mi++) {
    const total = mi;
    const year = 2027 + Math.floor(total / 12);
    const month = (total % 12) + 1;
    const first = toDayNumber(monthStart(year, month)) - r.startDay;
    const dim = daysInMonth(year, month);
    let snow = 0;
    let maxDepth = 0;
    let stormDays = 0;
    let held = 0;
    let best = -1;
    let bestSnow = 0;
    let nearest15 = -1;
    let nearestDist = 99;
    let wettest = -1;
    let wettestRain = 0;
    for (let k = 0; k < dim; k++) {
      const d = first + k;
      const w = r.weather[d];
      snow += w.snowfallIn;
      maxDepth = Math.max(maxDepth, w.snowDepthIn);
      if (w.storm) stormDays++;
      if (!isWorkday(w.date)) continue;
      if (exteriorHeldOnDay(r, d)) held++;
      if (w.snowfallIn > bestSnow) {
        bestSnow = w.snowfallIn;
        best = d;
      }
      if (w.rainIn > wettestRain) {
        wettestRain = w.rainIn;
        wettest = d;
      }
      // Representative day: nearest the 15th, preferring a dry day.
      const dist = Math.abs(k + 1 - 15) + (w.rainIn >= 0.05 ? 6 : 0);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest15 = d;
      }
    }
    // Snowy months feature their biggest snow day; April/May feature a wet day (soft ground).
    const springRain = (month === 4 || month === 5) && wettestRain >= 0.3 ? wettest : -1;
    const featured = bestSnow >= 1 ? best : springRain >= 0 ? springRain : nearest15;
    out.push({
      monthIndex: mi,
      year,
      month,
      snowfallIn: Math.round(snow * 10) / 10,
      maxDepthIn: Math.round(maxDepth * 10) / 10,
      stormDays,
      heldWorkdays: held,
      featuredDate: r.weather[featured].date,
    });
  }
  return out;
}

function taskStatus(r: ScheduleResult, i: number, d: number): { status: TaskDayStatus; started: boolean; done: boolean } {
  const t = r.tasks[i];
  const s = r.simulated[i][d];
  const prev = d > 0 ? r.simulated[i][d - 1] : 0;
  const done = s >= 1 && prev >= 1;
  const reachedStart = d + r.startDay >= toDayNumber(t.plannedStart);
  const started = s > 0;
  if (!isWorkday(r.weather[d].date)) return { status: idleStatus, started, done };
  if (!reachedStart || done) return { status: { multiplier: 0, state: 'idle', reason: done ? 'Complete' : 'Not started' }, started, done };
  if (s === prev && prev < 1) {
    const st = dayStatus(r.weather[d], t.environment, t.sensitivity);
    if (st.state === 'held') return { status: st, started, done };
    return { status: { multiplier: 0, state: 'idle', reason: 'Waiting on predecessor work' }, started, done };
  }
  return { status: dayStatus(r.weather[d], t.environment, t.sensitivity), started, done };
}

export function snapshotForDay(r: ScheduleResult, iso: string, monthIndex: number): Snapshot {
  const d = Math.max(0, Math.min(r.weather.length - 1, toDayNumber(iso) - r.startDay));
  const tasks: TaskSnapshot[] = r.tasks.map((t, i) => {
    const st = taskStatus(r, i, d);
    return { id: t.id, planned: r.planned[i][d], simulated: r.simulated[i][d], status: st.status, started: st.started, done: st.done };
  });
  const groups = Object.fromEntries(ALL_GROUPS.map((g) => [g, 0])) as Record<GroupId, number>;
  const weights = Object.fromEntries(ALL_GROUPS.map((g) => [g, 0])) as Record<GroupId, number>;
  r.tasks.forEach((t, i) => {
    for (const g of t.groupIds) {
      groups[g] += r.simulated[i][d] * t.workUnits;
      weights[g] += t.workUnits;
    }
  });
  for (const g of ALL_GROUPS) groups[g] = weights[g] ? groups[g] / weights[g] : 0;
  const totalUnits = r.tasks.reduce((a, t) => a + t.workUnits, 0);
  const plannedPercent = (100 * r.tasks.reduce((a, t, i) => a + r.planned[i][d] * t.workUnits, 0)) / totalUnits;
  const simulatedPercent = (100 * r.tasks.reduce((a, t, i) => a + r.simulated[i][d] * t.workUnits, 0)) / totalUnits;
  return {
    date: r.weather[d].date,
    monthIndex,
    weather: r.weather[d],
    tasks,
    groups,
    plannedPercent,
    simulatedPercent,
    heldCount: tasks.filter((t) => t.status.state === 'held').length,
    modifiedCount: tasks.filter((t) => t.status.state === 'modified').length,
  };
}

export function snapshotForMonth(r: ScheduleResult, monthIndex: number): Snapshot {
  const m = r.months[Math.max(0, Math.min(r.months.length - 1, monthIndex))];
  return snapshotForDay(r, m.featuredDate, monthIndex);
}

/** First simulated day a task reaches 100 %, or null if it is still open at the end of the preview. */
export function simulatedFinish(r: ScheduleResult, id: string): string | null {
  const i = r.tasks.findIndex((t) => t.id === id);
  const d = i < 0 ? -1 : r.simulated[i].findIndex((v) => v >= 1);
  return d >= 0 ? r.weather[d].date : null;
}

/** First simulated day a task makes progress, or null. */
export function simulatedStart(r: ScheduleResult, id: string): string | null {
  const i = r.tasks.findIndex((t) => t.id === id);
  const d = i < 0 ? -1 : r.simulated[i].findIndex((v) => v > 0);
  return d >= 0 ? r.weather[d].date : null;
}

/** Calendar position of a month index within the 48-month window (0..1). */
export function calendarElapsed(monthIndex: number): number {
  return (monthIndex + 1) / 48;
}

export function monthLabelFromIndex(i: number): string {
  const { year, month } = monthIndexToYM(Math.min(47, i));
  return `${year}-${String(month).padStart(2, '0')}`;
}
