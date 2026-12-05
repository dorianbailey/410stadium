// Tour stops: required names come from data/tour.json; coordinates were authored against
// layout.ts after the geometry existed and are validated by src/tests/navGraph.test.ts.

import tour from '../data/tour.json';
import type { BudgetId, GroupId } from '../domain/types';
import type { Level } from './layout';

export interface StopFeature {
  id: string;
  label: string;
  text: string;
  at: [number, number, number];
}

export interface TourStop {
  id: string;
  name: string;
  zone: string;
  position: [number, number, number]; // floor point; camera adds eyeHeight
  lookAt: [number, number, number];
  eyeHeight: number;
  floor: Level;
  accessMode: 'step-free' | 'stairs' | 'elevator' | 'staff-only';
  neighborIds: string[]; // physically connected stops (not tour order)
  budgetIds: BudgetId[];
  buildGroup: GroupId;
  sceneNodeIds: string[];
  sourceIds: string[];
  requiredDetails: string;
  benefit: string;
  jeDunn: string;
  features: StopFeature[];
  nextSuggested: string;
}

type Authored = Omit<TourStop, 'name' | 'zone' | 'requiredDetails' | 'nextSuggested'>;

const authored: Authored[] = [
  {
    id: 'arrival', position: [-46, 0, 54], lookAt: [-60, 2.4, 28], eyeHeight: 1.65, floor: 'ground', accessMode: 'step-free',
    neighborIds: ['concourses', 'field'], budgetIds: ['site', 'accessibility'], buildGroup: 'landscape', sceneNodeIds: ['landscape', 'site.access'], sourceIds: ['campus-pdf', 'vdc'],
    benefit: 'Spectators arrive on foot from the existing campus path to Track & Field and the main campus, pass a clear entry monument and controlled gates, and reach the covered west concourse without steps. Keeping arrival on existing connections avoids a parking or road expansion that the scope does not fund.',
    jeDunn: 'Proposed: site logistics and public access are coordinated in the model so construction fencing and haul routes protect campus paths, the track and adjacent fields.',
    features: [
      { id: 'sign', label: 'Entry monument', text: 'Original "Behrend Stadium" project wordmark — no university or JE Dunn logos are used in this concept.', at: [-61, 1.4, 49] },
      { id: 'gates', label: 'Gates & check-in', text: 'Six gate openings and an illustrative ticket/check-in booth. Event operations remain the university\'s decision.', at: [-62, 1.5, 34] },
      { id: 'path', label: 'Campus path', text: 'Existing pedestrian connection toward Track & Field and the main campus (schematic alignment).', at: [-62, 0.2, 70] },
    ],
  },
  {
    id: 'concourses', position: [-55, 0, 22], lookAt: [-55, 2.4, 0], eyeHeight: 1.65, floor: 'ground', accessMode: 'step-free',
    neighborIds: ['arrival', 'concessions', 'restrooms', 'history', 'operations'], budgetIds: ['seating', 'structure'], buildGroup: 'structure.risers', sceneNodeIds: ['structure.risers', 'interior.finishes'], sourceIds: ['vdc', 'arizona'],
    benefit: 'The concourse sits under the raked west grandstand, so the seating structure itself provides cover. Restrooms, concessions, the elevator to the press level and the recognition wall all open off one continuous spine, which keeps lines short and wayfinding simple on game day.',
    jeDunn: 'Proposed: VDC coordinates the stand structure, utility routes and room openings before precast is fabricated. Proof elsewhere: JE Dunn rebuilt the east sideline concourse with restrooms and concessions at the University of Arizona.',
    features: [
      { id: 'cover', label: 'Covered by the stand', text: 'The underside of the precast risers forms the concourse ceiling — no separate roof is needed.', at: [-55, 4.6, 10] },
      { id: 'signs', label: 'Wayfinding', text: 'Overhead signs point to restrooms, concessions, seating ramps and the press-level elevator.', at: [-55, 3.2, 12] },
      { id: 'exit', label: 'Seating access', text: 'The south end leads to the 1:12 accessible ramp onto the front walkway and every aisle.', at: [-52, 1, 28] },
    ],
  },
  {
    id: 'concessions', position: [-55.2, 0, 8.0], lookAt: [-62, 1.9, 9.6], eyeHeight: 1.65, floor: 'ground', accessMode: 'step-free',
    neighborIds: ['concourses', 'history', 'restrooms'], budgetIds: ['finishes', 'mep'], buildGroup: 'interior.finishes', sceneNodeIds: ['interior.finishes', 'mep.finish'], sourceIds: ['quality', 'arizona'],
    benefit: 'An 8-meter service counter with queue rails, menu boards, a back counter, prep island, walk-in cooler and dry storage. The stand gives Behrend a potential revenue and event-hosting opportunity; this proposal makes no vendor or revenue commitment.',
    jeDunn: 'Proposed: a counter mock-up under Focus 4 confirms durable finishes and service layout before installation, and plumbing/power for equipment is coordinated in the model.',
    features: [
      { id: 'counter', label: 'Service counter', text: 'Stainless counter with roll-up shutter opening onto the concourse.', at: [-60.3, 1.1, 9.6] },
      { id: 'menu', label: 'Menu boards', text: 'Illustrative categories only — no vendor, menu or price commitments.', at: [-60.0, 3.0, 9.6] },
      { id: 'prep', label: 'Prep & storage', text: 'Back counter, prep island, walk-in cooler and shelving for event-day stock.', at: [-67, 1.0, 10] },
    ],
  },
  {
    id: 'restrooms', position: [-62.2, 0, 25.0], lookAt: [-70, 1.1, 25.0], eyeHeight: 1.65, floor: 'ground', accessMode: 'step-free',
    neighborIds: ['concourses', 'concessions'], budgetIds: ['mep', 'accessibility'], buildGroup: 'mep.finish', sceneNodeIds: ['mep.finish', 'interior.finishes'], sourceIds: ['quality', 'vdc'],
    benefit: 'Separate women\'s and men\'s rooms open directly off the concourse with wide, door-free entries, sinks near the entrance, partitioned stalls and a larger accessible stall concept. Durable tile and sealed surfaces reduce long-term maintenance.',
    jeDunn: 'Proposed: plumbing is clash-checked against structure in the model and a pre-installation meeting confirms fixture layout before rough-in. Accessibility is a design intent to be verified by the architect, not certified here.',
    features: [
      { id: 'sinks', label: 'Sinks', text: 'Six-lavatory counter near the entry for fast turnover at halftime.', at: [-67.5, 1.0, 22.9] },
      { id: 'stalls', label: 'Stalls', text: 'Partitioned stalls with a larger accessible stall at the end (concept).', at: [-67, 1.0, 27.4] },
    ],
  },
  {
    id: 'accessible', position: [-41.0, 1.2, 1.0], lookAt: [0, 0.5, 1.0], eyeHeight: 1.2, floor: 'stands', accessMode: 'step-free',
    neighborIds: ['west-stands', 'concourses'], budgetIds: ['accessibility', 'seating'], buildGroup: 'seating.west', sceneNodeIds: ['seating.west', 'structure.risers'], sourceIds: ['quality'],
    benefit: 'This view is at a seated wheelchair eye height. Ten wheelchair positions per stand sit on the front platform of the center block, each with a companion seat directly behind, reached by a 1:12 ramp from the concourse. These 20 wheelchair and 20 companion positions are counted inside the 4,000 total, not added on top.',
    jeDunn: 'Proposed: accessible routes and sightlines are reviewed in the model and on a seat-module mock-up before installation. Final dispersion and code compliance require the architect\'s design.',
    features: [
      { id: 'wc', label: 'Wheelchair positions', text: '10 per stand on the center-block platform (model assumption).', at: [-41.3, 1.25, -2] },
      { id: 'companion', label: 'Companion seats', text: 'One companion seat per wheelchair position, in row 1 directly behind.', at: [-42.4, 1.8, -1.5] },
      { id: 'ramp', label: '1:12 ramp', text: 'Step-free connection from the concourse to the front walkway.', at: [-48, 0.8, 29.6] },
    ],
  },
  {
    id: 'west-stands', position: [-50, 4.8, 5.6], lookAt: [10, 0, -2], eyeHeight: 1.2, floor: 'stands', accessMode: 'stairs',
    neighborIds: ['accessible', 'east-stands', 'press'], budgetIds: ['seating', 'structure'], buildGroup: 'structure.risers', sceneNodeIds: ['structure.risers', 'seating.west'], sourceIds: ['arizona', 'quality'],
    benefit: 'The west grandstand holds 2,000 of the 4,000 illustrative positions in five blocks of 20 rows, separated by aisles with handrails, front and rear cross-aisles. A 0.36 m rise per row keeps sightlines clear over the row in front. The press box sits above and behind the top row.',
    jeDunn: 'Proposed: riser-to-seat alignment checked in the model, with a first-installed-bay observation before the remaining risers are set. Proof elsewhere: JE Dunn re-seated the east lower bowl at Arizona Stadium.',
    features: [
      { id: 'aisle', label: 'Aisle stairs', text: 'Two steps per row with center handrails; rows are not walkable in the model.', at: [-50, 5.4, 5.6] },
      { id: 'blocks', label: 'Five blocks', text: '5 blocks × 20 rows × 20 positions = 2,000 per stand.', at: [-50, 5, -12] },
      { id: 'pressbox', label: 'Press box above', text: 'Glazed media level behind the top row.', at: [-60, 11.5, 0] },
    ],
  },
  {
    id: 'east-stands', position: [50, 4.8, -5.6], lookAt: [-30, 4, -25], eyeHeight: 1.2, floor: 'stands', accessMode: 'stairs',
    neighborIds: ['west-stands', 'field'], budgetIds: ['seating', 'technology'], buildGroup: 'seating.east', sceneNodeIds: ['seating.east', 'technology.scoreboard'], sourceIds: ['georgia-state'],
    benefit: 'The mirrored east stand gives balanced seating on both sidelines and a clear view of the west stand, press box and the north-end scoreboard. Capacity is transparent: the model generates every position from one configuration and validates the 4,000 count.',
    jeDunn: 'Proposed: seat modules are installed only after risers are complete and inspected. Proof elsewhere: at Turner Field, JE Dunn delivered a new seating bowl, lighting and FieldTurf for Georgia State in a little under five months — a renovation, not a new-build promise.',
    features: [
      { id: 'scoreboard', label: 'Scoreboard', text: 'Modest 14 m × 6 m board at the north end — not a professional-scale video wall.', at: [0, 8, -74] },
      { id: 'westview', label: 'Opposite stand', text: 'West grandstand with the press box on top.', at: [-50, 6, 0] },
    ],
  },
  {
    id: 'press', position: [-61.45, 10, 0], lookAt: [-10, 0, 0], eyeHeight: 1.3, floor: 'press', accessMode: 'elevator',
    neighborIds: ['west-stands', 'operations'], budgetIds: ['technology', 'mep'], buildGroup: 'envelope.walls', sceneNodeIds: ['envelope.walls', 'mep.finish', 'interior.finishes'], sourceIds: ['vdc', 'quality'],
    benefit: 'A full-width glazed media room looks over the top row to the whole field. Desks along the glass, a second working row, wall screens, a separate PA and game-control booth and a broadcast booth support media, statistics and event control.',
    jeDunn: 'Proposed: power, data and broadcast pathways are coordinated in the model and the glazing system is mocked up before ordering, under Focus 4.',
    features: [
      { id: 'desks', label: 'Media desks', text: 'Two rows of work positions with power/data at every seat (concept).', at: [-60.6, 10.8, 0] },
      { id: 'pa', label: 'PA & game control', text: 'Separate booth for announcing and scoreboard control.', at: [-63, 11, -6.8] },
      { id: 'broadcast', label: 'Broadcast booth', text: 'Camera position and commentary desk behind glass.', at: [-63, 11, 6.8] },
    ],
  },
  {
    id: 'field', position: [-22, 0, 34], lookAt: [8, 1.5, -10], eyeHeight: 1.65, floor: 'ground', accessMode: 'step-free',
    neighborIds: ['tunnel', 'arrival', 'east-stands'], budgetIds: ['athletics', 'technology'], buildGroup: 'field.turf', sceneNodeIds: ['field.base', 'field.turf', 'technology.lighting'], sourceIds: ['georgia-state', 'campus-overview'],
    benefit: 'A synthetic field set up primarily for football: a 120-yard field with BEHREND end zones, yard numbers, hash marks and yellow goalposts, plus soccer lines in yellow on the same surface, covered team benches and four light towers. Portable soccer goals stow behind the end lines. Program use and scheduling remain the university\'s decision.',
    jeDunn: 'Proposed: the drainage base goes in only after heavy lifting access is finished, the turf and its football and soccer markings are installed in a warm-weather window, and goalpost footings are coordinated with the field drainage in the model. Dimensions must be verified against governing sport rules.',
    features: [
      { id: 'markings', label: 'Football and soccer lines', text: 'Football lines in white with navy BEHREND end zones and an original midfield mark; soccer lines in yellow (illustrative dimensions).', at: [0, 0.1, 0] },
      { id: 'goalposts', label: 'Football goalposts', text: 'Yellow goalposts on both end lines (college width and crossbar height); soccer goals are portable and stowed behind the end lines.', at: [0, 8, -54.9] },
      { id: 'benches', label: 'Team benches', text: 'Covered benches on the west sideline near the team tunnel.', at: [-37, 1, -13] },
      { id: 'lights', label: 'Field lighting', text: 'Four corner towers; lighting levels to be engineered.', at: [-46, 18, 66] },
    ],
  },
  {
    id: 'tunnel', position: [-49.5, 0, -43], lookAt: [-30, 1.2, -43], eyeHeight: 1.65, floor: 'ground', accessMode: 'staff-only',
    neighborIds: ['home-locker', 'visitor-locker', 'training', 'field'], budgetIds: ['athletics'], buildGroup: 'envelope.roof', sceneNodeIds: ['interior.partitions', 'envelope.roof'], sourceIds: ['vdc'],
    benefit: 'Athletes move from the locker rooms through a secured team corridor and covered tunnel straight onto the field, without crossing spectator routes. Officials and coaches share the same controlled corridor.',
    jeDunn: 'Proposed: circulation separation is tested in the model during design reviews so team and public routes stay independent.',
    features: [
      { id: 'mouth', label: 'Tunnel mouth', text: 'Opens at the northwest corner of the field near the team benches.', at: [-38.6, 1.5, -43] },
      { id: 'secured', label: 'Secured corridor', text: 'Card-access doors (concept) separate team areas from the public concourse.', at: [-54, 1.4, -29] },
    ],
  },
  {
    id: 'home-locker', position: [-57.2, 0, -38], lookAt: [-62, 1.6, -35.5], eyeHeight: 1.65, floor: 'ground', accessMode: 'staff-only',
    neighborIds: ['tunnel', 'training'], budgetIds: ['athletics', 'finishes'], buildGroup: 'interior.finishes', sceneNodeIds: ['interior.finishes'], sourceIds: ['georgia-tech'],
    benefit: 'Navy lockers on three walls with integrated cubbies, a long center bench, a team whiteboard and a direct door to showers and WC. Rubber flooring handles cleats. Shown empty — no people are modeled in changing areas.',
    jeDunn: 'Proof elsewhere: JE Dunn renovated Georgia Tech\'s football locker room — 116 custom lockers in an occupied 8,000+ SF space — in about six months, before fall camp. Proposed here: a locker mock-up before full installation.',
    features: [
      { id: 'lockers', label: 'Lockers & cubbies', text: 'Ventilated lockers with gear cubbies and lockable storage (concept).', at: [-62, 1.4, -36] },
      { id: 'board', label: 'Team whiteboard', text: 'Coaching board on the corridor-side wall.', at: [-56.2, 1.6, -40.7] },
      { id: 'wet', label: 'Showers & WC', text: 'Adjacent wet area behind the west partition.', at: [-62.5, 1.2, -40] },
    ],
  },
  {
    id: 'visitor-locker', position: [-47.3, 0, -47.0], lookAt: [-49.4, 1.2, -56], eyeHeight: 1.65, floor: 'ground', accessMode: 'staff-only',
    neighborIds: ['tunnel'], budgetIds: ['athletics'], buildGroup: 'interior.finishes', sceneNodeIds: ['interior.finishes'], sourceIds: ['quality'],
    benefit: 'A separate visitor room with gray lockers on two walls, two freestanding benches and its own showers and WC, so Behrend can host visiting teams and events without sharing the home room.',
    jeDunn: 'Proposed: finishes are selected for durability and reviewed through Focus 4 pre-installation meetings.',
    features: [
      { id: 'lockers', label: 'Visitor lockers', text: 'Open lockers on the north and east walls.', at: [-49, 1.4, -57.3] },
      { id: 'benches', label: 'Benches', text: 'Two freestanding benches in the room center.', at: [-49.4, 0.5, -52] },
    ],
  },
  {
    id: 'training', position: [-45.5, 0, -31.0], lookAt: [-48.6, 0.9, -37.5], eyeHeight: 1.65, floor: 'ground', accessMode: 'staff-only',
    neighborIds: ['tunnel', 'home-locker'], budgetIds: ['athletics'], buildGroup: 'interior.finishes', sceneNodeIds: ['interior.finishes'], sourceIds: ['georgia-tech-baseball'],
    benefit: 'Treatment tables, wall shelving, an ice/hydration station and rolling equipment carts give athletic trainers a dedicated, lockable space beside the team corridor, supporting athletes from many sports rather than a single program.',
    jeDunn: 'Proof elsewhere: JE Dunn\'s Russ Chandler Stadium work at Georgia Tech included indoor training spaces next to the field. Proposed here: storage and equipment needs captured in preconstruction.',
    features: [
      { id: 'tables', label: 'Treatment tables', text: 'Two treatment tables with clear circulation around them.', at: [-48.6, 0.9, -38] },
      { id: 'storage', label: 'Shelving & carts', text: 'Equipment shelving on the east wall and rolling carts.', at: [-42.7, 1.2, -34] },
    ],
  },
  {
    id: 'operations', position: [-62.2, 0, -2.0], lookAt: [-69, 1.5, -3], eyeHeight: 1.65, floor: 'ground', accessMode: 'staff-only',
    neighborIds: ['concourses', 'press'], budgetIds: ['mep'], buildGroup: 'mep.finish', sceneNodeIds: ['mep.finish', 'mep.rough'], sourceIds: ['vdc', 'quality'],
    benefit: 'A secured staff room groups the air handler, electrical switchgear, water heater, fire riser and a controls workstation, with color-coded piping and ductwork. Grouping systems here keeps maintenance out of public spaces. This is a simplified explanatory cutaway, not a mechanical design.',
    jeDunn: 'Proposed: commissioning, seasonal and load tuning and facility staff training are in the classroom contract; VDC model data can support operations after handover.',
    features: [
      { id: 'ahu', label: 'Air handler', text: 'Conceptual air-handling unit with supply/return ducts.', at: [-69.5, 1.5, -5.4] },
      { id: 'elec', label: 'Electrical', text: 'Switchgear and panels for field lighting, scoreboard and buildings.', at: [-71.4, 1.2, 1] },
      { id: 'controls', label: 'Controls desk', text: 'Workstation for systems monitoring and staff training.', at: [-62.4, 1.0, -7.4] },
    ],
  },
  {
    id: 'history', position: [-57.8, 0, 2.86], lookAt: [-50, 2.2, 0], eyeHeight: 1.65, floor: 'ground', accessMode: 'step-free',
    neighborIds: ['concourses', 'concessions', 'operations'], budgetIds: ['finishes'], buildGroup: 'interior.finishes', sceneNodeIds: ['interior.finishes'], sourceIds: ['campus-overview', 'georgia-tech-baseball'],
    benefit: 'A 24-meter recognition wall along the concourse gives Behrend athletics a permanent home for its story. Panels are placeholders for the university to fill — no championships, athletes, donors or logos are invented here.',
    jeDunn: 'Proof elsewhere: Russ Chandler Stadium\'s concourse atrium displays Georgia Tech baseball history. Proposed here: the display wall is coordinated with lighting and power during design.',
    features: [
      { id: 'title', label: 'Behrend Athletics', text: 'Original header text; content to be supplied by the university.', at: [-50.2, 3.0, 0] },
      { id: 'panels', label: 'Timeline panels', text: 'Blank, labeled placeholder panels — nothing is claimed.', at: [-50.2, 1.8, -6] },
    ],
  },
];

export const tourStops: TourStop[] = tour.stops.map((s) => {
  const a = authored.find((x) => x.id === s.id);
  if (!a) throw new Error(`Missing authored data for tour stop ${s.id}`);
  return { ...a, name: s.name, zone: s.zone, requiredDetails: s.requiredDetails, nextSuggested: s.nextSuggested };
});

export function stopById(id: string | null | undefined): TourStop | undefined {
  return tourStops.find((s) => s.id === id);
}
