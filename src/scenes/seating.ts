// Spectator positions generated from layout.SEATING. The same list drives the instanced
// meshes in the scene and the validation tests.

import { blockZ0, rowTopY, SEATING, STAND } from './layout';

export type PositionType = 'seat' | 'companion' | 'wheelchair';

export interface SpectatorPosition {
  side: 'west' | 'east';
  block: number;
  row: number;
  index: number;
  type: PositionType;
  x: number;
  y: number;
  z: number;
  /** installation order within the stand (block by block, row by row) */
  order: number;
}

export function generatePositions(): SpectatorPosition[] {
  const out: SpectatorPosition[] = [];
  for (const side of ['west', 'east'] as const) {
    const s = side === 'west' ? -1 : 1;
    let order = 0;
    for (let b = 0; b < SEATING.blocks; b++) {
      const z0 = blockZ0(b);
      for (let r = 0; r < SEATING.rows; r++) {
        const accessibleRow = b === STAND.accessibleBlock && r === 0;
        for (let k = 0; k < SEATING.positionsPerRow; k++) {
          const zSlot = z0 + STAND.seatPitch * (k + 0.5);
          if (accessibleRow) {
            // 20 slots → 10 wheelchair positions on the platform + 10 companion seats behind them.
            const pair = Math.floor(k / 2);
            const zc = z0 + 1.0 * (pair + 0.5);
            if (k % 2 === 0) {
              out.push({ side, block: b, row: r, index: k, type: 'wheelchair', x: s * 41.35, y: STAND.walkwayY, z: zc, order: order++ });
            } else {
              out.push({ side, block: b, row: r, index: k, type: 'companion', x: s * (STAND.rowX0 + 0.45), y: rowTopY(0), z: zc, order: order++ });
            }
            continue;
          }
          out.push({ side, block: b, row: r, index: k, type: 'seat', x: s * (STAND.rowX0 + STAND.tread * r + 0.45), y: rowTopY(r), z: zSlot, order: order++ });
        }
      }
    }
  }
  return out;
}

export function countPositions(list = generatePositions()) {
  const by = (t: PositionType) => list.filter((p) => p.type === t).length;
  return { total: list.length, seats: by('seat'), companion: by('companion'), wheelchair: by('wheelchair') };
}
