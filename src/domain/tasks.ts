// Illustrative task networks for the two schedule scenarios. Dates are conceptual,
// not a contractor schedule. Work units = planned workdays in the window (illustrative effort).

import type { BudgetId, Environment, GroupId, QualityGate, ScenarioId, Sensitivity, Task } from './types';
import { eachDay, isWorkday } from './calendar';

interface Template {
  id: string;
  label: string;
  deps: string[];
  groups: GroupId[];
  env: Environment;
  sens: Sensitivity;
  budget?: BudgetId;
  gate?: QualityGate;
  jeDunn: string;
}

const T: Template[] = [
  { id: 'precon', label: 'Preconstruction, survey & logistics planning', deps: [], groups: [], env: 'offsite', sens: 'planning', budget: 'management', gate: 'constructability-review',
    jeDunn: 'Target Value Delivery sets cost targets per scope; constructability and peer reviews of the documents; winter logistics and work packaging.' },
  { id: 'mobilize', label: 'Mobilization, fencing & erosion control', deps: ['precon'], groups: ['site.fence', 'site.access'], env: 'outdoor', sens: 'earthwork', budget: 'site', gate: 'preinstallation-meeting',
    jeDunn: 'Early trade-partner coordination and a site logistics plan that protects the track, adjacent fields and campus paths.' },
  { id: 'clearing', label: 'Selective clearing within work limits', deps: ['mobilize@0.5'], groups: ['site.existing'], env: 'outdoor', sens: 'earthwork', budget: 'site',
    jeDunn: 'Work limits fixed in the model so only the stadium footprint is disturbed.' },
  { id: 'grading', label: 'Earthwork, cut/fill & pad grading', deps: ['clearing@0.6'], groups: ['site.grading'], env: 'outdoor', sens: 'earthwork', budget: 'site', gate: 'first-work-observation',
    jeDunn: 'Model-based quantities inform the earthwork plan; first-work observation of subgrade preparation.' },
  { id: 'drainage', label: 'Underground drainage & utilities', deps: ['grading@0.5'], groups: ['site.utilities'], env: 'outdoor', sens: 'earthwork', budget: 'mep', gate: 'preinstallation-meeting',
    jeDunn: 'VDC coordination of storm, sanitary, water and power routes before trenches are opened.' },
  { id: 'footings', label: 'Footings & foundations', deps: ['grading', 'drainage@0.4'], groups: ['foundation.footings'], env: 'outdoor', sens: 'concrete', budget: 'structure', gate: 'first-work-observation',
    jeDunn: 'Cold-weather concrete plan (protection and strength verification) and first-work observation of the first footings.' },
  { id: 'steelfab', label: 'Offsite steel & precast fabrication', deps: ['precon'], groups: [], env: 'offsite', sens: 'planning', budget: 'structure', gate: 'mock-up',
    jeDunn: 'Digital fabrication from the coordinated model lets steel and riser production continue offsite through winter.' },
  { id: 'slabs', label: 'Foundation walls, slabs & underground infrastructure', deps: ['footings@0.5'], groups: ['foundation.slab'], env: 'outdoor', sens: 'concrete', budget: 'structure',
    jeDunn: 'Sleeves and embeds for utilities coordinated in the model before slabs are placed.' },
  { id: 'steel', label: 'Primary steel erection', deps: ['footings', 'steelfab@0.6', 'slabs@0.4'], groups: ['structure.steel'], env: 'outdoor', sens: 'lifting', budget: 'structure', gate: 'preinstallation-meeting',
    jeDunn: 'Erection sequence and crane positions planned virtually; lifts scheduled around weather windows.' },
  { id: 'risers', label: 'Grandstand framing & precast risers', deps: ['steel@0.6'], groups: ['structure.risers'], env: 'outdoor', sens: 'lifting', budget: 'seating', gate: 'first-work-observation',
    jeDunn: 'Riser and seat alignment checked in the model; first installed bay observed before the rest are repeated.' },
  { id: 'roof', label: 'Roofing & press box shell', deps: ['steel@0.85', 'risers@0.4'], groups: ['envelope.roof'], env: 'outdoor', sens: 'roof', budget: 'structure',
    jeDunn: 'Dry-in prioritized so interior trades can keep working through the next winter.' },
  { id: 'walls', label: 'Building envelope & glazing', deps: ['roof@0.4'], groups: ['envelope.walls'], env: 'outdoor', sens: 'exterior', budget: 'finishes', gate: 'mock-up',
    jeDunn: 'Envelope mock-up reviewed before ordering; press-box glazing and wall interfaces checked.' },
  { id: 'mepRough', label: 'MEP rough-in', deps: ['walls@0.3'], groups: ['mep.rough'], env: 'sheltered', sens: 'interior', budget: 'mep', gate: 'preinstallation-meeting',
    jeDunn: 'Model-based coordination of ducts, conduit and plumbing against structure before installation.' },
  { id: 'partitions', label: 'Interior partitions', deps: ['walls@0.8', 'mepRough@0.4'], groups: ['interior.partitions'], env: 'indoor', sens: 'interior', budget: 'finishes',
    jeDunn: 'Protected interior work continues in winter once the building is dried in.' },
  { id: 'finishes', label: 'Interior finishes, lockers & counters', deps: ['partitions@0.5'], groups: ['interior.finishes'], env: 'indoor', sens: 'interior', budget: 'athletics', gate: 'mock-up',
    jeDunn: 'Locker and concession counter mock-ups confirm durability and layout before full installation.' },
  { id: 'mepFinish', label: 'MEP equipment, fixtures & controls', deps: ['mepRough', 'partitions@0.5'], groups: ['mep.finish'], env: 'indoor', sens: 'interior', budget: 'mep',
    jeDunn: 'Equipment set for maintainability, coordinated with the facility operations room layout.' },
  { id: 'fieldBase', label: 'Field drainage & stone base', deps: ['drainage', 'risers', 'steel'], groups: ['field.base'], env: 'outdoor', sens: 'earthwork', budget: 'athletics', gate: 'first-work-observation',
    jeDunn: 'Base installed only after heavy lifting access is complete, protecting drainage layers.' },
  { id: 'turf', label: 'Synthetic turf & multi-sport markings', deps: ['fieldBase'], groups: ['field.turf'], env: 'outdoor', sens: 'turf', budget: 'athletics',
    jeDunn: 'Surface installed in a suitable warm-weather window.' },
  { id: 'seating', label: 'Seat modules, railings & accessible platforms', deps: ['risers'], groups: ['seating.west', 'seating.east'], env: 'outdoor', sens: 'exterior', budget: 'seating', gate: 'mock-up',
    jeDunn: 'Seat-module mock-up and accessible-route design review before the full installation.' },
  { id: 'lighting', label: 'Field lighting & scoreboard', deps: ['slabs', 'mepRough@0.25'], groups: ['technology.lighting', 'technology.scoreboard'], env: 'outdoor', sens: 'lifting', budget: 'technology',
    jeDunn: 'Power/data pathways for lighting, scoreboard and press box coordinated in the model.' },
  { id: 'landscape', label: 'Plaza, landscaping & accessible routes', deps: ['turf@0.5', 'seating@0.5'], groups: ['landscape'], env: 'outdoor', sens: 'exterior', budget: 'accessibility',
    jeDunn: 'Step-free routes from campus paths to accessible platforms verified on site.' },
  { id: 'commissioning', label: 'Testing, commissioning & punch list', deps: ['mepFinish', 'finishes', 'lighting', 'seating@0.9'], groups: ['commissioning'], env: 'indoor', sens: 'interior', budget: 'mep', gate: 'first-work-observation',
    jeDunn: 'Systems testing, quality observations and a punch list before handover.' },
  { id: 'handover', label: 'Staff training, handover & seasonal tuning', deps: ['commissioning'], groups: [], env: 'offsite', sens: 'planning', budget: 'management',
    jeDunn: 'Facility staff training and seasonal/load tuning, followed by the one-year correction period.' },
];

type Dates = Record<string, [string, string]>;

const CONCEPT: Dates = {
  precon: ['2027-01-04', '2027-03-31'],
  mobilize: ['2027-04-01', '2027-05-14'],
  clearing: ['2027-04-19', '2027-06-11'],
  grading: ['2027-05-17', '2027-09-17'],
  drainage: ['2027-07-12', '2027-11-12'],
  footings: ['2027-10-01', '2028-04-28'],
  steelfab: ['2028-01-03', '2028-06-30'],
  slabs: ['2028-04-03', '2028-06-30'],
  steel: ['2028-07-03', '2028-11-17'],
  risers: ['2028-10-02', '2029-05-31'],
  roof: ['2029-04-02', '2029-07-31'],
  walls: ['2029-05-01', '2029-09-28'],
  mepRough: ['2029-07-02', '2029-11-30'],
  partitions: ['2029-09-04', '2029-12-21'],
  finishes: ['2029-12-03', '2030-03-29'],
  mepFinish: ['2030-01-07', '2030-04-30'],
  fieldBase: ['2030-04-01', '2030-05-24'],
  turf: ['2030-05-20', '2030-06-28'],
  seating: ['2030-04-01', '2030-06-28'],
  lighting: ['2030-04-15', '2030-07-12'],
  landscape: ['2030-06-03', '2030-08-30'],
  commissioning: ['2030-07-01', '2030-09-30'],
  handover: ['2030-10-01', '2030-12-13'],
};

// Written proposal: Fall 2029 – Fall 2030. Month boundaries are placeholders within that window.
const BASELINE: Dates = {
  precon: ['2029-06-01', '2029-08-31'],
  mobilize: ['2029-09-04', '2029-09-14'],
  clearing: ['2029-09-10', '2029-09-24'],
  grading: ['2029-09-17', '2029-10-19'],
  drainage: ['2029-10-01', '2029-11-16'],
  footings: ['2029-10-22', '2030-01-31'],
  steelfab: ['2029-11-01', '2030-03-15'],
  slabs: ['2029-12-03', '2030-03-15'],
  steel: ['2030-02-11', '2030-04-26'],
  risers: ['2030-03-25', '2030-05-29'],
  roof: ['2030-04-20', '2030-06-07'],
  walls: ['2030-05-06', '2030-06-28'],
  mepRough: ['2030-05-20', '2030-07-12'],
  partitions: ['2030-06-10', '2030-07-19'],
  finishes: ['2030-07-01', '2030-08-16'],
  mepFinish: ['2030-07-01', '2030-08-23'],
  fieldBase: ['2030-06-03', '2030-07-03'],
  turf: ['2030-07-08', '2030-08-09'],
  seating: ['2030-06-03', '2030-08-23'],
  lighting: ['2030-06-03', '2030-08-16'],
  landscape: ['2030-08-05', '2030-09-20'],
  commissioning: ['2030-08-19', '2030-09-30'],
  handover: ['2030-10-01', '2030-11-26'],
};

function workdayCount(a: string, b: string): number {
  return eachDay(a, b).filter(isWorkday).length;
}

function build(scenarioId: ScenarioId, dates: Dates): Task[] {
  return T.map((t) => {
    const [s, e] = dates[t.id];
    return {
      id: t.id,
      label: t.label,
      scenarioId,
      plannedStart: s,
      plannedEnd: e,
      dependencies: t.deps,
      groupIds: t.groups,
      environment: t.env,
      sensitivity: t.sens,
      workUnits: workdayCount(s, e),
      budgetId: t.budget,
      qualityGate: t.gate,
      jeDunn: t.jeDunn,
    };
  });
}

export const TASKS: Record<ScenarioId, Task[]> = {
  'concept-four-year': build('concept-four-year', CONCEPT),
  'proposal-baseline': build('proposal-baseline', BASELINE),
};

export const QUALITY_GATE_LABEL: Record<QualityGate, string> = {
  'constructability-review': 'Constructability & peer review',
  'mock-up': 'Mock-up',
  'preinstallation-meeting': 'Preinstallation meeting',
  'first-work-observation': 'First work-in-place observation',
};

export function parseDep(dep: string): { id: string; threshold: number } {
  const [id, t] = dep.split('@');
  return { id, threshold: t ? Number(t) : 1 };
}
