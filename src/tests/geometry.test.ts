import { describe, expect, it } from 'vitest';
import { countPositions, generatePositions } from '../scenes/seating';
import { TOTAL_POSITIONS, SEATING, rooms, walls, FIELD, FOOTBALL, WSB, TW, ESB, PRESS, groundObstacles, insideRect, LIGHT_TOWERS } from '../scenes/layout';
import project from '../data/project.json';

describe('seating model', () => {
  it('generates exactly 4,000 spectator positions within the 3,000–5,000 requirement', () => {
    const c = countPositions();
    expect(TOTAL_POSITIONS).toBe(4000);
    expect(c.total).toBe(project.seats.modelAssumption);
    expect(c.total).toBeGreaterThanOrEqual(project.seats.min);
    expect(c.total).toBeLessThanOrEqual(project.seats.max);
  });
  it('accessible and companion positions are inside the total, not added on top', () => {
    const c = countPositions();
    expect(c.wheelchair).toBe(SEATING.accessiblePerStand * 2);
    expect(c.companion).toBe(SEATING.companionPerStand * 2);
    expect(c.seats + c.companion + c.wheelchair).toBe(4000);
  });
  it('2,000 per stand; no position floats outside the stand envelope or overlaps another', () => {
    const list = generatePositions();
    expect(list.filter((p) => p.side === 'west')).toHaveLength(2000);
    const keys = new Set(list.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`));
    expect(keys.size).toBe(list.length);
    for (const p of list) {
      expect(Math.abs(p.x)).toBeGreaterThan(40);
      expect(Math.abs(p.x)).toBeLessThan(58.2);
      expect(Math.abs(p.z)).toBeLessThan(28.6);
      expect(p.y).toBeGreaterThanOrEqual(1.2);
    }
  });
});

describe('site layout', () => {
  it('field fits between the stands with runoff', () => {
    expect(FIELD.surf[2]).toBeLessThan(39.4);
    expect(FIELD.pitchW / 2).toBeLessThan(FIELD.surf[2]);
    expect(FIELD.pitchL / 2).toBeLessThan(FIELD.surf[3]);
    // Football (primary): 120 × 53⅓ yd with room behind the end lines for the goalpost bases
    expect(FOOTBALL.endZ).toBeCloseTo(60 * FOOTBALL.yd, 3);
    expect(FOOTBALL.halfW * 2).toBeCloseTo((160 / 3) * FOOTBALL.yd, 2);
    expect(FOOTBALL.halfW).toBeLessThan(FIELD.pitchW / 2); // soccer touchlines sit outside the football sidelines
    expect(FOOTBALL.endZ + FOOTBALL.post.offset + 0.5).toBeLessThan(FIELD.surf[3]);
    expect(FIELD.pitchL / 2).toBeGreaterThan(FOOTBALL.goalZ); // soccer goal lines fall inside the end zones
  });
  it('buildings do not overlap each other or the field', () => {
    const boxes = [WSB, TW, ESB];
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlap = a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
        expect(overlap).toBe(false);
      }
    for (const b of boxes) expect(b[0] < FIELD.surf[2] && FIELD.surf[0] < b[2] && b[1] < FIELD.surf[3] && FIELD.surf[1] < b[3]).toBe(false);
  });
  it('press box sits above the west support building footprint, behind the top row', () => {
    expect(PRESS[0]).toBeGreaterThanOrEqual(WSB[0]);
    expect(PRESS[2]).toBeLessThanOrEqual(-59.6);
  });
  it('light towers are clear of buildings and the field', () => {
    for (const [x, z] of LIGHT_TOWERS) {
      for (const b of [WSB, TW, ESB]) expect(insideRect(b, x, z, -2)).toBe(false);
      expect(insideRect(FIELD.surf, x, z, -2)).toBe(false);
    }
  });
  it('every walkable room has a non-degenerate rect and every wall has height', () => {
    for (const r of rooms) expect(r.rect[2] - r.rect[0] > 1 && r.rect[3] - r.rect[1] > 1).toBe(true);
    for (const w of walls) expect(w.y1).toBeGreaterThan(w.y0);
    expect(groundObstacles.length).toBeGreaterThan(10);
  });
});
