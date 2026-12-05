// SINGLE SOURCE of architectural layout. Geometry, walk surfaces, collision, mini-map and tour
// stops are all derived from these numbers. All dimensions are conceptual modeling assumptions
// in meters, not survey, code-reviewed or engineered values.
//
// Local frame: origin = field center at finished grade. +X east, +Y up, +Z south (north = -Z).

export type Level = 'ground' | 'stands' | 'press';
export type Rect = [number, number, number, number]; // x0, z0, x1, z1 (x0<x1, z0<z1)

export const FIELD = {
  pitchW: 68, // soccer pitch width (x)
  pitchL: 105, // soccer pitch length (z)
  surf: [-38, -58.5, 38, 58.5] as Rect, // synthetic surface incl. runoff
};

/** Football is the primary layout: 120 × 53⅓ yd including two 10-yard end zones (college dimensions). */
export const FOOTBALL = {
  yd: 0.9144,
  halfW: 24.384, // sideline at x = ±halfW (53⅓ yd wide)
  goalZ: 45.72, // goal lines at z = ±50 yd
  endZ: 54.864, // end lines at z = ±60 yd
  hashX: 6.096, // hash marks 60 ft from each sideline
  post: { width: 5.639, crossbar: 3.048, upright: 9.144, offset: 1.83 }, // 18 ft 6 in apart, 10 ft crossbar, gooseneck behind the end line
};

/** Portable soccer goals are stowed behind the end lines when the field is set for football. */
export const SOCCER_GOALS_STOWED: [number, number][] = [[-14, -1], [14, -1], [-14, 1], [14, 1]].map(([x, s]) => [x, s * 56.6]) as [number, number][];

export const STAND = {
  walkwayY: 1.2,
  frontWallX: 39.4,
  walkX0: 39.6,
  rowX0: 42.0,
  tread: 0.8,
  rise: 0.36,
  rows: 20,
  rearX0: 58.0,
  rearX1: 59.6,
  halfLen: 28.6,
  blocks: 5,
  blockW: 10,
  aisleW: 1.2,
  seatsPerRow: 20,
  seatPitch: 0.5,
  accessibleBlock: 2,
};
export const REAR_Y = STAND.walkwayY + STAND.rise * STAND.rows; // 8.4

export function rowTopY(i: number): number {
  return STAND.walkwayY + STAND.rise * (i + 1);
}
export function blockZ0(b: number): number {
  return -STAND.halfLen + STAND.aisleW + b * (STAND.blockW + STAND.aisleW);
}
/** Aisle a (0..5) z-range. */
export function aisleRange(a: number): [number, number] {
  const z0 = -STAND.halfLen + a * (STAND.blockW + STAND.aisleW);
  return [z0, z0 + STAND.aisleW];
}
/** Ramp proxy height along an aisle (|x| in 42..58). Visible geometry is stepped. */
export function aisleY(absX: number): number {
  return STAND.walkwayY + Math.max(0, Math.min(16, absX - STAND.rowX0)) * (STAND.rise / STAND.tread);
}

export const CONCOURSE_X: [number, number] = [50, 60]; // |x|
export const UNDERSTAND_WALL_X = 50;

/** Seating configuration — the model's spectator positions are generated from this. */
export const SEATING = {
  stands: 2,
  blocks: STAND.blocks,
  rows: STAND.rows,
  positionsPerRow: STAND.seatsPerRow,
  accessiblePerStand: 10, // wheelchair positions on the front platform of the center block
  companionPerStand: 10, // companion seats in row 0 directly behind each wheelchair position
};
export const TOTAL_POSITIONS = SEATING.stands * SEATING.blocks * SEATING.rows * SEATING.positionsPerRow; // 4,000

export interface Room {
  id: string;
  name: string;
  level: Level;
  rect: Rect; // interior clear extents
  floorY: number;
  height: number;
  zone: 'public' | 'athletic' | 'media' | 'operations' | 'exterior';
  floor: string; // material key
  wall: string; // material key
  walkable: boolean;
  label?: string;
}

export interface Door {
  id: string;
  level: Level;
  rect: Rect; // opening footprint through the wall (walkable)
  floorY: number;
  height: number;
  label?: string;
  leaf?: 'open' | 'none';
  secured?: boolean;
}

export interface Wall {
  id: string;
  rect: Rect; // wall footprint (thickness included)
  y0: number;
  y1: number;
  kind: 'exterior' | 'partition' | 'glass' | 'understand';
  building: string;
}

// ---------- Buildings ----------
// West support building (WSB): behind the west concourse.
export const WSB: Rect = [-72.3, -28.6, -60.0, 28.6];
// Team wing (TW): north of the west stand.
export const TW: Rect = [-66.0, -58.0, -42.0, -28.6];
// East support building (ESB): behind the east concourse (exterior shell with service fronts).
export const ESB: Rect = [60.0, -28.6, 68.3, 28.6];
// Press box above the rear of the west stand, and its stair/elevator core.
export const PRESS: Rect = [-68.3, -9.3, -59.8, 9.3];
export const PRESS_FLOOR_Y = 10.0;
export const CORE_TOWER: Rect = [-68.0, -13.4, -62.0, -9.3];
export const BUILDING_H = 4.0; // single-storey clear height
export const ROOF_Y = 4.4;
export const TUNNEL_EXT: Rect = [-42.0, -45.6, -38.4, -40.4];


export const rooms: Room[] = [
  // West concourse: covered by the raked stand above; open to the south plaza.
  { id: 'concourse-w', name: 'West concourse', level: 'ground', rect: [-60.0, -28.6, -50.0, 29.6], floorY: 0, height: 4.4, zone: 'public', floor: 'concourseFloor', wall: 'concourseWall', walkable: true },
  { id: 'concourse-e', name: 'East concourse', level: 'ground', rect: [50.0, -29.6, 60.0, 29.6], floorY: 0, height: 4.4, zone: 'public', floor: 'concourseFloor', wall: 'concourseWall', walkable: true },
  // WSB rooms (interior x -72.0 .. -60.3)
  { id: 'women', name: "Women's restroom", level: 'ground', rect: [-72.0, 22.5, -60.3, 28.3], floorY: 0, height: BUILDING_H, zone: 'public', floor: 'tileFloor', wall: 'tileWall', walkable: true },
  { id: 'men', name: "Men's restroom", level: 'ground', rect: [-72.0, 16.5, -60.3, 22.3], floorY: 0, height: BUILDING_H, zone: 'public', floor: 'tileFloor', wall: 'tileWall', walkable: true },
  { id: 'concessions', name: 'Concession stand', level: 'ground', rect: [-72.0, 4.3, -60.3, 16.3], floorY: 0, height: BUILDING_H, zone: 'public', floor: 'quarryFloor', wall: 'whiteWall', walkable: true },
  { id: 'operations', name: 'Facility operations & mechanical', level: 'ground', rect: [-72.0, -8.1, -60.3, 4.1], floorY: 0, height: BUILDING_H, zone: 'operations', floor: 'sealedConcrete', wall: 'blockWall', walkable: true },
  { id: 'core', name: 'Stair & elevator core', level: 'ground', rect: [-72.0, -14.1, -60.3, -8.3], floorY: 0, height: BUILDING_H, zone: 'public', floor: 'concourseFloor', wall: 'whiteWall', walkable: true },
  { id: 'storage', name: 'Event & grounds storage', level: 'ground', rect: [-72.0, -28.3, -60.3, -14.3], floorY: 0, height: BUILDING_H, zone: 'operations', floor: 'sealedConcrete', wall: 'blockWall', walkable: true },
  // Team wing (interior x -65.7 .. -42.3, z -57.7 .. -28.9)
  { id: 'corridor', name: 'Team corridor', level: 'ground', rect: [-55.9, -57.7, -52.1, -28.9], floorY: 0, height: BUILDING_H, zone: 'athletic', floor: 'rubberFloor', wall: 'navyWall', walkable: true },
  { id: 'home', name: 'Home locker room', level: 'ground', rect: [-62.4, -44.0, -56.1, -28.9], floorY: 0, height: BUILDING_H, zone: 'athletic', floor: 'rubberFloor', wall: 'whiteWall', walkable: true },
  { id: 'home-wet', name: 'Home showers & WC', level: 'ground', rect: [-65.7, -44.0, -62.6, -28.9], floorY: 0, height: BUILDING_H, zone: 'athletic', floor: 'tileFloor', wall: 'tileWall', walkable: false },
  { id: 'coaches', name: 'Coaches & officials room', level: 'ground', rect: [-65.7, -57.7, -56.1, -44.2], floorY: 0, height: BUILDING_H, zone: 'athletic', floor: 'carpetFloor', wall: 'whiteWall', walkable: true },
  { id: 'training', name: 'Athletic training & equipment', level: 'ground', rect: [-51.9, -40.4, -42.3, -28.9], floorY: 0, height: BUILDING_H, zone: 'athletic', floor: 'rubberFloor', wall: 'whiteWall', walkable: true },
  { id: 'tunnel', name: 'Team tunnel', level: 'ground', rect: [-51.9, -45.4, -38.4, -40.6], floorY: 0, height: 3.0, zone: 'athletic', floor: 'rubberFloor', wall: 'navyWall', walkable: true },
  { id: 'visitor', name: 'Visitor locker room', level: 'ground', rect: [-51.9, -57.7, -45.7, -45.6], floorY: 0, height: BUILDING_H, zone: 'athletic', floor: 'grayRubber', wall: 'grayWall', walkable: true },
  { id: 'visitor-wet', name: 'Visitor showers & WC', level: 'ground', rect: [-45.5, -57.7, -42.3, -45.6], floorY: 0, height: BUILDING_H, zone: 'athletic', floor: 'tileFloor', wall: 'tileWall', walkable: false },
  // Press level
  { id: 'press-lobby', name: 'Press level lobby', level: 'press', rect: [-67.7, -13.1, -62.3, -9.3], floorY: PRESS_FLOOR_Y, height: 3.0, zone: 'media', floor: 'carpetFloor', wall: 'whiteWall', walkable: true },
  { id: 'press-corridor', name: 'Press box corridor', level: 'press', rect: [-68.0, -9.0, -66.4, 9.0], floorY: PRESS_FLOOR_Y, height: 3.0, zone: 'media', floor: 'carpetFloor', wall: 'whiteWall', walkable: true },
  { id: 'press-pa', name: 'PA & game control booth', level: 'press', rect: [-66.2, -9.0, -60.1, -4.6], floorY: PRESS_FLOOR_Y, height: 3.0, zone: 'media', floor: 'carpetFloor', wall: 'whiteWall', walkable: true },
  { id: 'press-media', name: 'Press box media room', level: 'press', rect: [-66.2, -4.4, -60.1, 4.4], floorY: PRESS_FLOOR_Y, height: 3.0, zone: 'media', floor: 'carpetFloor', wall: 'whiteWall', walkable: true },
  { id: 'press-broadcast', name: 'Broadcast booth', level: 'press', rect: [-66.2, 4.6, -60.1, 9.0], floorY: PRESS_FLOOR_Y, height: 3.0, zone: 'media', floor: 'carpetFloor', wall: 'whiteWall', walkable: true },
];

export const doors: Door[] = [
  // WSB front wall (x -60.3..-60.0) onto the west concourse
  { id: 'd-women', level: 'ground', rect: [-60.4, 24.3, -59.9, 25.9], floorY: 0, height: 2.4, label: 'Women', leaf: 'none' },
  { id: 'd-men', level: 'ground', rect: [-60.4, 18.3, -59.9, 19.9], floorY: 0, height: 2.4, label: 'Men', leaf: 'none' },
  { id: 'd-conc', level: 'ground', rect: [-60.4, 14.6, -59.9, 15.8], floorY: 0, height: 2.2, label: 'Staff', leaf: 'open' },
  { id: 'd-ops', level: 'ground', rect: [-60.4, -1.7, -59.9, -0.3], floorY: 0, height: 2.2, label: 'Facility operations · staff only', leaf: 'open', secured: true },
  { id: 'd-core', level: 'ground', rect: [-60.4, -12.1, -59.9, -10.3], floorY: 0, height: 2.4, label: 'Elevator · Press level', leaf: 'none' },
  { id: 'd-storage', level: 'ground', rect: [-60.4, -20.9, -59.9, -19.1], floorY: 0, height: 2.4, label: 'Storage · staff only', leaf: 'open', secured: true },
  // Team wing
  { id: 'd-team', level: 'ground', rect: [-54.9, -29.0, -53.1, -28.5], floorY: 0, height: 2.4, label: 'Team & staff only', leaf: 'open', secured: true },
  { id: 'd-home', level: 'ground', rect: [-56.2, -36.9, -55.8, -35.1], floorY: 0, height: 2.4, label: 'Home', leaf: 'open' },
  { id: 'd-coaches', level: 'ground', rect: [-56.2, -51.6, -55.8, -50.4], floorY: 0, height: 2.2, label: 'Coaches', leaf: 'open' },
  { id: 'd-training', level: 'ground', rect: [-52.2, -32.9, -51.8, -31.1], floorY: 0, height: 2.4, label: 'Athletic training', leaf: 'open' },
  { id: 'd-tunnel', level: 'ground', rect: [-52.2, -45.4, -51.8, -40.6], floorY: 0, height: 3.0, leaf: 'none' },
  { id: 'd-visitor', level: 'ground', rect: [-52.2, -52.9, -51.8, -51.1], floorY: 0, height: 2.4, label: 'Visitors', leaf: 'open' },
  { id: 'd-team-ext', level: 'ground', rect: [-54.9, -58.1, -53.1, -57.6], floorY: 0, height: 2.4, label: 'Team entrance', leaf: 'open', secured: true },
  { id: 'd-tunnel-ext', level: 'ground', rect: [-42.4, -45.4, -41.9, -40.6], floorY: 0, height: 3.0, leaf: 'none' },
  // Press level
  { id: 'd-press-lobby', level: 'press', rect: [-67.9, -9.4, -66.5, -8.9], floorY: PRESS_FLOOR_Y, height: 2.2, leaf: 'open' },
  { id: 'd-press-pa', level: 'press', rect: [-66.5, -7.4, -66.1, -6.2], floorY: PRESS_FLOOR_Y, height: 2.2, leaf: 'open' },
  { id: 'd-press-media', level: 'press', rect: [-66.5, -1.0, -66.1, 1.0], floorY: PRESS_FLOOR_Y, height: 2.2, leaf: 'none' },
  { id: 'd-press-bc', level: 'press', rect: [-66.5, 6.2, -66.1, 7.4], floorY: PRESS_FLOOR_Y, height: 2.2, leaf: 'open' },
];

/** Walls with door openings removed are generated in geometry from these footprints. */
export const walls: Wall[] = [
  // WSB shell
  { id: 'wsb-front', rect: [-60.3, -28.6, -60.0, 28.6], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'wsb' },
  { id: 'wsb-back', rect: [-72.3, -28.6, -72.0, 28.6], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'wsb' },
  { id: 'wsb-south', rect: [-72.3, 28.3, -60.0, 28.6], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'wsb' },
  { id: 'wsb-north', rect: [-72.3, -28.6, -60.0, -28.3], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'wsb' },
  { id: 'wsb-p1', rect: [-72.0, 22.3, -60.3, 22.5], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'wsb' },
  { id: 'wsb-p2', rect: [-72.0, 16.3, -60.3, 16.5], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'wsb' },
  { id: 'wsb-p3', rect: [-72.0, 4.1, -60.3, 4.3], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'wsb' },
  { id: 'wsb-p4', rect: [-72.0, -8.3, -60.3, -8.1], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'wsb' },
  { id: 'wsb-p5', rect: [-72.0, -14.3, -60.3, -14.1], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'wsb' },
  // Team wing shell
  { id: 'tw-south', rect: [-66.0, -28.9, -42.0, -28.6], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'tw' },
  { id: 'tw-north', rect: [-66.0, -58.0, -42.0, -57.7], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'tw' },
  { id: 'tw-west', rect: [-66.0, -58.0, -65.7, -28.6], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'tw' },
  { id: 'tw-east', rect: [-42.3, -58.0, -42.0, -28.6], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'tw' },
  { id: 'tw-cw', rect: [-56.1, -57.7, -55.9, -28.9], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'tw' },
  { id: 'tw-ce', rect: [-52.1, -57.7, -51.9, -28.9], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'tw' },
  { id: 'tw-home-coach', rect: [-65.7, -44.2, -56.1, -44.0], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'tw' },
  { id: 'tw-home-wet', rect: [-62.6, -44.0, -62.4, -28.9], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'tw' },
  { id: 'tw-train-tun', rect: [-51.9, -40.6, -42.3, -40.4], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'tw' },
  { id: 'tw-tun-vis', rect: [-51.9, -45.6, -42.3, -45.4], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'tw' },
  { id: 'tw-vis-wet', rect: [-45.7, -57.7, -45.5, -45.6], y0: 0, y1: BUILDING_H, kind: 'partition', building: 'tw' },
  // Exterior team tunnel walls
  { id: 'tun-n', rect: [-42.0, -45.6, -38.4, -45.4], y0: 0, y1: 3.2, kind: 'exterior', building: 'tunnel' },
  { id: 'tun-s', rect: [-42.0, -40.6, -38.4, -40.4], y0: 0, y1: 3.2, kind: 'exterior', building: 'tunnel' },
  // ESB shell (not enterable)
  { id: 'esb-front', rect: [60.0, -28.6, 60.3, 28.6], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'esb' },
  { id: 'esb-back', rect: [68.0, -28.6, 68.3, 28.6], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'esb' },
  { id: 'esb-south', rect: [60.0, 28.3, 68.3, 28.6], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'esb' },
  { id: 'esb-north', rect: [60.0, -28.6, 68.3, -28.3], y0: 0, y1: ROOF_Y, kind: 'exterior', building: 'esb' },
  // Under-stand closure walls facing the concourses
  { id: 'us-w', rect: [-50.0, -28.6, -49.7, 28.6], y0: 0, y1: 4.5, kind: 'understand', building: 'stand-w' },
  { id: 'us-e', rect: [49.7, -28.6, 50.0, 28.6], y0: 0, y1: 4.5, kind: 'understand', building: 'stand-e' },
  // Press box (floor 10.0) and core lobby
  { id: 'pb-back', rect: [-68.3, -9.3, -68.0, 9.3], y0: PRESS_FLOOR_Y, y1: 13.2, kind: 'exterior', building: 'press' },
  { id: 'pb-south', rect: [-68.3, 9.0, -59.8, 9.3], y0: PRESS_FLOOR_Y, y1: 13.2, kind: 'exterior', building: 'press' },
  { id: 'pb-north', rect: [-68.3, -9.3, -59.8, -9.0], y0: PRESS_FLOOR_Y, y1: 13.2, kind: 'exterior', building: 'press' },
  { id: 'pb-glass', rect: [-60.1, -9.0, -59.8, 9.0], y0: PRESS_FLOOR_Y, y1: 13.2, kind: 'glass', building: 'press' },
  { id: 'pb-corr', rect: [-66.4, -9.0, -66.2, 9.0], y0: PRESS_FLOOR_Y, y1: 13.0, kind: 'partition', building: 'press' },
  { id: 'pb-g1', rect: [-66.2, -4.6, -60.1, -4.4], y0: PRESS_FLOOR_Y, y1: 13.0, kind: 'glass', building: 'press' },
  { id: 'pb-g2', rect: [-66.2, 4.4, -60.1, 4.6], y0: PRESS_FLOOR_Y, y1: 13.0, kind: 'glass', building: 'press' },
  { id: 'core-w', rect: [-68.0, -13.4, -67.7, -9.3], y0: ROOF_Y, y1: 13.4, kind: 'exterior', building: 'core' },
  { id: 'core-e', rect: [-62.3, -13.4, -62.0, -9.3], y0: ROOF_Y, y1: 13.4, kind: 'exterior', building: 'core' },
  { id: 'core-n', rect: [-68.0, -13.4, -62.0, -13.1], y0: ROOF_Y, y1: 13.4, kind: 'exterior', building: 'core' },
];

/** Openings that are not walkable (service counters, windows). y-range is the opening. */
export const openings: { wallId: string; rect: Rect; y0: number; y1: number; kind: 'counter' | 'window' }[] = [
  { wallId: 'wsb-front', rect: [-60.4, 5.6, -59.9, 13.6], y0: 1.0, y1: 2.5, kind: 'counter' },
  { wallId: 'pb-glass', rect: [-60.2, -8.9, -59.7, 8.9], y0: 10.78, y1: 12.95, kind: 'window' },
  { wallId: 'esb-front', rect: [59.9, -5.0, 60.4, 5.0], y0: 1.0, y1: 2.5, kind: 'counter' },
  { wallId: 'tw-east', rect: [-42.4, -38.5, -41.9, -30.5], y0: 1.4, y1: 3.2, kind: 'window' },
  { wallId: 'wsb-south', rect: [-71.5, 28.2, -60.8, 28.7], y0: 3.0, y1: 3.8, kind: 'window' },
];

// ---------- Site context (schematic; see docs/assumptions.md) ----------
export const WORK_LIMITS: Rect = [-88, -82, 76, 68];
export const PLAZA: Rect = [-78, 31, -44, 56];
export const CAMPUS_PATH: Rect = [-66, 56, -58, 150];
export const SOUTH_PATH: Rect = [-44, 60, 62, 64];
export const EAST_PATH: Rect = [58, 28.6, 62, 64];
export const LAYDOWN: Rect = [52, -82, 88, -62];
export const LIGHT_TOWERS: [number, number][] = [[-46, -66], [46, -66], [-46, 66], [46, 66]];
export const SCOREBOARD = { x: 0, z: -74, w: 14, h: 6, base: 5 };
export const EXPANSION_RESERVE: Rect = [-22, -71, 22, -61];

/** Ground-level solid footprints (exterior collision). Interior rooms/doors override these. */
export const groundObstacles: Rect[] = [
  WSB,
  TW,
  ESB,
  [-59.6, -28.6, -39.4, 28.6], // west stand structure
  [39.4, -28.6, 59.6, 28.6], // east stand structure
  [-51.0, 28.6, -39.6, 30.6], // west accessible ramp (where > 0.45 m high)
  [39.6, 28.6, 51.0, 30.6], // east accessible ramp
  [-41.9, -30.0, -39.6, -28.6], // north stairs (upper part)
  [39.6, -30.0, 41.9, -28.6],
  [-42.0, -45.6, -38.4, -45.4], // tunnel walls
  [-42.0, -40.6, -38.4, -40.4],
  ...LIGHT_TOWERS.map(([x, z]) => [x - 1.2, z - 1.2, x + 1.2, z + 1.2] as Rect),
  [-6.6, -74.6, -5.4, -73.4], // scoreboard posts
  [5.4, -74.6, 6.6, -73.4],
  [-72.5, 38.0, -69.5, 41.0], // ticket booth
  [-66.0, 48.4, -56.0, 49.6], // entry monument sign
  // plaza planters
  [-76.0, 44.0, -73.0, 47.0], [-49.0, 44.0, -46.0, 47.0],
  // gate pillars along z = 34
  ...[-77.5, -71.5, -65.5, -59.5, -53.5, -47.5].map((x) => [x - 0.4, 33.6, x + 0.4, 34.4] as Rect),
  // football goalpost bases (behind the end lines) and stowed soccer goals
  [-0.45, -57.15, 0.45, -56.25], [-0.45, 56.25, 0.45, 57.15],
  [-17.9, -58.2, -10.1, -56.5], [10.1, -58.2, 17.9, -56.5], [-17.9, 56.5, -10.1, 58.2], [10.1, 56.5, 17.9, 58.2],
  // team benches (west sideline)
  [-37.6, -18.0, -36.4, -8.0], [-37.6, 8.0, -36.4, 18.0],
];

/** Furniture / fixtures that block walking inside rooms (level-specific). */
export const furniture: { level: Level; rect: Rect; room: string }[] = [
  // Concession: back counter, island, cooler, shelves
  { level: 'ground', room: 'concessions', rect: [-63.6, 5.6, -62.9, 13.6] },
  { level: 'ground', room: 'concessions', rect: [-67.6, 8.0, -66.0, 12.0] },
  { level: 'ground', room: 'concessions', rect: [-72.0, 4.3, -68.2, 7.4] },
  { level: 'ground', room: 'concessions', rect: [-72.0, 7.6, -71.3, 16.3] },
  { level: 'ground', room: 'concessions', rect: [-60.9, 5.6, -60.3, 13.6] }, // service counter
  // Restrooms: stalls & sinks
  { level: 'ground', room: 'women', rect: [-72.0, 26.4, -63.6, 28.3] },
  { level: 'ground', room: 'women', rect: [-70.6, 22.5, -64.4, 23.2] },
  { level: 'ground', room: 'men', rect: [-72.0, 20.4, -65.0, 22.3] },
  { level: 'ground', room: 'men', rect: [-70.6, 16.5, -64.6, 17.1] },
  { level: 'ground', room: 'men', rect: [-64.0, 16.5, -61.2, 17.0] },
  // Operations: AHU, switchgear, water heater, control desk
  { level: 'ground', room: 'operations', rect: [-72.0, -7.8, -67.4, -3.0] },
  { level: 'ground', room: 'operations', rect: [-72.0, -1.6, -70.9, 3.8] },
  { level: 'ground', room: 'operations', rect: [-69.6, 2.6, -64.4, 4.1] },
  { level: 'ground', room: 'operations', rect: [-63.4, -8.1, -61.4, -6.7] },
  // Storage shelving
  { level: 'ground', room: 'storage', rect: [-72.0, -28.3, -70.8, -14.3] },
  { level: 'ground', room: 'storage', rect: [-67.8, -26.0, -66.6, -16.0] },
  { level: 'ground', room: 'storage', rect: [-64.2, -26.0, -63.0, -16.0] },
  // Core: elevator & stair
  { level: 'ground', room: 'core', rect: [-72.0, -14.1, -67.8, -8.3] },
  // Home locker: lockers on three walls, center bench pair
  { level: 'ground', room: 'home', rect: [-62.4, -44.0, -61.8, -28.9] },
  { level: 'ground', room: 'home', rect: [-62.4, -44.0, -56.1, -43.4] },
  { level: 'ground', room: 'home', rect: [-62.4, -29.5, -56.1, -28.9] },
  { level: 'ground', room: 'home', rect: [-59.9, -41.0, -58.5, -32.0] },
  // Coaches
  { level: 'ground', room: 'coaches', rect: [-63.0, -54.0, -59.0, -50.0] },
  // Visitor locker: lockers along two walls, two benches
  { level: 'ground', room: 'visitor', rect: [-51.9, -57.7, -45.7, -57.1] },
  { level: 'ground', room: 'visitor', rect: [-46.3, -57.7, -45.7, -45.6] },
  { level: 'ground', room: 'visitor', rect: [-50.2, -55.2, -48.6, -48.8] },
  // Training: tables, shelving, carts
  { level: 'ground', room: 'training', rect: [-49.6, -39.0, -47.6, -37.0] },
  { level: 'ground', room: 'training', rect: [-49.6, -35.6, -47.6, -33.6] },
  { level: 'ground', room: 'training', rect: [-42.9, -40.4, -42.3, -30.0] },
  { level: 'ground', room: 'training', rect: [-45.4, -40.4, -43.6, -38.4] },
  // Press: desks
  { level: 'press', room: 'press-media', rect: [-61.0, -4.2, -60.1, 4.2] },
  { level: 'press', room: 'press-media', rect: [-63.6, -2.8, -62.8, 2.8] },
  { level: 'press', room: 'press-pa', rect: [-61.0, -8.8, -60.1, -4.8] },
  { level: 'press', room: 'press-broadcast', rect: [-61.0, 4.8, -60.1, 8.8] },
  { level: 'press', room: 'press-broadcast', rect: [-64.0, 6.6, -62.8, 7.8] },
];

// Stand columns standing in the concourses (|x| = 54 and 58 on every frame line).
for (const side of [-1, 1]) {
  for (let k = 0; k <= 10; k++) {
    const z = -STAND.halfLen + k * 5.72;
    for (const ax of [54, 58]) furniture.push({ level: 'ground', room: side < 0 ? 'concourse-w' : 'concourse-e', rect: [side * ax - 0.15, z - 0.15, side * ax + 0.15, z + 0.15] as Rect });
  }
}

/** Elevated walk surfaces with explicit height functions (ramp proxies for stairs). */
export interface Surface {
  id: string;
  level: Level;
  rect: Rect;
  zone: string;
  y: (x: number, z: number) => number;
  /** Shrink per side [x0, z0, x1, z1] for rails/seat rows; connecting edges stay open. */
  pad?: Rect;
}

function standSurfaces(side: -1 | 1, name: 'west' | 'east'): Surface[] {
  const sx = (a: number, b: number): [number, number] => (side < 0 ? [-b, -a] : [a, b]);
  const out: Surface[] = [];
  // pad helper: field-side / rear-side of a stand mirror with the side.
  const padX = (fieldSide: number, rearSide: number, z0 = 0, z1 = 0): Rect => (side < 0 ? [rearSide, z0, fieldSide, z1] : [fieldSide, z0, rearSide, z1]);
  const [wx0, wx1] = sx(STAND.walkX0, STAND.rowX0);
  out.push({ id: `${name}-front-walk`, level: 'stands', rect: [wx0, -STAND.halfLen, wx1, STAND.halfLen], zone: 'spectator', y: () => STAND.walkwayY, pad: padX(0.3, 0.0) });
  const [rx0, rx1] = sx(STAND.rearX0, STAND.rearX1);
  out.push({ id: `${name}-rear-walk`, level: 'stands', rect: [rx0, -STAND.halfLen, rx1, STAND.halfLen], zone: 'spectator', y: () => REAR_Y, pad: padX(0, 0.3, 0.3, 0.3) });
  for (let a = 0; a <= STAND.blocks; a++) {
    const [z0, z1] = aisleRange(a);
    const [ax0, ax1] = sx(STAND.rowX0 - 0.1, STAND.rearX0 + 0.1);
    out.push({ id: `${name}-aisle-${a}`, level: 'stands', rect: [ax0, z0, ax1, z1], zone: 'spectator', y: (x) => aisleY(Math.abs(x)), pad: [0, a === 0 ? 0.3 : 0.2, 0, a === STAND.blocks ? 0.3 : 0.2] });
  }
  // Accessible ramp along the south end of the stand: 1:12 from the walkway down to grade.
  const [px0, px1] = sx(STAND.walkX0, STAND.rowX0 + 14.4);
  out.push({
    id: `${name}-ramp`, level: 'stands', rect: [px0, STAND.halfLen, px1, STAND.halfLen + 2.0], zone: 'spectator', pad: padX(0.3, 0, 0, 0.3),
    y: (x) => {
      const ax = Math.abs(x);
      return ax <= STAND.rowX0 ? STAND.walkwayY : Math.max(0, STAND.walkwayY * (1 - (ax - STAND.rowX0) / 14.4));
    },
  });
  // North stair (ramp proxy) down to grade.
  const [nx0, nx1] = sx(STAND.walkX0, STAND.rowX0 - 0.1);
  out.push({
    id: `${name}-north-stair`, level: 'stands', rect: [nx0, -STAND.halfLen - 2.4, nx1, -STAND.halfLen], zone: 'spectator', pad: padX(0.3, 0.2),
    y: (_x, z) => Math.max(0, Math.min(STAND.walkwayY, STAND.walkwayY * (1 - (-STAND.halfLen - z) / 2.4))),
  });
  return out;
}

export const surfaces: Surface[] = [...standSurfaces(-1, 'west'), ...standSurfaces(1, 'east')];

/** Explicit vertical transitions (conceptual stair + elevator core). */
export const verticalLinks = [
  { id: 'core-elevator', label: 'Elevator / stair to press level (conceptual)', a: { x: -64.5, y: 0, z: -11.2 }, b: { x: -64.5, y: PRESS_FLOOR_Y, z: -11.2 } },
];

/** World bounds for exterior walking and the nav grid. */
export const NAV_BOUNDS: Rect = [-92, -90, 82, 72];

export function insideRect(r: Rect, x: number, z: number, pad = 0): boolean {
  return x >= r[0] + pad && x <= r[2] - pad && z >= r[1] + pad && z <= r[3] - pad;
}
