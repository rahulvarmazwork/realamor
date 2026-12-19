/**
 * Fast flood-fill tile lighting system.
 * Illuminates sky columns down to the surface and propagates light from sky, torches,
 * magma, and glowing crystals. Supports localized updates when blocks are mined/placed.
 */

import { getTileDef } from '../data/tiles';
import type { World } from './chunks';

const LIGHT_RADIUS = 15;
const DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * Recomputes lighting inside a world-space rectangle (padded by LIGHT_RADIUS
 * so light entering from neighboring torches/sky propagates seamlessly).
 */
export function recalculateLightRegion(
  world: World,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number
): void {
  const x0 = Math.max(0, Math.floor(minX - LIGHT_RADIUS));
  const y0 = Math.max(0, Math.floor(minY - LIGHT_RADIUS));
  const x1 = Math.min(world.width - 1, Math.floor(maxX + LIGHT_RADIUS));
  const y1 = Math.min(world.height - 1, Math.floor(maxY + LIGHT_RADIUS));

  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const localLight = new Uint8Array(w * h);

  // Simple circular queue encoded as packed integers for zero GC overhead
  const maxQueue = w * h * 2;
  const qx = new Int16Array(maxQueue);
  const qy = new Int16Array(maxQueue);
  let head = 0;
  let tail = 0;

  const push = (lx: number, ly: number, level: number): void => {
    const idx = ly * w + lx;
    if (level <= localLight[idx]) return;
    localLight[idx] = level;
    if (tail < maxQueue) {
      qx[tail] = lx;
      qy[tail] = ly;
      tail++;
    }
  };

  // Seed step 1: Sky visibility & emissive tiles
  for (let x = x0; x <= x1; x++) {
    let skyOpen = true;
    // Check if column is already occluded above y0
    for (let cy = 0; cy < y0; cy++) {
      if (getTileDef(world.getTile(x, cy)).blocksLight) {
        skyOpen = false;
        break;
      }
    }

    const lx = x - x0;
    for (let y = y0; y <= y1; y++) {
      const ly = y - y0;
      const tile = getTileDef(world.getTile(x, y));

      if (skyOpen && !tile.blocksLight && world.getWall(x, y) === 0) {
        push(lx, ly, 15);
      } else if (skyOpen && !tile.blocksLight && y <= world.surfaceY[x] + 4) {
        push(lx, ly, 13);
      }

      if (tile.blocksLight) {
        skyOpen = false;
      }

      if (tile.lightEmit > 0) {
        push(lx, ly, tile.lightEmit);
      }
    }
  }

  // Seed step 2: Copy existing border illumination from outside the region
  for (let x = x0; x <= x1; x++) {
    const lx = x - x0;
    if (y0 > 0) {
      const top = world.getLight(x, y0 - 1) - 1;
      if (top > 0) push(lx, 0, top);
    }
    if (y1 < world.height - 1) {
      const bot = world.getLight(x, y1 + 1) - 1;
      if (bot > 0) push(lx, h - 1, bot);
    }
  }
  for (let y = y0; y <= y1; y++) {
    const ly = y - y0;
    if (x0 > 0) {
      const left = world.getLight(x0 - 1, y) - 1;
      if (left > 0) push(0, ly, left);
    }
    if (x1 < world.width - 1) {
      const right = world.getLight(x1 + 1, y) - 1;
      if (right > 0) push(w - 1, ly, right);
    }
  }

  // BFS flood fill
  while (head < tail) {
    const lx = qx[head];
    const ly = qy[head];
    head++;
    const current = localLight[ly * w + lx];
    if (current <= 1) continue;

    for (let i = 0; i < 4; i++) {
      const nx = lx + DIRS[i][0];
      const ny = ly + DIRS[i][1];
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const wx = x0 + nx;
      const wy = y0 + ny;
      const tile = getTileDef(world.getTile(wx, wy));
      const drop = tile.blocksLight ? 3 : 1;
      const nextLevel = current - drop;
      if (nextLevel > localLight[ny * w + nx]) {
        localLight[ny * w + nx] = nextLevel;
        if (tail < maxQueue) {
          qx[tail] = nx;
          qy[tail] = ny;
          tail++;
        }
      }
    }
  }

  // Write results back to world chunks
  for (let ly = 0; ly < h; ly++) {
    const wy = y0 + ly;
    const rowOff = ly * w;
    for (let lx = 0; lx < w; lx++) {
      world.setLight(x0 + lx, wy, localLight[rowOff + lx]);
    }
  }
}

/** Full-world lighting pass invoked immediately after world generation. */
export function calculateFullWorldLight(world: World): void {
  recalculateLightRegion(world, 0, 0, world.width - 1, world.height - 1);
}
