import { describe, expect, it } from 'vitest';
import { budgetLines, checkBudget, CAP_USD, PROPOSED_USD, RESERVE_USD, HEADROOM_USD, nonContingencyUSD, sumUSD } from '../domain/budget';
import project from '../data/project.json';

describe('budget', () => {
  it('ten categories sum to $43,500,000 with integer USD', () => {
    expect(budgetLines).toHaveLength(10);
    expect(budgetLines.every((l) => Number.isInteger(l.usd))).toBe(true);
    expect(sumUSD(budgetLines)).toBe(43_500_000);
    expect(PROPOSED_USD).toBe(43_500_000);
  });
  it('reserve included exactly once; non-contingency $40M; headroom $1.5M under $45M cap', () => {
    const c = checkBudget();
    expect(c.errors).toEqual([]);
    expect(budgetLines.filter((l) => l.id === 'reserve')).toHaveLength(1);
    expect(RESERVE_USD).toBe(3_500_000);
    expect(nonContingencyUSD()).toBe(40_000_000);
    expect(CAP_USD).toBe(45_000_000);
    expect(HEADROOM_USD).toBe(1_500_000);
    expect(CAP_USD - sumUSD(budgetLines)).toBe(HEADROOM_USD);
  });
  it('labels reserve shares with correct denominators', () => {
    const c = checkBudget();
    expect(c.reserveShareOfTotal).toBe('8.046');
    expect(c.reserveShareOfNonContingency).toBe('8.75');
    expect(c.headroomShareOfCap).toBe('3.333');
  });
  it('has no stale $75M figure, no $5M contingency and no permit line', () => {
    const json = JSON.stringify(project);
    expect(json).not.toMatch(/75000000|75,000,000/);
    expect(project.contingencyUSD).not.toBe(5_000_000);
    expect(budgetLines.some((l) => /permit/i.test(l.label))).toBe(false);
  });
  it('flags a tampered budget', () => {
    const bad = budgetLines.map((l) => (l.id === 'site' ? { ...l, usd: l.usd + 1 } : l));
    expect(checkBudget(bad).errors.length).toBeGreaterThan(0);
  });
});
