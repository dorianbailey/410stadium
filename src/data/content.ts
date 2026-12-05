// Persuasive copy, written as a classroom sales proposal. Company capabilities are cited to
// JE Dunn's own pages; anything applied to Behrend is labeled as a proposed measure.

import type { BudgetId, GroupId } from '../domain/types';

export interface FAB {
  id: string;
  /** Title, feature, advantage and benefit match the final written proposal word for word. */
  title: string;
  feature: string;
  advantage: string;
  benefit: string;
  /** How the capability shows up in this stadium and this site's model. */
  applied: string;
  proof: { text: string; sourceId: string }[];
  seeIt: { label: string; to: string }[];
  caveat: string;
}

export const FABS: FAB[] = [
  {
    id: 'tvd',
    title: 'Cost Control Through Target Value Delivery',
    feature: 'JE Dunn uses Target Value Delivery, continuous model-based estimating, and early procurement planning.',
    advantage:
      'Our team can evaluate seating, playing surfaces, and building systems against the budget before construction decisions are finalized. JE Dunn used early estimating to help deliver the University of Kansas School of Business under budget.',
    benefit:
      'Behrend receives a plan designed around its $45 million limit, with $1.5 million in budget headroom and a $3.5 million contingency included in the proposal.',
    applied:
      'Target values are set early for each scope by matching design expectations to cost modeling. On this stadium the biggest cost drivers — the seating layout, the field and drainage package, MEP systems and steel and precast procurement — are priced and compared before design decisions become expensive changes, and the allocations are checked against final specifications and the four-year schedule.',
    proof: [
      { text: 'Target Value Delivery, model-based continuous estimating and procurement strategies are core JE Dunn preconstruction services.', sourceId: 'tvd' },
      { text: 'University of Kansas School of Business: JE Dunn joined very early in design and its preconstruction estimates helped bring the project in under budget.', sourceId: 'kansas' },
      { text: 'University of Arizona Stadium: early "Best Value Selection" of critical trade partners gave the owner confidence in budgets on an aggressive schedule.', sourceId: 'arizona' },
    ],
    seeIt: [
      { label: 'Explore the itemized budget', to: '/financials' },
      { label: 'Highlight seating cost in the model', to: '/tour?stop=west-stands&budget=seating' },
    ],
    caveat: 'Budget allocations are conceptual estimates; the revised duration, site conditions and associated costs require validation before a binding construction agreement.',
  },
  {
    id: 'focus4',
    title: 'Focus 4 Quality and Virtual Design and Construction',
    feature:
      'JE Dunn uses constructability and independent peer reviews, mock-ups, pre-installation meetings, and checks of initial installed work, supported by 3D coordination.',
    advantage:
      'We can identify conflicts between stadium utilities, seating, accessibility routes, and structural systems before they become costly field problems.',
    benefit:
      'Behrend benefits from reduced risk of rework, avoidable delays, and future maintenance issues, helping protect its investment and the Fall 2030 opening target.',
    applied:
      'Focus 4 checks the first work in place at roughly 10% of a scope, and VDC coordinates the design in the model before work reaches the site. On this stadium that means checking riser-to-seat alignment, press-box power and data, accessible routes, field drainage and mechanical routes in the model, then inspecting the first installed bay of grandstand before it is repeated.',
    proof: [
      { text: 'Focus 4: constructability and peer reviews, mock-ups, pre-installation meetings, first work-in-place observations.', sourceId: 'quality' },
      { text: 'VDC: model-based coordination, digital fabrication, production planning and visual mock-ups for QA/QC.', sourceId: 'vdc' },
    ],
    seeIt: [
      { label: 'Turn on the coordination view', to: '/construction?m=31&coord=1' },
      { label: 'See a first-work observation in the timeline', to: '/construction?m=20' },
    ],
    caveat: 'No inspections have been performed for Behrend. Quality checkpoints shown in the timeline are proposed applications of the program.',
  },
  {
    id: 'experience',
    title: 'Proven University Stadium Construction Experience',
    feature:
      "JE Dunn converted Turner Field for Georgia State football in under five months and served as design-builder for the University of Arizona's east sideline renovation.",
    advantage:
      "Our experience with stadium seating, turf, lighting, concessions, and storage informs construction sequencing and coordination for Behrend's facility.",
    benefit:
      'Behrend gains a partner with relevant athletic construction experience, helping manage phased construction and schedule risk while delivering a functional facility for students, athletes, and spectators.',
    applied:
      "JE Dunn's documented university athletic work also includes Georgia Tech's football locker room and the Russ Chandler Stadium renovation. Those projects share this stadium's interfaces — seating bowls, concourses with restrooms and concessions, turf and lighting, locker rooms, history displays and training spaces — under fixed season deadlines, which is what a phased four-year build toward a Fall 2030 opening needs.",
    proof: [
      { text: 'Turner Field: new seating bowl, FieldTurf, lighting and locker room in a little under five months — a conversion, not a new-build schedule promise.', sourceId: 'georgia-state' },
      { text: 'Arizona Stadium (design-builder): new east concourse, storm line, restrooms, concessions and lower-bowl re-seating (≈45,000 SF).', sourceId: 'arizona' },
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
  { groups: ['site.utilities'], title: 'Underground coordination in VDC', text: 'Storm drainage (2027) and water, sanitary, power and data routes (2028) are coordinated in the model before trenches open, avoiding conflicts with footings and the field drainage system.', sourceId: 'vdc', gate: 'Pre-installation meeting' },
  { groups: ['foundation.footings', 'foundation.slab'], title: 'Constructability + first work observed', text: 'Foundations follow a cold-weather concrete plan — protection from freezing and strength verification before support is removed — and the first footings are observed before the rest repeat.', sourceId: 'quality', gate: 'First work-in-place observation' },
  { groups: ['structure.steel'], title: 'Fabrication & erection planning', text: 'Steel is digitally fabricated from the coordinated model and can be produced offsite through winter; erection sequence and crane positions are planned virtually and lifts wait for suitable weather windows.', sourceId: 'vdc', gate: 'Pre-installation meeting' },
  { groups: ['structure.risers'], title: 'Riser alignment checked in the model', text: 'Precast riser and seat alignment is coordinated before casting; the first installed bay is observed so any issue is caught before it is repeated across both stands.', sourceId: 'quality', gate: 'First work-in-place observation' },
  { groups: ['envelope.roof', 'envelope.walls'], title: 'Mock-ups and dry-in priority', text: 'An envelope mock-up is reviewed before ordering, and dry-in is prioritized so interior trades can keep working through the next winter.', sourceId: 'quality', gate: 'Mock-up' },
  { groups: ['mep.rough', 'interior.partitions'], title: 'MEP clash review before installation', text: 'Ducts, conduit and plumbing are coordinated against structure in the model and confirmed in pre-installation meetings — protected interior work continues in winter.', sourceId: 'vdc', gate: 'Pre-installation meeting' },
  { groups: ['interior.finishes', 'mep.finish'], title: 'Durable finishes, verified by mock-up', text: 'Locker and concession counter mock-ups confirm durability and layout; equipment is set for maintainability around the facility operations room.', sourceId: 'quality', gate: 'Mock-up' },
  { groups: ['seating.west', 'seating.east', 'field.base', 'field.turf', 'technology.lighting', 'technology.scoreboard', 'landscape'], title: 'Seat mock-up & accessible routes', text: 'A seat-module mock-up and an accessible-route design review come before full installation; turf goes in during a warm-weather window after heavy access is finished.', sourceId: 'quality', gate: 'Mock-up' },
  { groups: ['commissioning'], title: 'Testing, training & the fall opening', text: 'Systems testing, quality observations, a punch list and facility staff training come before the Fall 2030 opening; seasonal tuning and closeout follow by year-end, then the one-year correction period.', sourceId: 'quality', gate: 'First work-in-place observation' },
];

export const RISKS: { id: string; category: string; mitigation: string; residual: string; budgetId: BudgetId }[] = [
  { id: 'snow', category: 'Snow, ice and site access', mitigation: 'Plowed haul routes and laydown, snow storage areas, materials staged inside before storms, exterior work resequenced to protected areas.', residual: 'Severe lake-effect events can still stop deliveries and exterior work for days.', budgetId: 'site' },
  { id: 'ground', category: 'Freeze/thaw ground conditions', mitigation: 'Grading and drainage scheduled before freeze-up, underground utilities after the spring thaw; subgrade protected from frost and inspected before restart.', residual: 'An early freeze or wet spring can push grading and field base.', budgetId: 'site' },
  { id: 'lead', category: 'Material lead times', mitigation: 'Phased buyout and procurement strategies; steel and precast fabricated offsite during winter from the coordinated model.', residual: 'Market lead times are outside the contractor\'s control.', budgetId: 'structure' },
  { id: 'lifts', category: 'Wind- and weather-sensitive lifts', mitigation: 'Lift plans and erection sequence planned virtually; lifts scheduled for suitable weather windows with safety clearance.', residual: 'Actual limits are set by the crane plan and the superintendent, not by this model.', budgetId: 'structure' },
  { id: 'envelope', category: 'Envelope sequencing and dry-in', mitigation: 'Dry-in prioritized ahead of winter; temporary enclosures and heat for protected interior work.', residual: 'A late envelope pushes interior finishes into the next season.', budgetId: 'finishes' },
  { id: 'commissioning', category: 'Commissioning and seasonal testing', mitigation: 'Systems commissioned and facility staff trained before the Fall 2030 opening, then seasonal tuning and closeout by year-end, per the proposal.', residual: 'Some heating/cooling performance can only be confirmed across a full season.', budgetId: 'mep' },
];
