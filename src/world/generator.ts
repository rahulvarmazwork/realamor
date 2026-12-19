/**
 * Seeded procedural world generator supporting Small, Medium, and Large worlds
 * with all 5 vertical layers (Space, Surface, Underground, Caverns, Underworld)
 * and all 10 major biomes (Forest, Desert, Snow, Jungle, Ocean, Glowing Mushroom,
 * Corruption/Crimson, Hallow, Underworld) plus floating Sky Islands.
 */

import type { BiomeId } from '../data/biomes';
import { TILE_ID } from '../data/tiles';
import { World, WORLD_SIZE_CONFIG, type WorldEvilId, type WorldSizeId } from './chunks';
import { calculateFullWorldLight } from './lighting';
import { fbm1D, fbm2D, SeededRandom } from './noise';

export interface GenerationOptions {
  size?: WorldSizeId;
  evil?: WorldEvilId;
}

export interface GenerationResult {
  world: World;
  durationMs: number;
}

export function generateWorld(seed: number, options: GenerationOptions = {}): GenerationResult {
  const start = performance.now();
  const safeSeed = Number.isFinite(seed) ? Math.floor(Math.abs(seed)) : 42077;
  const sizeId: WorldSizeId = options.size ?? 'small';
  const evilId: WorldEvilId = options.evil ?? 'corruption';
  const cfg = WORLD_SIZE_CONFIG[sizeId];
  const rng = new SeededRandom(safeSeed);
  const world = new World(safeSeed, cfg.width, cfg.height, sizeId, evilId);

  const w = world.width;
  const h = world.height;
  const center = Math.floor(w / 2);

  // 1. Assign biome bands proportionally across the world
  const oceanEdge = Math.max(24, Math.floor(w * 0.068));
  for (let x = 0; x < w; x++) {
    const r = x / w;
    if (x < oceanEdge || x >= w - oceanEdge) {
      world.biomes[x] = 'ocean';
    } else if (r < 0.21) {
      world.biomes[x] = 'desert';
    } else if (r < 0.36) {
      world.biomes[x] = evilId;
    } else if (r < 0.64) {
      world.biomes[x] = 'forest';
    } else if (r < 0.78) {
      world.biomes[x] = 'jungle';
    } else if (r < 0.87) {
      world.biomes[x] = 'hallow';
    } else {
      world.biomes[x] = 'snow';
    }
  }

  // 2. Surface heightmap + vertical strata (Surface / Underground / Caverns / Underworld)
  const baseSurface = Math.round(h * 0.29);
  const cavernStart = Math.round(h * 0.56);
  const underworldStart = h - 22;

  for (let x = 0; x < w; x++) {
    const biome = world.biomes[x];
    const macro = fbm1D(x * 0.018, safeSeed + 11, 3) - 0.5;
    const detail = fbm1D(x * 0.075, safeSeed + 37, 2) - 0.5;
    const amp = biome === 'desert' ? 11 : biome === 'snow' ? 21 : biome === 'ocean' ? 5 : 16;

    const distFromSpawn = Math.abs(x - center);
    const spawnFlatten = distFromSpawn < 20 ? 1 - (1 - distFromSpawn / 20) * 0.75 : 1;

    let surface = Math.max(
      Math.round(h * 0.19),
      Math.min(Math.round(h * 0.38), Math.round(baseSurface + (macro * amp + detail * 4.2) * spawnFlatten))
    );

    // Dip Ocean basins below sea level at both edges
    const seaLevel = baseSurface + 2;
    if (biome === 'ocean') {
      const distEdge = x < oceanEdge ? oceanEdge - x : x - (w - oceanEdge - 1);
      const dip = Math.min(11, Math.round(distEdge * 0.55));
      surface = seaLevel + dip;
    }

    world.surfaceY[x] = surface;
    const dirtDepth = Math.round((biome === 'desert' || biome === 'ocean' ? 14 : 11) + fbm1D(x * 0.05, safeSeed + 71, 2) * 7);

    // Fill Ocean water above submerged beach
    if (biome === 'ocean') {
      for (let y = seaLevel; y < surface; y++) {
        world.setTile(x, y, TILE_ID.WATER, false);
      }
    }

    for (let y = surface; y < h; y++) {
      if (y > surface + 2 && y < underworldStart) {
        world.setWall(x, y, 1);
      }
      if (y >= h - 3) {
        world.setTile(x, y, TILE_ID.BEDROCK, false);
        continue;
      }

      // Underworld ash & hellstone bottom layer
      if (y >= underworldStart) {
        world.setTile(x, y, TILE_ID.ASH, false);
        continue;
      }

      if (y === surface) {
        switch (biome) {
          case 'desert':
          case 'ocean':
            world.setTile(x, y, TILE_ID.SAND, false);
            break;
          case 'snow':
            world.setTile(x, y, TILE_ID.SNOW, false);
            break;
          case 'jungle':
            world.setTile(x, y, TILE_ID.JUNGLE_GRASS, false);
            break;
          case 'corruption':
            world.setTile(x, y, TILE_ID.CORRUPT_GRASS, false);
            break;
          case 'crimson':
            world.setTile(x, y, TILE_ID.CRIMSON_GRASS, false);
            break;
          case 'hallow':
            world.setTile(x, y, TILE_ID.HALLOW_GRASS, false);
            break;
          default:
            world.setTile(x, y, TILE_ID.GRASS, false);
        }
      } else if (y < surface + dirtDepth) {
        if (biome === 'desert' || biome === 'ocean') {
          world.setTile(x, y, y > surface + 8 ? TILE_ID.SANDSTONE : TILE_ID.SAND, false);
        } else if (biome === 'snow' && y > surface + 5 && rng.next() < 0.22) {
          world.setTile(x, y, TILE_ID.ICE, false);
        } else {
          world.setTile(x, y, TILE_ID.DIRT, false);
        }
      } else if (y < cavernStart) {
        if (biome === 'desert' && y < surface + 32) {
          world.setTile(x, y, TILE_ID.SANDSTONE, false);
        } else if (biome === 'corruption' && rng.next() < 0.65) {
          world.setTile(x, y, TILE_ID.EBONSTONE, false);
        } else if (biome === 'crimson' && rng.next() < 0.65) {
          world.setTile(x, y, TILE_ID.CRIMSTONE, false);
        } else if (biome === 'hallow' && rng.next() < 0.55) {
          world.setTile(x, y, TILE_ID.PEARLSTONE, false);
        } else {
          world.setTile(x, y, TILE_ID.STONE, false);
        }
      } else {
        world.setTile(x, y, TILE_ID.DEEP_STONE, false);
      }
    }
  }

  // 3. Cave carving (Underground + Caverns + open Underworld ceiling chamber)
  for (let x = 2; x < w - 2; x++) {
    const sy = world.surfaceY[x];
    for (let y = sy + 6; y < h - 4; y++) {
      if (y >= underworldStart && y <= h - 9) {
        // Wide dramatic Underworld magma cavern
        const n = fbm2D(x * 0.05, y * 0.09, safeSeed + 505, 2);
        if (n > 0.34) {
          world.setTile(x, y, y > h - 13 ? TILE_ID.LAVA : TILE_ID.AIR, false);
        }
        continue;
      }
      const depth = y - sy;
      const n1 = fbm2D(x * 0.048, y * 0.056, safeSeed + 211, 3);
      const n2 = fbm2D(x * 0.09, y * 0.09, safeSeed + 313, 2);
      const cavernScore = n1 * 0.72 + n2 * 0.28;
      const threshold = depth < 24 ? 0.65 : depth < 65 ? 0.59 : 0.55;
      if (cavernScore > threshold) {
        world.setTile(x, y, TILE_ID.AIR, false);
      }
    }
  }

  // 4. Glowing Mushroom subterranean cavern pocket
  const mushX = rng.int(Math.floor(w * 0.28), Math.floor(w * 0.72));
  const mushY = Math.round(h * 0.5);
  const mushRx = 20;
  const mushRy = 8;
  for (let dy = -mushRy; dy <= mushRy; dy++) {
    for (let dx = -mushRx; dx <= mushRx; dx++) {
      const norm = (dx * dx) / (mushRx * mushRx) + (dy * dy) / (mushRy * mushRy);
      const tx = mushX + dx;
      const ty = mushY + dy;
      if (!world.inBounds(tx, ty)) continue;
      if (norm < 0.72) {
        world.setTile(tx, ty, TILE_ID.AIR, false);
      } else if (norm < 1.05) {
        world.setTile(tx, ty, TILE_ID.MUSHROOM_GRASS, false);
      }
    }
  }
  for (let dx = -mushRx + 4; dx <= mushRx - 4; dx += 4) {
    const tx = mushX + dx;
    for (let ty = mushY - 2; ty <= mushY + mushRy; ty++) {
      if (world.getTile(tx, ty) === TILE_ID.MUSHROOM_GRASS && world.getTile(tx, ty - 1) === TILE_ID.AIR) {
        world.setTile(tx, ty - 1, TILE_ID.GLOW_CAP, false);
        break;
      }
    }
  }

  // 5. Space Layer Floating Sky Islands
  const islandCount = sizeId === 'large' ? 4 : sizeId === 'medium' ? 3 : 2;
  for (let i = 0; i < islandCount; i++) {
    const ix = Math.floor(w * ((i + 1) / (islandCount + 1)) + rng.range(-18, 18));
    const iy = rng.int(16, 26);
    const rw = rng.int(9, 13);
    for (let dx = -rw; dx <= rw; dx++) {
      const colDepth = Math.max(1, Math.round((1 - Math.abs(dx) / (rw + 1)) * 5));
      for (let dy = 0; dy < colDepth; dy++) {
        const tx = ix + dx;
        const ty = iy + dy;
        if (!world.inBounds(tx, ty)) continue;
        world.setTile(tx, ty, dy === 0 ? TILE_ID.HALLOW_GRASS : dy === colDepth - 1 ? TILE_ID.PEARLSTONE : TILE_ID.DIRT, false);
      }
    }
    // Treasure crystal node on top of floating island
    world.setTile(ix, iy - 1, TILE_ID.CRYSTAL_ORE, false);
  }

  // 6. Noise-worm tunnels
  const wormCount = Math.round(34 * (w / 400));
  for (let i = 0; i < wormCount; i++) {
    const makeSurfaceMouth = i < 6;
    let wx = makeSurfaceMouth ? center - 35 + i * 14 + rng.range(-4, 4) : rng.range(18, w - 18);
    if (Math.abs(wx - center) < 7) wx += wx < center ? -12 : 12;

    let wy = makeSurfaceMouth
      ? world.surfaceY[Math.floor(wx)] - 1
      : rng.range(world.surfaceY[Math.floor(wx)] + 10, underworldStart - 8);
    let angle = makeSurfaceMouth ? Math.PI * 0.5 + rng.range(-0.4, 0.4) : rng.range(0, Math.PI * 2);
    const steps = makeSurfaceMouth ? rng.int(24, 42) : rng.int(28, 60);
    let radius = rng.range(1.7, 2.9);

    for (let s = 0; s < steps; s++) {
      const ir = Math.ceil(radius);
      const cx = Math.floor(wx);
      const cy = Math.floor(wy);
      for (let dy = -ir; dy <= ir; dy++) {
        for (let dx = -ir; dx <= ir; dx++) {
          if (dx * dx + dy * dy <= radius * radius) {
            const tx = cx + dx;
            const ty = cy + dy;
            if (tx > 1 && tx < w - 2 && ty > 5 && ty < h - 4) {
              world.setTile(tx, ty, TILE_ID.AIR, false);
            }
          }
        }
      }
      angle += rng.range(-0.38, 0.38);
      wx += Math.cos(angle) * 1.4;
      wy += Math.sin(angle) * 1.25;
      if (wx < 8 || wx > w - 9 || wy > h - 9) break;
    }
  }

  // 7. Ore veins scaled by world size
  const scale = w / 400;
  const spawnOreVein = (
    tileId: number,
    minYOffset: number,
    minAbsY: number,
    maxAbsY: number,
    count: number,
    minSize: number,
    maxSize: number
  ): void => {
    const total = Math.round(count * scale);
    for (let i = 0; i < total; i++) {
      const ox = rng.int(6, w - 7);
      const sy = world.surfaceY[ox];
      const yLo = Math.max(sy + minYOffset, minAbsY);
      const yHi = Math.min(h - 5, maxAbsY);
      if (yLo >= yHi) continue;
      let cx = ox;
      let cy = rng.int(yLo, yHi);
      const veinLength = rng.int(minSize, maxSize);
      for (let s = 0; s < veinLength; s++) {
        for (let dy = 0; dy <= 1; dy++) {
          for (let dx = 0; dx <= 1; dx++) {
            const tx = cx + dx;
            const ty = cy + dy;
            if (!world.inBounds(tx, ty)) continue;
            const existing = world.getTile(tx, ty);
            if (
              existing === TILE_ID.STONE ||
              existing === TILE_ID.DEEP_STONE ||
              existing === TILE_ID.SANDSTONE ||
              existing === TILE_ID.EBONSTONE ||
              existing === TILE_ID.CRIMSTONE ||
              existing === TILE_ID.PEARLSTONE ||
              existing === TILE_ID.ASH ||
              existing === TILE_ID.DIRT
            ) {
              if (rng.next() < 0.72) {
                world.setTile(tx, ty, tileId, false);
              }
            }
          }
        }
        cx += rng.int(-1, 1);
        cy += rng.int(-1, 1);
      }
    }
  };

  spawnOreVein(TILE_ID.COPPER_ORE, 4, Math.round(h * 0.28), Math.round(h * 0.65), 85, 3, 6);
  spawnOreVein(TILE_ID.IRON_ORE, 14, Math.round(h * 0.36), Math.round(h * 0.78), 68, 3, 6);
  spawnOreVein(TILE_ID.GOLD_ORE, 32, Math.round(h * 0.48), underworldStart, 48, 3, 5);
  spawnOreVein(TILE_ID.CRYSTAL_ORE, 54, cavernStart, underworldStart + 2, 32, 2, 4);
  spawnOreVein(TILE_ID.HELLSTONE, 10, underworldStart - 2, h - 4, 28, 3, 5);

  // 8. Underground water pockets
  const fillPocket = (tileId: number, cx: number, cy: number, halfW: number, depth: number): void => {
    for (let dy = 0; dy < depth; dy++) {
      const ty = cy + dy;
      if (ty <= 10 || ty >= h - 4) continue;
      const span = Math.max(1, halfW - Math.floor(dy * 0.4));
      for (let dx = -span; dx <= span; dx++) {
        const tx = cx + dx;
        if (tx <= 2 || tx >= w - 3) continue;
        if (world.getTile(tx, ty) === TILE_ID.AIR) {
          world.setTile(tx, ty, tileId, false);
        }
      }
    }
  };
  for (let i = 0; i < Math.round(18 * scale); i++) {
    const px = rng.int(16, w - 17);
    const py = rng.int(world.surfaceY[px] + 18, cavernStart + 12);
    fillPocket(TILE_ID.WATER, px, py, rng.int(4, 9), rng.int(3, 6));
  }

  // 9. Biome trees & vegetation
  let x = 8;
  while (x < w - 8) {
    const sy = world.surfaceY[x];
    const ground = world.getTile(x, sy);
    const airAbove = world.getTile(x, sy - 1) === TILE_ID.AIR;
    const tooCloseToSpawn = Math.abs(x - center) <= 4;

    if (!tooCloseToSpawn && airAbove && ground !== TILE_ID.AIR) {
      const biome = world.biomes[x];
      if ((biome === 'forest' || biome === 'jungle' || biome === 'hallow') && rng.next() < 0.72) {
        const th = biome === 'jungle' ? rng.int(7, 11) : rng.int(5, 9);
        for (let k = 1; k <= th; k++) {
          world.setTile(x, sy - k, TILE_ID.WOOD_LOG, false);
        }
        const crownY = sy - th;
        const leafId = biome === 'hallow' ? TILE_ID.GLOW_CAP : TILE_ID.LEAVES;
        for (let dy = -3; dy <= 1; dy++) {
          const r = dy === -3 || dy === 1 ? 1 : 2;
          for (let dx = -r; dx <= r; dx++) {
            const tx = x + dx;
            const ty = crownY + dy;
            if (world.inBounds(tx, ty) && world.getTile(tx, ty) === TILE_ID.AIR) {
              world.setTile(tx, ty, leafId, false);
            }
          }
        }
        x += rng.int(4, 9);
        continue;
      }

      if (biome === 'snow' && ground === TILE_ID.SNOW && rng.next() < 0.65) {
        const th = rng.int(6, 10);
        for (let k = 1; k <= th; k++) world.setTile(x, sy - k, TILE_ID.WOOD_LOG, false);
        for (let layer = 0; layer < 4; layer++) {
          const ty = sy - th + layer * 2 - 2;
          const r = layer === 0 ? 0 : layer === 1 ? 1 : 2;
          for (let dx = -r; dx <= r; dx++) {
            if (world.inBounds(x + dx, ty) && world.getTile(x + dx, ty) === TILE_ID.AIR) {
              world.setTile(x + dx, ty, TILE_ID.PINE_LEAVES, false);
            }
          }
        }
        x += rng.int(5, 11);
        continue;
      }

      if (biome === 'desert' && ground === TILE_ID.SAND && rng.next() < 0.5) {
        const th = rng.int(3, 6);
        for (let k = 1; k <= th; k++) world.setTile(x, sy - k, TILE_ID.CACTUS, false);
        x += rng.int(6, 13);
        continue;
      }
    }
    x += rng.int(2, 4);
  }

  // 10. Guaranteed safe spawn pedestal in center Forest
  let spawnSurface = world.surfaceY[center];
  for (let y = 10; y < h - 5; y++) {
    if (world.isSolid(center, y)) {
      spawnSurface = y;
      break;
    }
  }
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = 1; dy <= 4; dy++) {
      world.setTile(center + dx, spawnSurface - dy, TILE_ID.AIR, false);
    }
  }
  world.spawnTileX = center;
  world.spawnTileY = spawnSurface - 2;

  calculateFullWorldLight(world);
  world.markAllDirty();
  const durationMs = Math.round(performance.now() - start);
  return { world, durationMs };
}
