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

// Final proposal (2027–2030 edition): one schedule, these terms, this site.
const sched = timeline.schedule;
check(Object.keys(timeline).join() === 'schedule', 'timeline must contain only the proposed schedule');
check(sched.quarters.length === 16, '16 quarters required');
check(sched.start === '2027-01' && sched.end === '2030-12', 'schedule window must be Jan 2027 – Dec 2030');
check(sched.years.map((y) => y.year).join() === '2027,2028,2029,2030', 'one scope statement per year 2027–2030');
check(sched.targetOpening === 'Fall 2030' && project.contract.targetOpening === 'Fall 2030', 'target opening Fall 2030');
check(project.contract.projectPeriod === 'January 2027 through December 2030', 'project period');
check(project.contract.payment === 'Full payment due upon signing', 'payment terms');
check(project.contract.price === 'Fixed proposed price of $43,500,000', 'contract price');
check(/northwestern side of campus, south of the Bayfront Connector and north of the existing track and field facility/.test(project.site.location), 'site location');
check(!('construction' in project.contract) && !('baseline' in project.schedule), 'superseded schedule fields present');
check(tour.stops.length === 15, '15 tour stops required');
for (const s of tour.stops) check(project.budget.some((b) => b.id === s.budgetId), `stop ${s.id} budget id`);
check(new Set(sources.map((s) => s.id)).size === sources.length, 'duplicate source ids');
for (const s of sources) check(/^https:\/\//.test(s.url), `source ${s.id} must be https`);

// No superseded schedule wording anywhere in the site source or docs.
import { readdirSync, statSync } from 'node:fs';
const STALE = /Fall 2029|proposal-baseline|concept-four-year|written proposal baseline|illustrative alternative|alternate conceptual|scenario=baseline|scenario=concept/i;
const root = new URL('../', import.meta.url);
const walk = (dir) => readdirSync(new URL(dir, root)).flatMap((f) => {
  const rel = `${dir}${f}`;
  return statSync(new URL(rel, root)).isDirectory() ? walk(`${rel}/`) : [rel];
});
const scanned = [...walk('src/'), 'index.html', 'README.md', ...walk('docs/')].filter((f) => /\.(ts|tsx|json|md|html|css)$/.test(f));
for (const f of scanned) {
  const text = readFileSync(new URL(f, root), 'utf8');
  const m = text.match(STALE);
  if (m) errors.push(`stale schedule wording "${m[0]}" in ${f}`);
}

if (errors.length) {
  console.error('Data validation failed:\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log(`Proposal consistency OK: Jan 2027 – Dec 2030, Fall 2030 opening, northwestern Behrend Fields; ${scanned.length} files scanned for superseded wording.`);
console.log(`Data OK: $${total.toLocaleString()} total, ${project.seats.modelAssumption} positions, ${climate.annualSnowfall} in annual snow, ${tour.stops.length} stops, ${sources.length} sources.`);
