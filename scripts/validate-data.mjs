// Validates the single-source data files: budget arithmetic (integer USD), seating assumption,
// climate normals and timeline coverage. Exits non-zero on any error.
import { readFileSync } from 'node:fs';

const read = (p) => JSON.parse(readFileSync(new URL(`../src/data/${p}`, import.meta.url), 'utf8'));
const project = read('project.json');
const climate = read('climate.json');
const timeline = read('timeline.json');
const tour = read('tour.json');
const sources = read('sources.json');
const errors = [];
const check = (cond, msg) => cond || errors.push(msg);

const total = project.budget.reduce((a, l) => (check(Number.isInteger(l.usd), `non-integer ${l.id}`), a + l.usd), 0);
check(project.budget.length === 10, 'expected 10 budget categories');
check(total === 43_500_000, `budget total ${total}`);
check(project.budgetProposedUSD === total, 'proposed != total');
check(project.budgetMaximumUSD - total === 1_500_000, 'headroom != 1.5M');
check(project.budget.filter((l) => l.id === 'reserve').length === 1, 'reserve must appear once');
check(project.budget.find((l) => l.id === 'reserve').usd === 3_500_000, 'reserve != 3.5M');
check(total - 3_500_000 === 40_000_000, 'non-contingency != 40M');
check(!project.budget.some((l) => /permit/i.test(l.label)), 'permit line present');
check(!/75000000|75,000,000/.test(JSON.stringify(project)), 'stale $75M value');
check(project.seats.modelAssumption >= project.seats.min && project.seats.modelAssumption <= project.seats.max, 'seat assumption outside range');
check(project.seats.modelAssumption === 2 * 5 * 20 * 20, 'seat assumption != 2×5×20×20');

const snow = climate.monthly.reduce((a, m) => a + m.snowIn, 0);
check(Math.abs(snow - climate.annualSnowfall) < 0.05, `monthly snow ${snow} != annual ${climate.annualSnowfall}`);
const want = { January: 31.8, February: 19.4, March: 14.5, April: 2.6, October: 0.1, November: 9.6, December: 26.3 };
for (const [k, v] of Object.entries(want)) check(climate.monthly.find((m) => m.name === k).snowIn === v, `${k} snow`);

check(timeline.concept.quarters.length === 16, '16 concept quarters required');
check(timeline.concept.start === '2027-01' && timeline.concept.end === '2030-12', 'concept window');
check(timeline.baseline.start === '2029-09' && timeline.baseline.end === '2030-11', 'baseline window');
check(tour.stops.length === 15, '15 tour stops required');
for (const s of tour.stops) check(project.budget.some((b) => b.id === s.budgetId), `stop ${s.id} budget id`);
check(new Set(sources.map((s) => s.id)).size === sources.length, 'duplicate source ids');
for (const s of sources) check(/^https:\/\//.test(s.url), `source ${s.id} must be https`);

if (errors.length) {
  console.error('Data validation failed:\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log(`Data OK: $${total.toLocaleString()} total, ${project.seats.modelAssumption} positions, ${climate.annualSnowfall} in annual snow, ${tour.stops.length} stops, ${sources.length} sources.`);
