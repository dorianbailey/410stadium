// Cross-checks the scene manifest against the group list, task network and tour stops in source.
import { readFileSync } from 'node:fs';

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const manifest = JSON.parse(src('data/scene-manifest.json'));
const tour = JSON.parse(src('data/tour.json'));
const schedule = src('domain/schedule.ts');
const tasks = src('domain/tasks.ts');
const errors = [];

const groupBlock = schedule.slice(schedule.indexOf('ALL_GROUPS'), schedule.indexOf('];', schedule.indexOf('ALL_GROUPS')));
const groups = [...groupBlock.matchAll(/'([a-z.]+)'/g)].map((m) => m[1]);
const taskIds = new Set([...tasks.matchAll(/\{ id: '([A-Za-z]+)'/g)].map((m) => m[1]));
const stopIds = new Set(tour.stops.map((s) => s.id));

if (groups.length !== 23) errors.push(`expected 23 scene groups, found ${groups.length}`);
for (const g of groups) if (!manifest.groups[g]) errors.push(`manifest missing group ${g}`);
for (const [g, v] of Object.entries(manifest.groups)) {
  if (!groups.includes(g)) errors.push(`manifest has unknown group ${g}`);
  for (const t of v.tasks) if (!taskIds.has(t)) errors.push(`group ${g} references unknown task ${t}`);
  for (const s of v.stops) if (!stopIds.has(s)) errors.push(`group ${g} references unknown stop ${s}`);
}
for (const id of stopIds) {
  if (!Object.values(manifest.groups).some((v) => v.stops.includes(id))) errors.push(`stop ${id} not linked to any group`);
}
if (errors.length) {
  console.error('Scene manifest check failed:\n- ' + errors.join('\n- '));
  process.exit(1);
}
console.log(`Scene manifest OK: ${groups.length} groups, ${taskIds.size} tasks, ${stopIds.size} stops.`);
