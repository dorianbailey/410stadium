// Core typed model shared by the schedule engine, weather generator, scene and UI.

export type ScenarioId = 'concept-four-year' | 'proposal-baseline';
export type WeatherMode = 'normal' | 'heavy' | 'mild';

export type Environment = 'outdoor' | 'sheltered' | 'indoor' | 'offsite';
export type Sensitivity =
  | 'earthwork'
  | 'concrete'
  | 'lifting'
  | 'roof'
  | 'turf'
  | 'exterior'
  | 'interior'
  | 'planning';

export type BudgetId =
  | 'site'
  | 'structure'
  | 'seating'
  | 'athletics'
  | 'mep'
  | 'technology'
  | 'accessibility'
  | 'finishes'
  | 'management'
  | 'reserve';

/** Stable scene group IDs: every physical element of the model belongs to exactly one. */
export type GroupId =
  | 'site.existing'
  | 'site.fence'
  | 'site.access'
  | 'site.grading'
  | 'site.utilities'
  | 'foundation.footings'
  | 'foundation.slab'
  | 'structure.steel'
  | 'structure.risers'
  | 'envelope.roof'
  | 'envelope.walls'
  | 'mep.rough'
  | 'mep.finish'
  | 'interior.partitions'
  | 'interior.finishes'
  | 'seating.west'
  | 'seating.east'
  | 'field.base'
  | 'field.turf'
  | 'technology.scoreboard'
  | 'technology.lighting'
  | 'landscape'
  | 'commissioning';

export type QualityGate =
  | 'constructability-review'
  | 'mock-up'
  | 'preinstallation-meeting'
  | 'first-work-observation';

export interface Task {
  id: string;
  label: string;
  scenarioId: ScenarioId;
  plannedStart: string; // ISO date YYYY-MM-DD (UTC calendar day)
  plannedEnd: string; // inclusive
  /** "taskId" = finish-to-start; "taskId@0.5" = may start once predecessor reaches 50 %. */
  dependencies: string[];
  groupIds: GroupId[];
  environment: Environment;
  sensitivity: Sensitivity;
  workUnits: number; // illustrative effort, not dollars or labor hours
  budgetId?: BudgetId;
  qualityGate?: QualityGate;
  jeDunn: string; // what JE Dunn's documented method contributes (proposed application)
}

export interface ClimateMonth {
  month: number;
  name: string;
  highF: number;
  lowF: number;
  meanF: number;
  snowIn: number;
  precipIn: number;
}

export interface DayWeather {
  date: string;
  tMaxF: number;
  tMinF: number;
  tMeanF: number;
  snowfallIn: number; // synthetic snowfall that day
  rainIn: number; // synthetic liquid rain that day
  snowDepthIn: number; // synthetic ground depth at end of day (not cumulative snowfall)
  groundWet: boolean; // thaw or recent rain
  storm: boolean; // designated or emergent heavy lake-effect event
}

export type WorkState = 'normal' | 'modified' | 'held' | 'idle';

export interface TaskDayStatus {
  multiplier: number;
  state: WorkState;
  reason: string;
  mitigation?: string;
}

export interface TaskSnapshot {
  id: string;
  planned: number; // 0..1 planned progress (season-aware allowance)
  simulated: number; // 0..1 weather-affected simulated progress
  status: TaskDayStatus;
  started: boolean;
  done: boolean;
}

export interface Snapshot {
  date: string;
  monthIndex: number;
  weather: DayWeather;
  tasks: TaskSnapshot[];
  groups: Record<GroupId, number>;
  plannedPercent: number; // weighted planned earned units / total units
  simulatedPercent: number; // weighted simulated earned units / total units
  heldCount: number;
  modifiedCount: number;
}

export interface MonthSummary {
  monthIndex: number;
  year: number;
  month: number; // 1-12
  snowfallIn: number; // synthetic total for the month
  maxDepthIn: number;
  stormDays: number;
  heldWorkdays: number; // workdays with at least one active exterior task held
  featuredDate: string;
}
