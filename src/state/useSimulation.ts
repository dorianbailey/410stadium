import { useMemo } from 'react';
import { runSchedule, snapshotForMonth, ALL_GROUPS } from '../domain/schedule';
import { useViewer } from './viewerState';
import type { GroupId, Snapshot } from '../domain/types';
import { monthIndexToYM } from '../domain/calendar';
import type { SceneState } from '../scenes/StadiumModel';

export function useSimulation() {
  const scenario = useViewer((s) => s.scenario);
  const weather = useViewer((s) => s.weather);
  const month = useViewer((s) => s.month);
  const result = useMemo(() => runSchedule(scenario, weather), [scenario, weather]);
  const snapshot = useMemo(() => snapshotForMonth(result, month), [result, month]);
  return { result, snapshot };
}

export const COMPLETE_GROUPS = Object.fromEntries(ALL_GROUPS.map((g) => [g, 1])) as Record<GroupId, number>;
export const EXISTING_GROUPS = Object.fromEntries(ALL_GROUPS.map((g) => [g, 0])) as Record<GroupId, number>;

export function physicalPercent(groups: Record<GroupId, number>): number {
  const phys = ALL_GROUPS.filter((g) => g !== 'site.existing');
  return (100 * phys.reduce((a, g) => a + groups[g], 0)) / phys.length;
}

export function sceneStateFrom(
  snapshot: Snapshot,
  opts: {
    compare: 'none' | 'existing' | 'completed';
    showPrecip: boolean;
    layers: { context: boolean; limits: boolean; preview: boolean; coordination: boolean; roofCutaway: boolean; expansion: boolean; equipment: boolean };
    highlightBudget: SceneState['highlightBudget'];
    instant?: boolean;
    forceMonth?: number;
    noWeather?: boolean;
  },
): SceneState {
  const groups = opts.compare === 'completed' ? COMPLETE_GROUPS : opts.compare === 'existing' ? EXISTING_GROUPS : snapshot.groups;
  const ym = monthIndexToYM(snapshot.monthIndex);
  const w = snapshot.weather;
  const noW = !!opts.noWeather;
  return {
    groups,
    tasks: opts.compare === 'none' ? snapshot.tasks.map((t) => ({ id: t.id, simulated: t.simulated, state: t.status.state, started: t.started })) : [],
    month: opts.forceMonth ?? ym.month,
    snowDepthIn: noW ? 0 : w.snowDepthIn,
    snowfallIn: noW ? 0 : w.snowfallIn,
    rainIn: noW ? 0 : w.rainIn,
    tMeanF: w.tMeanF,
    showPrecip: opts.showPrecip && !noW,
    snowCover: !noW,
    preview: opts.layers.preview && opts.compare === 'none',
    coordination: opts.layers.coordination,
    roofCutaway: opts.layers.roofCutaway,
    highlightBudget: opts.highlightBudget,
    expansion: opts.layers.expansion,
    context: opts.layers.context,
    workLimits: opts.layers.limits && opts.compare !== 'completed',
    equipment: opts.layers.equipment && opts.compare === 'none',
    instant: !!opts.instant,
  };
}
