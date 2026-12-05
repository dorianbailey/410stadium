import { describe, expect, it } from 'vitest';
import { tourStops } from '../scenes/tourStops';
import { findPath, pathLength, surfaceFrom } from '../scenes/navGraph';
import { doors, insideRect, walls } from '../scenes/layout';
import { GUIDE, guidedCruise, planRoute, skipRoute, stepRoute, walkedLength, type Pose } from '../scenes/routeFollower';

const DT = 1 / 60;
const stop = (id: string) => tourStops.find((s) => s.id === id)!;

/** On a walk surface, allowing for centimetre slivers where two surface rectangles meet diagonally. */
/** Door openings, extended through the wall thickness. */
const OPENINGS = doors.map(({ rect: [x0, z0, x1, z1] }) => (x1 - x0 < z1 - z0 ? [x0 - 0.8, z0, x1 + 0.8, z1] : [x0, z0 - 0.8, x1, z1 + 0.8]) as [number, number, number, number]);

function nearFloor(x: number, z: number, y: number): boolean {
  if (surfaceFrom(x, z, y)) return true;
  for (let a = 0; a < 8; a++) if (surfaceFrom(x + Math.cos((a * Math.PI) / 4) * 0.12, z + Math.sin((a * Math.PI) / 4) * 0.12, y)) return true;
  return false;
}

function simulate(fromId: string, toId: string) {
  const a = stop(fromId);
  const b = stop(toId);
  const path = findPath({ x: a.position[0], y: a.position[1], z: a.position[2] }, { x: b.position[0], y: b.position[1], z: b.position[2] })!;
  expect(path, `${fromId} → ${toId}`).not.toBeNull();
  const len = pathLength(path);
  const cruise = guidedCruise(walkedLength(path));
  const route = planRoute(path, cruise, { compress: true });
  // Start facing the stop's own view direction (as after arriving at the previous stop).
  const d = { x: a.lookAt[0] - a.position[0], z: a.lookAt[2] - a.position[2] };
  const P: Pose = { x: a.position[0], y: a.position[1], z: a.position[2], yaw: Math.atan2(-d.x, -d.z), pitch: 0 };
  const frames: { P: Pose; speed: number; veil: number | null; phase: string }[] = [];
  let t = 0;
  for (; t < 400; t += DT) {
    const res = stepRoute(route, P, DT);
    frames.push({ P: { ...P }, speed: res.speed, veil: res.veil, phase: route.phase });
    if (res.done) break;
  }
  return { frames, time: t, len, cruise, end: b.position, route };
}

const PAIRS: [string, string][] = tourStops.slice(1).map((s, i) => [tourStops[i].id, s.id]);
PAIRS.push(['arrival', 'press'], ['press', 'home-locker'], ['east-stands', 'visitor-locker']);

describe('guided transfers between tour stops', () => {
  for (const [from, to] of PAIRS) {
    it(`${from} → ${to}: stays on floors, faces its direction of travel, keeps to comfortable speeds`, () => {
      const { frames, time, len, cruise, end } = simulate(from, to);
      const last = frames[frames.length - 1].P;
      expect(Math.hypot(last.x - end[0], last.z - end[2])).toBeLessThan(0.05);
      expect(Math.abs(last.y - end[1])).toBeLessThan(0.05);
      expect(time, 'guided transfers stay presentation-length').toBeLessThan(60);
      let worst = 0;
      for (let i = 1; i < frames.length; i++) {
        const p = frames[i - 1].P;
        const c = frames[i].P;
        const { speed, veil, phase } = frames[i];
        if (phase !== 'ride') {
          // On a validated floor at every frame
          expect(nearFloor(c.x, c.z, c.y), `${from}→${to} off-floor at ${c.x.toFixed(2)},${c.z.toFixed(2)}`).toBe(true);
          // Never inside a wall solid (door openings excepted), at any height of the body
          const eyeY = c.y + 1.65;
          if (!OPENINGS.some((o) => insideRect(o, c.x, c.z)))
            for (const w of walls) {
              if (eyeY < w.y0 || c.y > w.y1) continue;
              expect(insideRect(w.rect, c.x, c.z), `${from}→${to} inside wall ${w.id} at ${c.x.toFixed(2)},${c.z.toFixed(2)}`).toBe(false);
            }
        } else if (Math.abs(c.y - p.y) > 1e-4) {
          // The elevator only moves between floors while the view is fully faded
          expect(veil).toBe(1);
        }
        expect(speed).toBeLessThanOrEqual(cruise + 1e-6);
        // Heading turns at a limited rate
        const dyaw = Math.abs(Math.atan2(Math.sin(c.yaw - p.yaw), Math.cos(c.yaw - p.yaw)));
        if (veil !== 1) expect(dyaw).toBeLessThanOrEqual(GUIDE.maxTurn * DT + 1e-6);
        // Facing the way it moves
        const mx = c.x - p.x;
        const mz = c.z - p.z;
        const step = Math.hypot(mx, mz);
        if (phase !== 'ride' && !veil && !frames[i - 1].veil && step / DT > 0.4) {
          const fx = -Math.sin(c.yaw);
          const fz = -Math.cos(c.yaw);
          const ang = Math.acos(Math.max(-1, Math.min(1, (fx * mx + fz * mz) / step)));
          worst = Math.max(worst, ang);
        }
        // Slow on stairs and ramps
        if (phase !== 'ride' && !veil && step > 1e-4 && Math.abs(c.y - p.y) / step > 0.05) expect(speed).toBeLessThanOrEqual(GUIDE.slope + 0.05);
        // A jump along the route only ever happens behind a full fade
        if (step > 0.25) expect(veil, `${from}→${to} jumped ${step.toFixed(2)} m without a fade`).toBe(1);
      }
      console.log(`${from}→${to}: ${len.toFixed(0)} m, ${time.toFixed(1)} s, worst heading ${((worst * 180) / Math.PI).toFixed(0)}°`);
      expect(worst, `${from}→${to} heading off by ${((worst * 180) / Math.PI).toFixed(0)}°`).toBeLessThan((50 * Math.PI) / 180);
    });
  }

  it('the press-level trip uses the elevator behind a full fade', () => {
    const { frames } = simulate('arrival', 'press');
    const ride = frames.filter((f) => f.phase === 'ride');
    expect(ride.length).toBeGreaterThan(0);
    expect(Math.max(...ride.map((f) => f.veil ?? 0))).toBe(1);
    expect(frames[frames.length - 1].veil ?? 0).toBe(0);
  });

  it('skip jumps to the destination behind a short fade', () => {
    const a = stop('arrival');
    const b = stop('home-locker');
    const path = findPath({ x: a.position[0], y: a.position[1], z: a.position[2] }, { x: b.position[0], y: b.position[1], z: b.position[2] })!;
    const route = planRoute(path, guidedCruise(walkedLength(path)), { compress: true });
    const P: Pose = { x: a.position[0], y: a.position[1], z: a.position[2], yaw: 0, pitch: 0 };
    for (let i = 0; i < 30; i++) stepRoute(route, P, DT);
    skipRoute(route);
    let res = stepRoute(route, P, DT);
    let n = 0;
    while (!res.done && n++ < 200) res = stepRoute(route, P, DT);
    expect(res.done).toBe(true);
    expect(Math.hypot(P.x - b.position[0], P.z - b.position[2])).toBeLessThan(0.05);
    expect(n * DT).toBeLessThan(1);
  });
});
