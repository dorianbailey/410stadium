import { describe, expect, it } from 'vitest';
import { climate, distributeSnow, generateWeather, monthlySnowTotals } from '../domain/weather';
import { rngFor } from '../domain/rng';
import { daysInMonth, isLeapYear, monthIndexToYM, eachDay } from '../domain/calendar';

describe('climate normals (single data source)', () => {
  it('matches the NWS Erie 1991–2020 values required by the brief', () => {
    const snow = Object.fromEntries(climate.monthly.map((m) => [m.name, m.snowIn]));
    expect(snow.January).toBe(31.8);
    expect(snow.February).toBe(19.4);
    expect(snow.March).toBe(14.5);
    expect(snow.April).toBe(2.6);
    expect(snow.October).toBe(0.1);
    expect(snow.November).toBe(9.6);
    expect(snow.December).toBe(26.3);
    expect(climate.annualSnowfall).toBe(104.3);
    const sum = Math.round(climate.monthly.reduce((a, m) => a + m.snowIn, 0) * 10) / 10;
    expect(sum).toBe(104.3);
    expect(climate.monthly[0].highF).toBe(35.2);
    expect(climate.monthly[0].lowF).toBe(21.3);
  });
});

describe('synthetic weather generator', () => {
  it('is deterministic for the same mode + seed', () => {
    const a = generateWeather('2027-01-01', '2028-12-31', 'normal', 123);
    const b = generateWeather('2027-01-01', '2028-12-31', 'normal', 123);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it('normal mode: every month sums to the climate normal within rounding', () => {
    const days = generateWeather('2027-01-01', '2030-12-31', 'normal', 7);
    const totals = monthlySnowTotals(days);
    for (const [ym, total] of totals) {
      const m = Number(ym.slice(5, 7));
      expect(Math.abs(total - climate.monthly[m - 1].snowIn)).toBeLessThanOrEqual(0.05);
    }
  });
  it('heavy mode adds snow and designated storms; mild mode reduces snow', () => {
    const n = monthlySnowTotals(generateWeather('2028-01-01', '2028-01-31', 'normal', 5)).get('2028-01')!;
    const h = generateWeather('2028-01-01', '2028-01-31', 'heavy', 5);
    const m = monthlySnowTotals(generateWeather('2028-01-01', '2028-01-31', 'mild', 5)).get('2028-01')!;
    expect(monthlySnowTotals(h).get('2028-01')).toBeCloseTo(n * 1.5, 1);
    expect(m).toBeCloseTo(n * 0.5, 1);
    expect(h.some((d) => d.storm)).toBe(true);
  });
  it('snow depth is tracked separately and never equals cumulative snowfall', () => {
    const days = generateWeather('2027-11-01', '2028-03-31', 'normal', 9);
    const cumulative = days.reduce((a, d) => a + d.snowfallIn, 0);
    const maxDepth = Math.max(...days.map((d) => d.snowDepthIn));
    expect(maxDepth).toBeLessThan(cumulative / 3);
    expect(days.every((d) => d.snowDepthIn >= 0)).toBe(true);
  });
  it('no snowfall on warm days and no summer snow', () => {
    const days = generateWeather('2027-01-01', '2030-12-31', 'heavy', 11);
    for (const d of days) {
      if (d.snowfallIn > 0) expect(d.tMeanF).toBeLessThanOrEqual(34);
      const m = Number(d.date.slice(5, 7));
      if (m >= 5 && m <= 9) expect(d.snowfallIn).toBe(0);
    }
  });
  it('distributeSnow sums exactly to target', () => {
    for (const target of [31.8, 19.4, 14.5, 2.6, 0.1, 9.6, 26.3]) {
      const { snow } = distributeSnow(target, 31, rngFor('t' + target), false);
      expect(Math.round(snow.reduce((a, b) => a + b, 0) * 10) / 10).toBeCloseTo(target, 5);
    }
  });
});

describe('calendar', () => {
  it('48 month indices map to Jan 2027 – Dec 2030 including leap Feb 2028', () => {
    expect(monthIndexToYM(0)).toEqual({ year: 2027, month: 1 });
    expect(monthIndexToYM(47)).toEqual({ year: 2030, month: 12 });
    expect(isLeapYear(2028)).toBe(true);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(eachDay('2028-02-27', '2028-03-01')).toEqual(['2028-02-27', '2028-02-28', '2028-02-29', '2028-03-01']);
  });
});
