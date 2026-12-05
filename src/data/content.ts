// Persuasive copy, written as a classroom sales proposal. Company capabilities are cited to
// JE Dunn's own pages; anything applied to Behrend is labeled as a proposed measure.

import type { BudgetId, GroupId } from '../domain/types';

export interface FAB {
  id: string;
  title: string;
  feature: string;
  advantage: string;
  benefit: string;
  proof: { text: string; sourceId: string }[];
  seeIt: { label: string; to: string }[];
  caveat: string;
}

export const FABS: FAB[] = [
  {
    id: 'tvd',
    title: 'Target Value Delivery protects the $45M cap',
    feature:
      'JE Dunn\'s preconstruction approach uses Target Value Delivery with Lean principles: target values are set early for each scope by matching design expectations to cost modeling, supported by model-based continuous estimating and phased procurement strategies.',
    advantage:
      'For Behrend, the cost drivers that matter most — seating layout, the field and drainage package, MEP systems and steel/precast procurement — can be priced and compared before design decisions become expensive changes.',
    benefit:
      'Behrend sees exactly where the $43.5M goes, keeps a $3.5M contingency inside that figure, and starts with $1.5M of headroom under its $45M maximum.',
    proof: [
      { text: 'Target Value Delivery, model-based continuous estimating and procurement strategies are core JE Dunn preconstruction services.', sourceId: 'tvd' },
      { text: 'University of Arizona Stadium: early "Best Value Selection" of critical trade partners gave the owner confidence in budgets on an aggressive schedule.', sourceId: 'arizona' },
      { text: 'University of Kansas School of Business: JE Dunn joined very early in design and its preconstruction estimates helped bring the project in under budget.', sourceId: 'kansas' },
    ],
    seeIt: [
      { label: 'Explore the itemized budget', to: '/financials' },
      { label: 'Highlight seating cost in the model', to: '/tour?stop=west-stands&budget=seating' },
    ],
    caveat: 'No method guarantees the $43.5M figure or the $1.5M headroom after design or schedule changes; these are proposed classroom estimates.',
  },
  {
    id: 'focus4',
    title: 'Focus 4 quality + VDC catch problems before they are built',
    feature:
      'JE Dunn\'s Focus 4 program combines constructability and third-party peer reviews, physical or virtual mock-ups, pre-installation meetings for each significant scope, and first-work-in-place observations at roughly 10% of a scope. Its VDC teams coordinate designs in the model before work reaches the site.',
    advantage:
      'On this stadium that means checking riser-to-seat alignment, press-box power and data, accessible routes, field drainage and mechanical routes in the model — then inspecting the first installed bay before it is repeated 99 more times.',
    benefit:
      'Less risk of clashes, rework, avoidable delay and long-term maintenance problems, which protects both the budget and the Fall 2030 completion target in the written proposal.',
    proof: [
      { text: 'Focus 4: constructability/peer reviews, mock-ups, pre-installation meetings, first work-in-place observations.', sourceId: 'quality' },
      { text: 'VDC: model-based coordination, digital fabrication, production planning and visual mock-ups for QA/QC.', sourceId: 'vdc' },
    ],
    seeIt: [
      { label: 'Turn on the coordination view', to: '/construction?m=31&coord=1' },
      { label: 'See a first-work observation in the timeline', to: '/construction?m=16' },
    ],
    caveat: 'No inspections have been performed for Behrend. Quality checkpoints shown in the timeline are proposed applications of the program.',
  },
  {
    id: 'experience',
    title: 'University stadium experience where Behrend needs it',
    feature:
      'JE Dunn has documented university athletic projects: the University of Arizona east sideline renovation as design-builder, Georgia State\'s Turner Field conversion, Georgia Tech\'s football locker room and the Russ Chandler Stadium renovation.',
    advantage:
      'Those projects involved the same interfaces this stadium has — seating bowls, concourses with restrooms and concessions, turf and lighting, locker rooms, history displays and training spaces — under fixed season deadlines.',
    benefit:
      'Behrend gains a partner that has already coordinated these competing requirements on campuses, reducing schedule and interface risk for students, athletes and spectators.',
    proof: [
      { text: 'Arizona Stadium: new east concourse, storm line, restrooms, concessions and lower-bowl re-seating (≈45,000 SF).', sourceId: 'arizona' },
      { text: 'Turner Field: new seating bowl, FieldTurf, lighting and locker room in a little under five months — a renovation, not a new-build schedule promise.', sourceId: 'georgia-state' },
      { text: 'Georgia Tech locker room: 116 custom lockers, occupied renovation of over 8,000 SF in about six months.', sourceId: 'georgia-tech' },
      { text: 'Russ Chandler Stadium: history-display atrium, concourse restrooms and concessions, indoor training spaces.', sourceId: 'georgia-tech-baseball' },
    ],
    seeIt: [
      { label: 'Visit the home locker room', to: '/tour?stop=home-locker' },
      { label: 'Stand in the west grandstand', to: '/tour?stop=west-stands' },
    ],
    caveat: 'These projects differ in scope and type from Behrend; their results are historical performance elsewhere, not a guarantee here.',
  },
];

export interface PhaseNote {
  match: (group: GroupId) => boolean;
  title: string;
  text: string;
  sourceId: string;
}

/** "What is JE Dunn doing?" — contextual proof keyed by the dominant active scene group. */
export const PHASE_NOTES: { groups: GroupId[]; title: string; text: string; sourceId: string; gate?: string }[] = [
  { groups: [], title: 'Preconstruction', text: 'Target values are set for each scope while the existing fields stay in use. Constructability and peer reviews of the documents happen now, and work packages are planned around Erie winters.', sourceId: 'tvd', gate: 'Constructability & peer review' },
  { groups: ['site.fence', 'site.access', 'site.existing', 'site.grading'], title: 'Early trade coordination', text: 'Earthwork and site trade partners are brought on early and work limits are fixed in the model, so only the stadium footprint is disturbed and the track, adjacent fields and campus paths are protected.', sourceId: 'arizona', gate: 'Pre-installation meeting' },
  { groups: ['site.utilities'], title: 'Underground coordination in VDC', text: 'Storm, sanitary, water and power routes are coordinated in the model before trenches open, avoiding conflicts with footings and the field drainage system.', sourceId: 'vdc', gate: 'Pre-installation meeting' },
  { groups: ['foundation.footings', 'foundation.slab'], title: 'Constructability + first work observed', text: 'Foundations follow a cold-weather concrete plan — protection from freezing and strength verification before support is removed — and the first footings are observed before the rest repeat.', sourceId: 'quality', gate: 'First work-in-place observation' },
  { groups: ['structure.steel'], title: 'Fabrication & erection planning', text: 'Steel is digitally fabricated from the coordinated model and can be produced offsite through winter; erection sequence and crane positions are planned virtually and lifts wait for suitable weather windows.', sourceId: 'vdc', gate: 'Pre-installation meeting' },
  { groups: ['structure.risers'], title: 'Riser alignment checked in the model', text: 'Precast riser and seat alignment is coordinated before casting; the first installed bay is observed so any issue is caught before it is repeated across both stands.', sourceId: 'quality', gate: 'First work-in-place observation' },
  { groups: ['envelope.roof', 'envelope.walls'], title: 'Mock-ups and dry-in priority', text: 'An envelope mock-up is reviewed before ordering, and dry-in is prioritized so interior trades can keep working through the next winter.', sourceId: 'quality', gate: 'Mock-up' },
  { groups: ['mep.rough', 'interior.partitions'], title: 'MEP clash review before installation', text: 'Ducts, conduit and plumbing are coordinated against structure in the model and confirmed in pre-installation meetings — protected interior work continues in winter.', sourceId: 'vdc', gate: 'Pre-installation meeting' },
  { groups: ['interior.finishes', 'mep.finish'], title: 'Durable finishes, verified by mock-up', text: 'Locker and concession counter mock-ups confirm durability and layout; equipment is set for maintainability around the facility operations room.', sourceId: 'quality', gate: 'Mock-up' },
  { groups: ['seating.west', 'seating.east', 'field.base', 'field.turf', 'technology.lighting', 'technology.scoreboard', 'landscape'], title: 'Seat mock-up & accessible routes', text: 'A seat-module mock-up and an accessible-route design review come before full installation; turf goes in during a warm-weather window after heavy access is finished.', sourceId: 'quality', gate: 'Mock-up' },
  { groups: ['commissioning'], title: 'Commissioning, tuning & training', text: 'Systems testing, quality observations and a punch list precede handover; seasonal and load tuning and facility staff training are included, followed by a one-year correction period.', sourceId: 'quality', gate: 'First work-in-place observation' },
];

export const RISKS: { id: string; category: string; mitigation: string; residual: string; budgetId: BudgetId }[] = [
  { id: 'snow', category: 'Snow, ice and site access', mitigation: 'Plowed haul routes and laydown, snow storage areas, materials staged inside before storms, exterior work resequenced to protected areas.', residual: 'Severe lake-effect events can still stop deliveries and exterior work for days.', budgetId: 'site' },
  { id: 'ground', category: 'Freeze/thaw ground conditions', mitigation: 'Earthwork and underground utilities scheduled before freeze-up; subgrade protected from frost; inspection before spring restart.', residual: 'An early freeze or wet spring can push grading and field base.', budgetId: 'site' },
  { id: 'lead', category: 'Material lead times', mitigation: 'Phased buyout and procurement strategies; steel and precast fabricated offsite during winter from the coordinated model.', residual: 'Market lead times are outside the contractor\'s control.', budgetId: 'structure' },
  { id: 'lifts', category: 'Wind- and weather-sensitive lifts', mitigation: 'Lift plans and erection sequence planned virtually; lifts scheduled for suitable weather windows with safety clearance.', residual: 'Actual limits are set by the crane plan and the superintendent, not by this model.', budgetId: 'structure' },
  { id: 'envelope', category: 'Envelope sequencing and dry-in', mitigation: 'Dry-in prioritized ahead of winter; temporary enclosures and heat for protected interior work.', residual: 'A late envelope pushes interior finishes into the next season.', budgetId: 'finishes' },
  { id: 'commissioning', category: 'Commissioning and seasonal testing', mitigation: 'Systems commissioned before handover, then seasonal and load tuning and staff training per the classroom contract.', residual: 'Some heating/cooling performance can only be confirmed across a full season.', budgetId: 'mep' },
];
