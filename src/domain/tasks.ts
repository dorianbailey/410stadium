// Task network for the proposed four-year schedule (January 2027 – December 2030, target opening
// Fall 2030). Not a contractor schedule. Work units = planned workdays in the window (illustrative effort).

import type { BudgetId, Environment, GroupId, QualityGate, Sensitivity, Task } from './types';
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
  { id: 'precon', label: 'Surveying, preconstruction & logistics planning', deps: [], groups: [], env: 'offsite', sens: 'planning', budget: 'management', gate: 'constructability-review',
    jeDunn: 'Target Value Delivery sets cost targets per scope; constructability and peer reviews of the documents; survey verification, winter logistics and work packaging.' },
  { id: 'mobilize', label: 'Site mobilization, fencing & erosion control', deps: ['precon'], groups: ['site.fence', 'site.access'], env: 'outdoor', sens: 'earthwork', budget: 'site', gate: 'preinstallation-meeting',
    jeDunn: 'Early trade-partner coordination and a site logistics plan that protects the track, adjacent fields and campus paths.' },
  { id: 'clearing', label: 'Selective clearing within work limits', deps: ['mobilize@0.5'], groups: ['site.existing'], env: 'outdoor', sens: 'earthwork', budget: 'site',
    jeDunn: 'Work limits fixed in the model so only the stadium footprint is disturbed.' },
  { id: 'grading', label: 'Grading: cut/fill & building pad', deps: ['clearing@0.6'], groups: ['site.grading'], env: 'outdoor', sens: 'earthwork', budget: 'site', gate: 'first-work-observation',
    jeDunn: 'Model-based quantities inform the earthwork plan; first-work observation of subgrade preparation.' },
  { id: 'drainage', label: 'Site drainage & storm piping', deps: ['grading@0.5'], groups: ['site.utilities'], env: 'outdoor', sens: 'earthwork', budget: 'site', gate: 'preinstallation-meeting',
    jeDunn: 'Storm drainage routes coordinated in the model before trenches are opened, and timed ahead of freeze-up.' },
  { id: 'footings', label: 'Footings & foundations', deps: ['grading', 'drainage@0.4'], groups: ['foundation.footings'], env: 'outdoor', sens: 'concrete', budget: 'structure', gate: 'first-work-observation',
    jeDunn: 'Cold-weather concrete plan (protection and strength verification) and first-work observation of the first footings.' },
  { id: 'steelfab', label: 'Offsite steel & precast fabrication', deps: ['precon'], groups: [], env: 'offsite', sens: 'planning', budget: 'structure', gate: 'mock-up',
    jeDunn: 'Digital fabrication from the coordinated model lets steel and riser production continue offsite through winter.' },
  { id: 'utilities', label: 'Underground utilities: water, sanitary, power & data', deps: ['drainage', 'footings@0.6'], groups: ['site.utilities'], env: 'outdoor', sens: 'earthwork', budget: 'mep', gate: 'preinstallation-meeting',
    jeDunn: 'VDC coordination of water, sanitary, power and data routes against footings and field drainage before trenches are opened.' },
  { id: 'slabs', label: 'Foundation completion: walls & slabs', deps: ['footings@0.5', 'utilities@0.5'], groups: ['foundation.slab'], env: 'outdoor', sens: 'concrete', budget: 'structure',
    jeDunn: 'Sleeves and embeds for utilities coordinated in the model before slabs are placed.' },
  { id: 'steel', label: 'Structural steel erection', deps: ['footings', 'steelfab@0.6', 'slabs@0.4'], groups: ['structure.steel'], env: 'outdoor', sens: 'lifting', budget: 'structure', gate: 'preinstallation-meeting',
    jeDunn: 'Erection sequence and crane positions planned virtually; lifts scheduled around weather windows.' },
  { id: 'risers', label: 'Grandstands: framing & precast risers', deps: ['steel@0.6'], groups: ['structure.risers'], env: 'outdoor', sens: 'lifting', budget: 'seating', gate: 'first-work-observation',
    jeDunn: 'Riser and seat alignment checked in the model; first installed bay observed before the rest are repeated.' },
  { id: 'roof', label: 'Roofing & press box shell', deps: ['steel', 'risers@0.6'], groups: ['envelope.roof'], env: 'outdoor', sens: 'roof', budget: 'structure',
    jeDunn: 'Dry-in prioritized so interior trades can keep working through the next winter.' },
  { id: 'walls', label: 'Stadium enclosure & glazing', deps: ['roof@0.4'], groups: ['envelope.walls'], env: 'outdoor', sens: 'exterior', budget: 'finishes', gate: 'mock-up',
    jeDunn: 'Envelope mock-up reviewed before ordering; press-box glazing and wall interfaces checked.' },
  { id: 'mepRough', label: 'Building systems: MEP rough-in', deps: ['walls@0.3'], groups: ['mep.rough'], env: 'sheltered', sens: 'interior', budget: 'mep', gate: 'preinstallation-meeting',
    jeDunn: 'Model-based coordination of ducts, conduit and plumbing against structure before installation.' },
  { id: 'partitions', label: 'Interior construction: partitions', deps: ['walls@0.8', 'mepRough@0.4'], groups: ['interior.partitions'], env: 'indoor', sens: 'interior', budget: 'finishes',
    jeDunn: 'Protected interior work continues in winter once the building is dried in.' },
  { id: 'finishes', label: 'Locker rooms, concessions & interior finishes', deps: ['partitions@0.5'], groups: ['interior.finishes'], env: 'indoor', sens: 'interior', budget: 'athletics', gate: 'mock-up',
    jeDunn: 'Locker and concession counter mock-ups confirm durability and layout before full installation.' },
  { id: 'mepFinish', label: 'MEP equipment, fixtures & controls', deps: ['mepRough', 'partitions@0.5'], groups: ['mep.finish'], env: 'indoor', sens: 'interior', budget: 'mep',
    jeDunn: 'Equipment set for maintainability, coordinated with the facility operations room layout.' },
  { id: 'fieldBase', label: 'Playing surface: field drainage & stone base', deps: ['drainage', 'utilities', 'risers', 'steel'], groups: ['field.base'], env: 'outdoor', sens: 'earthwork', budget: 'athletics', gate: 'first-work-observation',
    jeDunn: 'Base installed only after heavy lifting access is complete, protecting drainage layers.' },
  { id: 'turf', label: 'Playing surface: synthetic turf & markings', deps: ['fieldBase'], groups: ['field.turf'], env: 'outdoor', sens: 'turf', budget: 'athletics',
    jeDunn: 'Surface installed in a suitable warm-weather window.' },
  { id: 'seating', label: 'Seating: seat modules, railings & accessible platforms', deps: ['risers'], groups: ['seating.west', 'seating.east'], env: 'outdoor', sens: 'exterior', budget: 'seating', gate: 'mock-up',
    jeDunn: 'Seat-module mock-up and accessible-route design review before the full installation.' },
  { id: 'lighting', label: 'Field lighting & scoreboard', deps: ['slabs', 'mepRough@0.25'], groups: ['technology.lighting', 'technology.scoreboard'], env: 'outdoor', sens: 'lifting', budget: 'technology',
    jeDunn: 'Power/data pathways for lighting, scoreboard and press box coordinated in the model.' },
  { id: 'landscape', label: 'Plaza, landscaping & accessible routes', deps: ['turf@0.5', 'seating@0.5'], groups: ['landscape'], env: 'outdoor', sens: 'exterior', budget: 'accessibility',
    jeDunn: 'Step-free routes from campus paths to accessible platforms verified on site.' },
  { id: 'commissioning', label: 'Testing, commissioning & staff training', deps: ['mepFinish', 'finishes', 'lighting', 'seating@0.9'], groups: ['commissioning'], env: 'indoor', sens: 'interior', budget: 'mep', gate: 'first-work-observation',
    jeDunn: 'Systems testing, quality observations, a punch list and facility staff training before the fall opening.' },
  { id: 'handover', label: 'Fall opening, seasonal tuning & closeout', deps: ['commissioning'], groups: [], env: 'offsite', sens: 'planning', budget: 'management',
    jeDunn: 'Opening support, seasonal and load tuning and closeout by year-end, followed by the one-year correction period.' },
];

type Dates = Record<string, [string, string]>;

/**
 * Proposed schedule, January 2027 – December 2030. The final proposal gives the scope for each
 * year; these month-level dates are this site's sequencing inside those years.
 */
const PLAN: Dates = {
  precon: ['2027-01-04', '2027-03-31'],
  mobilize: ['2027-04-01', '2027-05-14'],
  clearing: ['2027-04-26', '2027-06-18'],
  grading: ['2027-06-01', '2027-09-24'],
  drainage: ['2027-08-02', '2027-11-19'],
  footings: ['2027-10-01', '2028-04-28'],
  steelfab: ['2028-01-03', '2028-06-30'],
  utilities: ['2028-03-06', '2028-06-09'],
  slabs: ['2028-05-01', '2028-07-14'],
  steel: ['2028-06-05', '2028-10-27'],
  risers: ['2028-09-05', '2028-12-15'],
  roof: ['2029-03-05', '2029-06-29'],
  walls: ['2029-05-07', '2029-09-21'],
  mepRough: ['2029-06-18', '2029-11-21'],
  partitions: ['2029-09-04', '2029-12-21'],
  finishes: ['2029-11-05', '2030-03-29'],
  mepFinish: ['2030-01-07', '2030-04-30'],
  fieldBase: ['2030-04-01', '2030-05-17'],
  turf: ['2030-05-20', '2030-06-28'],
  seating: ['2030-04-01', '2030-06-28'],
  lighting: ['2030-04-01', '2030-06-26'],
  landscape: ['2030-06-10', '2030-08-30'],
  commissioning: ['2030-07-01', '2030-09-30'],
  handover: ['2030-10-01', '2030-12-13'],
};

function workdayCount(a: string, b: string): number {
  return eachDay(a, b).filter(isWorkday).length;
}

function build(dates: Dates): Task[] {
  return T.map((t) => {
    const [s, e] = dates[t.id];
    return {
      id: t.id,
      label: t.label,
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

/** The single proposed task network (Jan 2027 – Dec 2030). */
export const TASKS: Task[] = build(PLAN);

/** Planned milestones used across the site. */
export const OPENING_TASK = 'commissioning'; // testing, commissioning & staff training complete = ready to open
export const CLOSEOUT_TASK = 'handover';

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
