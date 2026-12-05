import project from '../data/project.json';
import type { BudgetId } from './types';

export interface BudgetLine {
  id: BudgetId;
  label: string;
  usd: number;
}

export const budgetLines: BudgetLine[] = project.budget as BudgetLine[];
export const CAP_USD: number = project.budgetMaximumUSD;
export const PROPOSED_USD: number = project.budgetProposedUSD;
export const RESERVE_USD: number = project.contingencyUSD;
export const HEADROOM_USD: number = project.budgetHeadroomUSD;

/** Integer-only money math: all values are whole US dollars. */
export function sumUSD(lines: BudgetLine[]): number {
  return lines.reduce((acc, l) => {
    if (!Number.isInteger(l.usd)) throw new Error(`Non-integer USD in ${l.id}`);
    return acc + l.usd;
  }, 0);
}

export function nonContingencyUSD(lines: BudgetLine[] = budgetLines): number {
  return sumUSD(lines.filter((l) => l.id !== 'reserve'));
}

/** Percent with one decimal place, computed from integers. */
export function pct(part: number, whole: number, decimals = 1): string {
  const f = 10 ** decimals;
  return (Math.round((part * 100 * f) / whole) / f).toFixed(decimals);
}

export function formatUSD(n: number): string {
  return '$' + n.toLocaleString('en-US');
}

export function formatMillions(n: number): string {
  const m = n / 1_000_000;
  return '$' + (Number.isInteger(m) ? m.toFixed(0) : m.toFixed(1)) + 'M';
}

export interface BudgetCheck {
  total: number;
  nonContingency: number;
  reserve: number;
  headroom: number;
  reserveShareOfTotal: string;
  reserveShareOfNonContingency: string;
  headroomShareOfCap: string;
  errors: string[];
}

export function checkBudget(lines: BudgetLine[] = budgetLines): BudgetCheck {
  const errors: string[] = [];
  const total = sumUSD(lines);
  const reserveLines = lines.filter((l) => l.id === 'reserve');
  if (reserveLines.length !== 1) errors.push('Contingency reserve must appear exactly once.');
  const reserve = reserveLines[0]?.usd ?? 0;
  const nonContingency = total - reserve;
  if (total !== PROPOSED_USD) errors.push(`Line items total ${total}, expected ${PROPOSED_USD}.`);
  if (reserve !== RESERVE_USD) errors.push(`Reserve ${reserve}, expected ${RESERVE_USD}.`);
  if (CAP_USD - total !== HEADROOM_USD) errors.push(`Headroom ${CAP_USD - total}, expected ${HEADROOM_USD}.`);
  if (nonContingency !== 40_000_000) errors.push(`Non-contingency ${nonContingency}, expected 40000000.`);
  if (lines.some((l) => /permit/i.test(l.label))) errors.push('Permit line items are not allowed (permits assumed acquired).');
  if (lines.length !== 10) errors.push(`Expected 10 budget categories, found ${lines.length}.`);
  return {
    total,
    nonContingency,
    reserve,
    headroom: CAP_USD - total,
    reserveShareOfTotal: pct(reserve, total, 3),
    reserveShareOfNonContingency: pct(reserve, nonContingency, 2),
    headroomShareOfCap: pct(CAP_USD - total, CAP_USD, 3),
    errors,
  };
}

/** Plain-language cost drivers for each category (qualitative, no invented quantities). */
export const budgetDrivers: Record<BudgetId, string> = {
  site: 'Clearing within the work limits, cut/fill to a level pad, erosion control, storm drainage and utility connections.',
  structure: 'Footings, foundation walls, slabs, structural steel and the precast riser structure that carries both grandstands and the press box.',
  seating: 'Seat modules for 4,000 illustrative positions, aisles, railings, cross-aisles and the public concourse beneath the stands.',
  athletics: 'Synthetic field set up for football (goalposts, lettered end zones) with soccer lines and portable goals, drainage base, team benches, home and visitor locker rooms, team corridor and athletic training/equipment rooms.',
  mep: 'Electrical service and distribution, heating/ventilation, plumbing for restrooms, locker rooms and concessions, and the facility operations room.',
  technology: 'Field lighting, scoreboard, press-box power/data and broadcast positions, PA and stadium network provisions.',
  accessibility: 'Step-free routes and ramps, accessible platforms with wheelchair and companion positions, accessible restrooms, wayfinding and life-safety provisions.',
  finishes: 'Durable interior finishes, concession counters, signage, the Behrend athletics recognition wall and project wordmark signage.',
  management: 'Preconstruction, design coordination, VDC model coordination, engineering, quality program and project management.',
  reserve: 'Included contingency held for unknowns (for example, subsurface conditions or weather protection) — already inside the $43.5M, not added on top.',
};
