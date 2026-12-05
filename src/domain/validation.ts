import type { Task } from './types';
import { parseDep } from './tasks';
import { toDayNumber } from './calendar';

export interface DagResult {
  order: string[];
  errors: string[];
}

/** Kahn topological sort; reports missing dependencies and cycles. */
export function checkDag(tasks: Task[]): DagResult {
  const errors: string[] = [];
  const ids = new Set(tasks.map((t) => t.id));
  if (ids.size !== tasks.length) errors.push('Duplicate task IDs');
  const indeg = new Map<string, number>();
  const out = new Map<string, string[]>();
  for (const t of tasks) {
    indeg.set(t.id, 0);
    out.set(t.id, []);
  }
  for (const t of tasks) {
    for (const d of t.dependencies) {
      const { id, threshold } = parseDep(d);
      if (!ids.has(id)) {
        errors.push(`Task ${t.id} depends on missing task ${id}`);
        continue;
      }
      if (!(threshold > 0 && threshold <= 1)) errors.push(`Task ${t.id} has invalid threshold in ${d}`);
      indeg.set(t.id, (indeg.get(t.id) ?? 0) + 1);
      out.get(id)!.push(t.id);
    }
    if (toDayNumber(t.plannedEnd) < toDayNumber(t.plannedStart)) errors.push(`Task ${t.id} ends before it starts`);
    if (t.workUnits <= 0) errors.push(`Task ${t.id} has no work units`);
  }
  const queue = [...tasks.filter((t) => indeg.get(t.id) === 0).map((t) => t.id)];
  const order: string[] = [];
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    for (const n of out.get(id) ?? []) {
      indeg.set(n, (indeg.get(n) ?? 0) - 1);
      if (indeg.get(n) === 0) queue.push(n);
    }
  }
  if (order.length !== tasks.length) errors.push('Dependency cycle detected');
  return { order, errors };
}
