// Smooth, collision-safe following of a validated walk route.
//
// The camera position always stays on the validated A* polyline (so it can never leave a walk
// surface), while speed and heading are shaped for comfort: it turns to face where it is going
// before it moves, looks a few meters ahead along the route, eases into and out of corners, slows
// on stairs, ramps and doorways, and rides the elevator behind a fade instead of passing through
// floors. Pure math — no three.js or React — so it is unit-tested directly.

import { SMOOTH_STEP, segmentWalkable, surfaceFrom, walkSurfacesAt, type PathPoint } from './navGraph';

export const GUIDE = {
  accel: 9.0, // m/s², both speeding up and braking
  slope: 3.0, // m/s on stairs and ramps
  door: 4.2, // m/s through doorways
  cornerMin: 2.25, // m/s through the sharpest turns
  creep: 0.3, // m/s minimum while approaching a stop, so arrival is guaranteed
  maxTurn: 4.2, // rad/s, heading change limit (about 240°/s)
  turnInPlace: 0.45, // rad: larger heading errors are corrected before moving off
  lookAhead: 3.2, // m along the route
  sample: 0.3, // m between speed-limit samples
  fade: 0.25, // s, elevator door fade
  ride: 0.95, // s, elevator travel while faded
};

/** Cruise speed for a guided transfer of a given route length (m/s). */
export function guidedCruise(length: number): number {
  return Math.max(3.6, Math.min(7.8, (length * 1.5) / 7));
}

interface Leg {
  pts: PathPoint[];
  cum: number[]; // cumulative horizontal distance at each vertex
  yaw: number[]; // heading of segment i (from vertex i-1 to i), index 1..n-1
  turn: number[]; // signed heading change at vertex i (1..n-2)
  total: number;
  ss: Float32Array; // sample positions along the leg
  limit: Float32Array; // speed limit at each sample
  slope: Uint8Array; // 1 where the floor changes height (stairs, ramps)
  ys: Float32Array; // floor height at each sample
  /** Long legs are shortened: the middle stretch [skipFrom, skipTo] is crossed behind a brief fade. */
  skipFrom: number;
  skipTo: number;
}

export interface Route {
  legs: Leg[];
  rides: { from: PathPoint; to: PathPoint; label: string }[]; // ride k connects leg k → leg k+1
  leg: number;
  s: number;
  v: number;
  cruise: number;
  phase: 'turn' | 'walk' | 'ride' | 'jump' | 'done';
  t: number; // phase timer (ride / jump)
  y: number;
  hopT: number; // timer while crossing a shortened stretch (-1 when not hopping)
}

export interface Pose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

export interface StepResult {
  /** Veil opacity to apply (0–1) or null when the route does not control the veil this frame. */
  veil: number | null;
  /** Label to show on the veil (elevator), or null. */
  label: string | null;
  done: boolean;
  /** Current speed (m/s), for tests and the HUD. */
  speed: number;
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Turns sharper than this (rad) stop at the corner and turn in place instead of curving through it. */
const SHARP = 1.05;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

function pointAt(leg: Leg, s: number): { x: number; z: number; i: number } {
  const d = clamp(s, 0, leg.total);
  let i = 1;
  while (i < leg.pts.length - 1 && leg.cum[i] < d) i++;
  const a = leg.pts[i - 1];
  const b = leg.pts[i];
  const segLen = leg.cum[i] - leg.cum[i - 1];
  const t = segLen > 1e-6 ? (d - leg.cum[i - 1]) / segLen : 1;
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, i };
}

function buildLeg(pts: PathPoint[], cruise: number): Leg {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const total = cum[cum.length - 1];
  const yaw = [0];
  for (let i = 1; i < pts.length; i++) yaw.push(Math.atan2(-(pts[i].x - pts[i - 1].x), -(pts[i].z - pts[i - 1].z)));
  if (pts.length > 1) yaw[0] = yaw[1];
  const turn = pts.map((_, i) => (i > 0 && i < pts.length - 1 ? wrap(yaw[i + 1] - yaw[i]) : 0));
  const n = Math.max(2, Math.ceil(total / GUIDE.sample) + 1);
  const ss = new Float32Array(n);
  const limit = new Float32Array(n);
  const slope = new Uint8Array(n);
  const ys = new Float32Array(n);
  const leg: Leg = { pts, cum, yaw, turn, total, ss, limit, slope, ys, skipFrom: Infinity, skipTo: Infinity };
  let y = pts[0].y;
  let prevY = y;
  for (let k = 0; k < n; k++) {
    const s = (total * k) / (n - 1);
    ss[k] = s;
    const p = pointAt(leg, s);
    const h = surfaceFrom(p.x, p.z, y);
    if (h) y = h.y;
    let lim = cruise;
    if (k > 0 && Math.abs(y - prevY) > 0.01) {
      slope[k] = 1;
      slope[k - 1] = 1;
    }
    if (walkSurfacesAt(p.x, p.z).some((w) => w.zone === 'door' && Math.abs(w.y - y) < 0.3)) lim = Math.min(lim, GUIDE.door);
    limit[k] = lim;
    ys[k] = y;
    prevY = y;
  }
  for (let k = 0; k < n; k++) if (slope[k]) limit[k] = Math.min(limit[k], GUIDE.slope);
  // Gentle corners: slow in proportion to the turn angle within ~1 m of the vertex.
  // Sharp corners (> SHARP) are full stops with a turn in place, handled in stepRoute.
  for (let i = 1; i < pts.length - 1; i++) {
    const th = Math.abs(turn[i]);
    if (th < 0.08) continue;
    const vc = th > SHARP ? GUIDE.cornerMin : clamp(cruise * (1 - th / 1.6), GUIDE.cornerMin, cruise);
    for (let k = 0; k < n; k++) if (Math.abs(ss[k] - cum[i]) < 1.1) limit[k] = Math.min(limit[k], vc);
  }
  limit[n - 1] = 0;
  return leg;
}

/**
 * Remove short zig-zags (grid snapping near the start and end, near-duplicate vertices) where the
 * straight connection is itself validated as walkable. Never touches elevator links.
 */
export function tidyPath(path: PathPoint[]): PathPoint[] {
  const pts = path.slice();
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const c = pts[i + 1];
      if (b.link || c.link) continue;
      const ab = Math.hypot(b.x - a.x, b.z - a.z);
      const bc = Math.hypot(c.x - b.x, c.z - b.z);
      const turn = Math.abs(wrap(Math.atan2(c.z - b.z, c.x - b.x) - Math.atan2(b.z - a.z, b.x - a.x)));
      if ((ab < 0.75 || bc < 0.75 || turn > 2.2) && segmentWalkable(a, c, SMOOTH_STEP)) {
        pts.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  return pts;
}

/** Legs longer than this are shortened (guided transfers only). */
export const HOP = { over: 60, keepStart: 10, keepEnd: 24, fade: 0.25, hold: 0.13 };

/** Split a validated path at elevator links and precompute speed limits. */
export function planRoute(rawPath: PathPoint[], cruise: number, opts: { compress?: boolean } = {}): Route {
  const path = tidyPath(rawPath);
  const legs: Leg[] = [];
  const rides: Route['rides'] = [];
  let cur: PathPoint[] = [path[0]];
  for (let i = 1; i < path.length; i++) {
    if (path[i].link) {
      legs.push(buildLeg(cur.length > 1 ? cur : [cur[0], cur[0]], cruise));
      rides.push({ from: path[i - 1], to: path[i], label: path[i].link ?? 'Elevator' });
      cur = [path[i]];
    } else cur.push(path[i]);
  }
  legs.push(buildLeg(cur.length > 1 ? cur : [cur[0], cur[0]], cruise));
  if (opts.compress)
    for (const leg of legs)
      if (leg.total > HOP.over) {
        leg.skipFrom = HOP.keepStart;
        leg.skipTo = leg.total - HOP.keepEnd;
      }
  return { legs, rides, leg: 0, s: 0, v: 0, cruise, phase: 'turn', t: 0, y: path[0].y, hopT: -1 };
}

/** Walking length after compression (for choosing a cruise speed). */
export function walkedLength(path: PathPoint[]): number {
  let L = 0;
  let leg = 0;
  for (let i = 1; i < path.length; i++) {
    if (path[i].link) {
      L += leg > HOP.over ? HOP.keepStart + HOP.keepEnd : leg;
      leg = 0;
    } else leg += Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z);
  }
  return L + (leg > HOP.over ? HOP.keepStart + HOP.keepEnd : leg);
}

export function routeEnd(r: Route): PathPoint {
  const last = r.legs[r.legs.length - 1];
  return last.pts[last.pts.length - 1];
}

/** Jump to the end of the route behind a short fade (used by "Skip"). */
export function skipRoute(r: Route) {
  if (r.phase === 'done') return;
  r.phase = 'jump';
  r.t = 0;
}

function turnToward(P: Pose, yaw: number, dt: number): number {
  const d = wrap(yaw - P.yaw);
  P.yaw = wrap(P.yaw + clamp(d * Math.min(1, dt * 5), -GUIDE.maxTurn * dt, GUIDE.maxTurn * dt));
  return Math.abs(wrap(yaw - P.yaw));
}

function sampledY(leg: Leg, s: number): number {
  const n = leg.ss.length;
  const f = (clamp(s, 0, leg.total) / Math.max(1e-6, leg.total)) * (n - 1);
  const k = Math.min(n - 2, Math.floor(f));
  return leg.ys[k] + (leg.ys[k + 1] - leg.ys[k]) * (f - k);
}

function placeOnLeg(r: Route, leg: Leg, P: Pose) {
  const p = pointAt(leg, r.s);
  const yi = sampledY(leg, r.s);
  // Follow the real floor; across centimetre slivers between surfaces, fall back to the sampled profile.
  const h = surfaceFrom(p.x, p.z, r.y) ?? surfaceFrom(p.x, p.z, yi);
  r.y = h && Math.abs(h.y - yi) < 0.5 ? h.y : yi;
  P.x = p.x;
  P.z = p.z;
  P.y = r.y;
}

/** Advance the route by dt seconds, updating the pose in place. */
export function stepRoute(r: Route, P: Pose, dt: number): StepResult {
  if (r.phase === 'done') return { veil: null, label: null, done: true, speed: 0 };

  if (r.phase === 'jump') {
    r.t += dt;
    const f = 0.3;
    if (r.t >= f && r.leg !== -1) {
      const end = routeEnd(r);
      P.x = end.x;
      P.y = end.y;
      P.z = end.z;
      r.y = end.y;
      r.leg = -1; // moved; now fading back in
    }
    if (r.t >= 2 * f) {
      r.phase = 'done';
      return { veil: 0, label: null, done: true, speed: 0 };
    }
    return { veil: r.t < f ? r.t / f : 1 - (r.t - f) / f, label: null, done: false, speed: 0 };
  }

  if (r.phase === 'ride') {
    const ride = r.rides[r.leg];
    r.t += dt;
    const T = GUIDE.fade * 2 + GUIDE.ride;
    // Finish moving 0.15 s before the fade-out starts, so the last position change always happens
    // under a full veil, even with frame times up to the 0.1 s step clamp.
    const k = clamp((r.t - GUIDE.fade) / Math.max(0.2, GUIDE.ride - 0.15), 0, 1);
    const e = smooth(k);
    P.x = ride.from.x + (ride.to.x - ride.from.x) * e;
    P.z = ride.from.z + (ride.to.z - ride.from.z) * e;
    P.y = ride.from.y + (ride.to.y - ride.from.y) * e;
    r.y = P.y;
    const veil = r.t < GUIDE.fade ? r.t / GUIDE.fade : r.t < GUIDE.fade + GUIDE.ride ? 1 : clamp(1 - (r.t - GUIDE.fade - GUIDE.ride) / GUIDE.fade, 0, 1);
    if (r.t >= T) {
      r.leg++;
      r.s = 0;
      r.v = 0;
      r.y = ride.to.y;
      r.phase = 'turn';
      return { veil: 0, label: null, done: false, speed: 0 };
    }
    return { veil, label: ride.label, done: false, speed: 0 };
  }

  const leg = r.legs[r.leg];
  const last = leg.pts.length - 1;
  // Segment we are on (at a vertex, the one we are about to enter).
  let seg = 1;
  while (seg < last && leg.cum[seg] <= r.s + 1e-6) seg++;
  const dirYaw = leg.yaw[seg];

  // Heading: the direction of travel, eased through gentle corners (half the turn before the
  // vertex, half after). Sharp corners are taken by stopping and turning in place.
  const A = 0.6 + 0.5 * r.v;
  let want = dirYaw;
  const toV = leg.cum[seg] - r.s;
  const fromV = r.s - leg.cum[seg - 1];
  if (seg < last && Math.abs(leg.turn[seg]) <= SHARP && toV < A) want = dirYaw + leg.turn[seg] * 0.5 * (1 - toV / A);
  else if (seg > 1 && Math.abs(leg.turn[seg - 1]) <= SHARP && fromV < A) want = dirYaw - leg.turn[seg - 1] * 0.5 * (1 - fromV / A);
  turnToward(P, want, dt);
  const errMotion = Math.abs(wrap(P.yaw - dirYaw));

  // Pitch follows the floor ahead (look up the stairs, down the ramp).
  const ahead = pointAt(leg, Math.min(leg.total, r.s + 2));
  const aheadY = surfaceFrom(ahead.x, ahead.z, r.y)?.y ?? r.y;
  const dist = Math.hypot(ahead.x - P.x, ahead.z - P.z);
  const wantPitch = clamp(Math.atan2(aheadY - r.y, Math.max(1, dist)) * 0.7, -0.28, 0.28) - 0.04;
  P.pitch += (wantPitch - P.pitch) * Math.min(1, dt * 3);

  if (r.phase === 'turn') r.phase = 'walk';

  // Speed: sample limits, braking for limits and full stops ahead, and never faster than the
  // heading allows — when the camera is not yet facing the way it will move, it waits and turns.
  const n = leg.ss.length;
  let k = Math.min(n - 1, Math.max(0, Math.floor((r.s / Math.max(1e-6, leg.total)) * (n - 1))));
  let vmax = Math.min(leg.limit[k], leg.limit[Math.min(n - 1, k + 1)] || leg.limit[k]);
  const reach = (r.cruise * r.cruise) / (2 * GUIDE.accel) + 0.5;
  for (k = k + 1; k < n && leg.ss[k] - r.s < reach; k++) {
    vmax = Math.min(vmax, Math.sqrt(leg.limit[k] * leg.limit[k] + 2 * GUIDE.accel * Math.max(0, leg.ss[k] - r.s)));
  }
  // Next full stop: the end of the leg or a sharp corner.
  let stopAt = leg.total;
  for (let i = seg; i < last; i++) {
    if (leg.cum[i] - r.s > reach) break;
    if (Math.abs(leg.turn[i]) > SHARP && leg.cum[i] > r.s + 1e-6) {
      stopAt = leg.cum[i];
      break;
    }
  }
  vmax = Math.min(vmax, Math.sqrt(2 * GUIDE.accel * Math.max(0, stopAt - r.s)));
  vmax = Math.max(vmax, GUIDE.creep);
  const facing = clamp(1 - (errMotion - 0.3) / 0.55, 0, 1); // full speed within ~17°, stopped beyond ~49°
  vmax = Math.min(vmax, r.cruise * facing);
  r.v = Math.min(r.v + GUIDE.accel * dt, vmax);
  const stepLen = r.v * dt;
  r.s = stopAt - r.s <= stepLen + 0.01 ? stopAt : Math.min(leg.total, r.s + stepLen);
  if (r.s === stopAt && stopAt < leg.total) r.v = 0;

  // Shortened long stretch: fade out while walking, jump ahead along the same route, fade back in.
  let veil: number | null = null;
  if (r.hopT < 0 && r.s >= leg.skipFrom && r.s < leg.skipTo) r.hopT = 0;
  if (r.hopT >= 0) {
    r.hopT += dt;
    if (r.hopT < HOP.fade) veil = r.hopT / HOP.fade;
    else if (r.hopT < HOP.fade + HOP.hold) {
      if (r.s < leg.skipTo) {
        r.s = leg.skipTo;
        r.y = sampledY(leg, r.s);
        placeOnLeg(r, leg, P);
        let sg = 1;
        while (sg < last && leg.cum[sg] <= r.s + 1e-6) sg++;
        P.yaw = leg.yaw[sg];
      }
      veil = 1;
    } else if (r.hopT < 2 * HOP.fade + HOP.hold) veil = 1 - (r.hopT - HOP.fade - HOP.hold) / HOP.fade;
    else {
      veil = 0;
      r.hopT = -1;
      leg.skipFrom = Infinity; // only once per leg
    }
  }
  placeOnLeg(r, leg, P);

  if (leg.total - r.s < 0.02) {
    r.s = leg.total;
    placeOnLeg(r, leg, P);
    if (r.leg < r.rides.length) {
      r.phase = 'ride';
      r.t = 0;
      r.v = 0;
      return { veil: 0, label: r.rides[r.leg].label, done: false, speed: 0 };
    }
    r.phase = 'done';
    r.v = 0;
    return { veil: veil ?? null, label: null, done: true, speed: 0 };
  }
  return { veil, label: null, done: false, speed: r.v };
}
