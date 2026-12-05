import { describe, expect, it } from 'vitest';
import { tourStops } from '../scenes/tourStops';
import { findPath, segmentWalkable, surfaceFrom, walkSurfacesAt, tryMove, pathLength } from '../scenes/navGraph';
import { rooms, walls, insideRect, doors } from '../scenes/layout';
import tour from '../data/tour.json';

describe('tour stops', () => {
  it('all 15 required stops exist with distinct positions and 2–4 features', () => {
    expect(tourStops).toHaveLength(15);
    expect(new Set(tourStops.map((s) => s.id)).size).toBe(15);
    expect(tourStops.map((s) => s.id)).toEqual(tour.stops.map((s) => s.id));
    const keys = new Set(tourStops.map((s) => s.position.join(',')));
    expect(keys.size).toBe(15);
    for (const s of tourStops) {
      expect(s.features.length).toBeGreaterThanOrEqual(2);
      expect(s.features.length).toBeLessThanOrEqual(4);
      const words = s.benefit.split(/\s+/).length;
      expect(words, s.id).toBeGreaterThanOrEqual(30);
      expect(words, s.id).toBeLessThanOrEqual(90);
    }
  });

  it('every stop is on a walkable surface at the stated floor height, not inside a wall', () => {
    for (const s of tourStops) {
      const [x, y, z] = s.position;
      const h = surfaceFrom(x, z, y);
      expect(h, s.id).not.toBeNull();
      expect(Math.abs(h!.y - y), s.id).toBeLessThan(0.05);
      for (const w of walls) {
        const inWall = insideRect(w.rect, x, z) && y + s.eyeHeight >= w.y0 && y <= w.y1;
        expect(inWall, `${s.id} inside wall ${w.id}`).toBe(false);
      }
    }
  });

  it('interior stops sit inside their named room', () => {
    const expectRoom: Record<string, string> = {
      concessions: 'concourse-w', restrooms: 'women', 'home-locker': 'home', 'visitor-locker': 'visitor',
      training: 'training', operations: 'operations', press: 'press-media', tunnel: 'tunnel', history: 'concourse-w', concourses: 'concourse-w',
    };
    for (const [id, roomId] of Object.entries(expectRoom)) {
      const s = tourStops.find((t) => t.id === id)!;
      const room = rooms.find((r) => r.id === roomId)!;
      expect(insideRect(room.rect, s.position[0], s.position[2]), id).toBe(true);
    }
  });

  it('a validated walking route exists between consecutive suggested stops (and back to arrival)', () => {
    for (const s of tourStops) {
      const next = tourStops.find((t) => t.id === s.nextSuggested)!;
      const p = findPath({ x: s.position[0], y: s.position[1], z: s.position[2] }, { x: next.position[0], y: next.position[1], z: next.position[2] });
      expect(p, `${s.id} → ${next.id}`).not.toBeNull();
      // Every leg (except explicit vertical links) is continuously walkable.
      for (let i = 1; i < p!.length; i++) {
        if (p![i].link) continue;
        expect(segmentWalkable(p![i - 1], p![i]), `${s.id}→${next.id} leg ${i}`).toBe(true);
      }
      expect(pathLength(p!)).toBeLessThan(400);
    }
  });

  it('declared physical neighbors are reachable', () => {
    for (const s of tourStops) {
      for (const n of s.neighborIds) {
        const t = tourStops.find((x) => x.id === n)!;
        expect(findPath({ x: s.position[0], y: s.position[1], z: s.position[2] }, { x: t.position[0], y: t.position[1], z: t.position[2] }), `${s.id}~${n}`).not.toBeNull();
      }
    }
  });
});

describe('collision', () => {
  it('cannot walk through a wall or into a room without a door', () => {
    // Concourse → women's restroom wall away from the door
    const start = { x: -59.5, y: 0, z: 21.0 };
    const r = tryMove(start, -3, 0);
    expect(r.x).toBeGreaterThan(-60.05);
    // Through the door it works
    const viaDoor = tryMove({ x: -59.5, y: 0, z: 25.1 }, -3, 0);
    expect(viaDoor.x).toBeLessThan(-61);
  });
  it('cannot step from the field up onto the stand front wall', () => {
    const r = tryMove({ x: -37.5, y: 0, z: 0 }, -3, 0);
    expect(r.x).toBeGreaterThan(-39.2);
  });
  it('can walk up an aisle from the front walkway to the rear cross-aisle', () => {
    let p = { x: -41, y: 1.2, z: 5.6 };
    for (let i = 0; i < 200; i++) p = tryMove(p, -0.1, 0);
    expect(p.y).toBeGreaterThan(8);
  });
  it('press level is not reachable on foot from the ground (only via the core link)', () => {
    const hits = walkSurfacesAt(-62, 0);
    expect(hits.every((h) => h.y === 0 || h.y === 10)).toBe(true);
    expect(surfaceFrom(-62, 0, 0)?.y ?? 0).toBe(0);
  });
  it('door openings line up with walls', () => {
    for (const d of doors) {
      const touching = walls.some((w) => !(d.rect[2] < w.rect[0] || d.rect[0] > w.rect[2] || d.rect[3] < w.rect[1] || d.rect[1] > w.rect[3]));
      expect(touching, d.id).toBe(true);
    }
  });
});
