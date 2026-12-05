// Deterministic synthetic daily weather for illustration only.
// Inputs: NWS Erie 1991–2020 monthly normals from data/climate.json (single source).
// Output: synthetic days. These are NOT forecasts, NOT observations and NOT calibrated meteorology.

import climateData from '../data/climate.json';
import type { ClimateMonth, DayWeather, WeatherMode } from './types';
import { daysInMonth, fromDayNumber, toDayNumber } from './calendar';
import { gaussian, rngFor } from './rng';

export const climate = climateData as {
  source: string;
  station: string;
  period: string;
  annualSnowfall: number;
  monthly: ClimateMonth[];
  notice: string;
};

export const WEATHER_SEED = 410;

/** Demo-only visualization multipliers (chosen assumptions, not probabilities). */
export const SNOW_MULTIPLIER: Record<WeatherMode, number> = { normal: 1, mild: 0.5, heavy: 1.5 };
/** Winter-month (Nov–Mar) temperature offsets in °F, demo-only. */
export const TEMP_OFFSET_F: Record<WeatherMode, number> = { normal: 0, mild: 3, heavy: -3 };

/** Short labels for compact controls. */
export const WEATHER_MODE_SHORT: Record<WeatherMode, string> = { normal: 'Normal', heavy: 'Heavy snow', mild: 'Mild' };

export const WEATHER_MODE_LABEL: Record<WeatherMode, string> = {
  normal: 'Normal (illustrative)',
  heavy: 'Heavy lake-effect stress test',
  mild: 'Mild winter',
};

export function climateMonth(month: number): ClimateMonth {
  return climate.monthly[month - 1];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Smoothly interpolate a monthly normal to a given day using mid-month anchors. */
function interpNormal(year: number, month: number, day: number, key: 'meanF' | 'highF' | 'lowF'): number {
  const dim = daysInMonth(year, month);
  const mid = (dim + 1) / 2;
  const cur = climateMonth(month)[key];
  if (day === mid) return cur;
  const otherMonth = day < mid ? (month === 1 ? 12 : month - 1) : month === 12 ? 1 : month + 1;
  const other = climateMonth(otherMonth)[key];
  const otherDim = daysInMonth(year, otherMonth);
  const span = day < mid ? mid + (otherDim - (otherDim + 1) / 2) : dim - mid + (otherDim + 1) / 2;
  const t = Math.abs(day - mid) / span;
  return cur + (other - cur) * t;
}

interface MonthPlan {
  snow: number[]; // per day snowfall in
  storm: boolean[];
  rain: number[];
}

/** Distribute a month's snowfall into clustered synthetic events whose sum equals the target (to 0.1 in). */
export function distributeSnow(target: number, days: number, r: () => number, severe: boolean): { snow: number[]; storm: boolean[] } {
  const snow = new Array<number>(days).fill(0);
  const storm = new Array<boolean>(days).fill(false);
  if (target <= 0) return { snow, storm };
  const nDays = Math.max(1, Math.min(days - 2, Math.round(target / 1.8)));
  const weights = new Array<number>(days).fill(0);
  let chosen = 0;
  let guard = 0;
  let severeRemaining = 0;
  if (severe && nDays >= 3) {
    // One designated multi-day lake-effect event carrying ~45 % of the month.
    const start = 3 + Math.floor(r() * (days - 8));
    for (let k = 0; k < 3; k++) {
      storm[start + k] = true;
      chosen++;
    }
    severeRemaining = 0.45 * target;
  }
  while (chosen < nDays && guard++ < 500) {
    const start = Math.floor(r() * days);
    const len = 1 + Math.floor(r() * 3);
    for (let k = 0; k < len && chosen < nDays; k++) {
      const d = start + k;
      if (d >= days || weights[d] > 0 || storm[d]) continue;
      weights[d] = -Math.log(Math.max(1e-6, r())) * (k === 1 ? 1.5 : 1);
      chosen++;
    }
  }
  const remaining = target - severeRemaining;
  const wsum = weights.reduce((a, b) => a + b, 0) || 1;
  for (let d = 0; d < days; d++) if (weights[d] > 0) snow[d] = round1((weights[d] / wsum) * remaining);
  if (severeRemaining > 0) {
    const stormDays = storm.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
    const parts = [0.3, 0.45, 0.25];
    stormDays.forEach((d, k) => (snow[d] = round1(severeRemaining * parts[k])));
  }
  // Fix rounding so the month sums to the target exactly (to one decimal).
  const sum = round1(snow.reduce((a, b) => a + b, 0));
  const residual = round1(target - sum);
  if (residual !== 0) {
    let maxI = 0;
    for (let d = 1; d < days; d++) if (snow[d] > snow[maxI]) maxI = d;
    snow[maxI] = round1(Math.max(0, snow[maxI] + residual));
  }
  for (let d = 0; d < days; d++) if (snow[d] >= 6) storm[d] = true;
  return { snow, storm };
}

function planMonth(year: number, month: number, mode: WeatherMode, seed: number): MonthPlan {
  const days = daysInMonth(year, month);
  const r = rngFor(`${seed}|${mode}|${year}-${month}|snow`);
  const c = climateMonth(month);
  const target = round1(c.snowIn * SNOW_MULTIPLIER[mode]);
  const severe = mode === 'heavy' && (month === 1 || month === 2);
  const { snow, storm } = distributeSnow(target, days, r, severe);
  // Liquid precipitation not falling as snow (10:1 snow-water assumption on the normal values).
  const liquid = Math.max(0, c.precipIn - c.snowIn / 10);
  const rain = new Array<number>(days).fill(0);
  const rr = rngFor(`${seed}|${mode}|${year}-${month}|rain`);
  const nRain = Math.max(0, Math.min(days - 4, Math.round(liquid / 0.32)));
  let placed = 0;
  let guard = 0;
  const w = new Array<number>(days).fill(0);
  while (placed < nRain && guard++ < 400) {
    const d = Math.floor(rr() * days);
    if (w[d] > 0 || snow[d] > 0) continue;
    w[d] = -Math.log(Math.max(1e-6, rr()));
    placed++;
  }
  const ws = w.reduce((a, b) => a + b, 0) || 1;
  for (let d = 0; d < days; d++) if (w[d] > 0) rain[d] = Math.round((w[d] / ws) * liquid * 100) / 100;
  return { snow, storm, rain };
}

const cache = new Map<string, DayWeather[]>();

/**
 * Synthetic weather for every day in [startIso, endIso]. A two-month spin-up before start
 * builds plausible initial snow depth. Keyed by weather mode + date + seed.
 */
export function generateWeather(startIso: string, endIso: string, mode: WeatherMode, seed = WEATHER_SEED): DayWeather[] {
  const key = `${startIso}|${endIso}|${mode}|${seed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const startN = toDayNumber(startIso);
  const endN = toDayNumber(endIso);
  const spinN = startN - 75;
  const tr = rngFor(`${seed}|${mode}|temperature`);
  let anomaly = 0;
  let depth = 0;
  let prevRain = 0;
  let plan: MonthPlan | null = null;
  let planKey = '';
  const out: DayWeather[] = [];
  for (let n = spinN; n <= endN; n++) {
    const iso = fromDayNumber(n);
    const [y, m, d] = iso.split('-').map(Number);
    if (planKey !== `${y}-${m}`) {
      plan = planMonth(y, m, mode, seed);
      planKey = `${y}-${m}`;
    }
    const winter = m >= 11 || m <= 3;
    const sigma = winter ? 5.5 : 4;
    anomaly = 0.7 * anomaly + gaussian(tr) * sigma * 0.71;
    anomaly = Math.max(-16, Math.min(16, anomaly));
    const offset = winter ? TEMP_OFFSET_F[mode] : 0;
    let mean = interpNormal(y, m, d, 'meanF') + anomaly + offset;
    const half = (interpNormal(y, m, d, 'highF') - interpNormal(y, m, d, 'lowF')) / 2;
    const snowfall = plan!.snow[d - 1];
    let rain = plan!.rain[d - 1];
    // Physical plausibility: snow needs cold air; rain on a frigid day becomes freezing drizzle (treated as trace).
    if (snowfall >= 1 && mean > 31) mean = 31 - tr() * 4;
    else if (snowfall > 0 && mean > 34) mean = 33 - tr() * 2;
    if (rain > 0 && mean < 33) rain = Math.round(rain * 0.3 * 100) / 100;
    const tMax = mean + half;
    const tMin = mean - half;
    // Simplistic settling (new snow compacts quickly), melt above freezing and rain-on-snow.
    const melt = depth > 0 ? Math.max(0, tMax - 32) * 0.12 + rain * 2 : 0;
    const before = depth;
    depth = Math.max(0, depth * 0.95 + snowfall * 0.75 - melt);
    const thaw = before > 0.5 && melt > 0.4;
    if (n >= startN) {
      out.push({
        date: iso,
        tMaxF: Math.round(tMax),
        tMinF: Math.round(tMin),
        tMeanF: Math.round(mean),
        snowfallIn: snowfall,
        rainIn: rain,
        snowDepthIn: round1(depth),
        groundWet: rain >= 0.15 || prevRain >= 0.3 || thaw,
        storm: plan!.storm[d - 1],
      });
    }
    prevRain = rain;
  }
  cache.set(key, out);
  return out;
}

export function monthlySnowTotals(days: DayWeather[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const w of days) {
    const k = w.date.slice(0, 7);
    totals.set(k, round1((totals.get(k) ?? 0) + w.snowfallIn));
  }
  return totals;
}

export type Condition = 'heavy-snow' | 'snow' | 'freezing' | 'wet' | 'rain' | 'dry' | 'snow-cover';

export function dayCondition(w: DayWeather): Condition {
  if (w.snowfallIn >= 6) return 'heavy-snow';
  if (w.snowfallIn > 0) return 'snow';
  if (w.rainIn >= 0.1) return 'rain';
  if (w.tMaxF <= 32) return 'freezing';
  if (w.snowDepthIn >= 1) return 'snow-cover';
  if (w.groundWet) return 'wet';
  return 'dry';
}

export const CONDITION_LABEL: Record<Condition, string> = {
  'heavy-snow': 'Heavy lake-effect snow, poor visibility',
  snow: 'Snow showers',
  freezing: 'Freezing, dry',
  wet: 'Wet / thawing ground',
  rain: 'Rain',
  dry: 'Suitable dry conditions',
  'snow-cover': 'Snow on the ground',
};
