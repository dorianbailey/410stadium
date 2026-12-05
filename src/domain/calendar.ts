// UTC calendar-day helpers. All dates are ISO "YYYY-MM-DD" strings interpreted as UTC days,
// so daylight-saving changes and the viewer's locale cannot shift a day.

export const TIMELINE_START = { year: 2027, month: 1 };
export const TIMELINE_MONTHS = 48; // Jan 2027 – Dec 2030 inclusive
export const MS_DAY = 86_400_000;

export function toDayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / MS_DAY);
}

export function fromDayNumber(n: number): string {
  const dt = new Date(n * MS_DAY);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isoParts(iso: string): { year: number; month: number; day: number } {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** 0 = Sunday … 6 = Saturday, computed in UTC. */
export function weekday(iso: string): number {
  return new Date(toDayNumber(iso) * MS_DAY).getUTCDay();
}

/** Five-day workweek assumption (Mon–Fri). Holidays are not modeled. */
export function isWorkday(iso: string): boolean {
  const w = weekday(iso);
  return w >= 1 && w <= 5;
}

export function monthIndexToYM(index: number): { year: number; month: number } {
  const i = Math.max(0, Math.min(TIMELINE_MONTHS - 1, Math.floor(index)));
  const total = TIMELINE_START.month - 1 + i;
  return { year: TIMELINE_START.year + Math.floor(total / 12), month: (total % 12) + 1 };
}

export function ymToMonthIndex(year: number, month: number): number {
  return (year - TIMELINE_START.year) * 12 + (month - TIMELINE_START.month);
}

export function monthStart(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}-01`;
}

export function monthEnd(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(daysInMonth(year, month)).padStart(2, '0')}`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function monthName(month: number, short = false): string {
  return (short ? MONTHS_SHORT : MONTHS)[month - 1];
}

export function formatMonthIndex(index: number, short = false): string {
  const { year, month } = monthIndexToYM(index);
  return `${monthName(month, short)} ${year}`;
}

export function formatISO(iso: string, withWeekday = false): string {
  const { year, month, day } = isoParts(iso);
  const s = `${monthName(month, true)} ${day}, ${year}`;
  return withWeekday ? `${WEEKDAYS[weekday(iso)]}, ${s}` : s;
}

export function season(month: number): 'winter' | 'spring' | 'summer' | 'fall' {
  if (month === 12 || month <= 2) return 'winter';
  if (month <= 5) return 'spring';
  if (month <= 8) return 'summer';
  return 'fall';
}

/** Iterate days inclusive. */
export function eachDay(startIso: string, endIso: string): string[] {
  const out: string[] = [];
  for (let n = toDayNumber(startIso); n <= toDayNumber(endIso); n++) out.push(fromDayNumber(n));
  return out;
}
