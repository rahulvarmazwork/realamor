/**
 * Dynamic-size chunked world storage (Small 400x200, Medium 544x224, Large 704x256).
 * Uses 32x32 typed-array chunks with offscreen canvas caching for smooth 60 FPS rendering.
 */

import type { BiomeId } from '../data/biomes';
import { getTileDef, TILE_ID } from '../data/tiles';

export const TILE_SIZE = 16;
export const CHUNK_SIZE = 32;
export const WORLD_WIDTH = 400;
export const WORLD_HEIGHT = 200;

export type WorldSizeId = 'small' | 'medium' | 'large';
export type WorldEvilId = 'corruption' | 'crimson';

export const WORLD_SIZE_CONFIG: Record<WorldSizeId, { label: string; width: number; height: number; desc: string }> = {
  small: { label: 'Small', width: 400, height: 200, desc: 'Fast to explore (400×200)' },
  medium: { label: 'Medium', width: 544, height: 224, desc: 'Balanced realm (544×224)' },
  large: { label: 'Large', width: 704, height: 256, desc: 'Expansive world (704×256)' },
};

export interface Chunk {
  cx: number;
  cy: number;
  tiles: Uint16Array;
  walls: Uint16Array;
  light: Uint8Array;
  dirty: boolean;
  canvas: HTMLCanvasElement | null;
}

export class World {
  readonly width: number;
  readonly height: number;
  readonly chunksX: number;
  readonly chunksY: number;
  readonly seed: number;
  readonly sizeId: WorldSizeId;
  readonly evilId: WorldEvilId;
  readonly chunks: Chunk[];
  readonly surfaceY: Int16Array;
  readonly biomes: BiomeId[];
  spawnTileX: number;
  spawnTileY = 50;

  constructor(
    seed: number,
    width = WORLD_WIDTH,
    height = WORLD_HEIGHT,
    sizeId: WorldSizeId = 'small',
    evilId: WorldEvilId = 'corruption'
  ) {
    this.seed = seed >>> 0;
    this.width = width;
    this.height = height;
    this.sizeId = sizeId;
    this.evilId = evilId;
    this.chunksX = Math.ceil(width / CHUNK_SIZE);
    this.chunksY = Math.ceil(height / CHUNK_SIZE);
    this.spawnTileX = Math.floor(width / 2);

    this.chunks = new Array<Chunk>(this.chunksX * this.chunksY);
    for (let cy = 0; cy < this.chunksY; cy++) {
      for (let cx = 0; cx < this.chunksX; cx++) {
        this.chunks[cy * this.chunksX + cx] = {
          cx,
          cy,
          tiles: new Uint16Array(CHUNK_SIZE * CHUNK_SIZE),
          walls: new Uint16Array(CHUNK_SIZE * CHUNK_SIZE),
          light: new Uint8Array(CHUNK_SIZE * CHUNK_SIZE),
          dirty: true,
          canvas: null,
        };
      }
    }
    this.surfaceY = new Int16Array(width);
    this.biomes = new Array<BiomeId>(width).fill('forest');
  }

  inBounds(tx: number, ty: number): boolean {
    return tx >= 0 && tx < this.width && ty >= 0 && ty < this.height;
  }

  getChunk(cx: number, cy: number): Chunk | null {
    if (cx < 0 || cx >= this.chunksX || cy < 0 || cy >= this.chunksY) return null;
    return this.chunks[cy * this.chunksX + cx];
  }

  getTile(tx: number, ty: number): number {
    if (!this.inBounds(tx, ty)) {
      return ty >= this.height || tx < 0 || tx >= this.width ? TILE_ID.BEDROCK : TILE_ID.AIR;
    }
    const cx = tx >> 5;
    const cy = ty >> 5;
    const lx = tx & 31;
    const ly = ty & 31;
    return this.chunks[cy * this.chunksX + cx].tiles[(ly << 5) | lx];
  }

  setTile(tx: number, ty: number, tileId: number, markDirty = true): boolean {
    if (!this.inBounds(tx, ty)) return false;
    const cx = tx >> 5;
    const cy = ty >> 5;
    const lx = tx & 31;
    const ly = ty & 31;
    const chunk = this.chunks[cy * this.chunksX + cx];
    const idx = (ly << 5) | lx;
    if (chunk.tiles[idx] === tileId) return false;
    chunk.tiles[idx] = tileId;
    if (markDirty) {
      chunk.dirty = true;
      if (lx === 0 && cx > 0) this.chunks[cy * this.chunksX + (cx - 1)].dirty = true;
      if (lx === CHUNK_SIZE - 1 && cx < this.chunksX - 1)
        this.chunks[cy * this.chunksX + (cx + 1)].dirty = true;
      if (ly === 0 && cy > 0) this.chunks[(cy - 1) * this.chunksX + cx].dirty = true;
      if (ly === CHUNK_SIZE - 1 && cy < this.chunksY - 1)
        this.chunks[(cy + 1) * this.chunksX + cx].dirty = true;
    }
    return true;
  }

  getWall(tx: number, ty: number): number {
    if (!this.inBounds(tx, ty)) return 0;
    const cx = tx >> 5;
    const cy = ty >> 5;
    const lx = tx & 31;
    const ly = ty & 31;
    return this.chunks[cy * this.chunksX + cx].walls[(ly << 5) | lx];
  }

  setWall(tx: number, ty: number, wallId: number): void {
    if (!this.inBounds(tx, ty)) return;
    const cx = tx >> 5;
    const cy = ty >> 5;
    const lx = tx & 31;
    const ly = ty & 31;
    const chunk = this.chunks[cy * this.chunksX + cx];
    chunk.walls[(ly << 5) | lx] = wallId;
    chunk.dirty = true;
  }

  getLight(tx: number, ty: number): number {
    if (!this.inBounds(tx, ty)) return ty < 0 ? 15 : 0;
    const cx = tx >> 5;
    const cy = ty >> 5;
    const lx = tx & 31;
    const ly = ty & 31;
    return this.chunks[cy * this.chunksX + cx].light[(ly << 5) | lx];
  }

  setLight(tx: number, ty: number, value: number): void {
    if (!this.inBounds(tx, ty)) return;
    const cx = tx >> 5;
    const cy = ty >> 5;
    const lx = tx & 31;
    const ly = ty & 31;
    const chunk = this.chunks[cy * this.chunksX + cx];
    const clamped = value < 0 ? 0 : value > 15 ? 15 : value;
    chunk.light[(ly << 5) | lx] = clamped;
  }

  isSolid(tx: number, ty: number): boolean {
    return getTileDef(this.getTile(tx, ty)).solid;
  }

  getBiomeAt(tx: number): BiomeId {
    const clamped = Math.max(0, Math.min(this.width - 1, tx));
    return this.biomes[clamped];
  }

  markAllDirty(): void {
    for (const chunk of this.chunks) {
      chunk.dirty = true;
    }
  }
}
