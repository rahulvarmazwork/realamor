/**
 * Procedural pixel-art texture generator.
 * Creates shaded 16x16 offscreen tile textures with deterministic noise, ore flecks,
 * grass overhangs, wood grain, crack stages, and React hotbar icon data URLs.
 * Zero external image files required.
 */

import { getItemDef } from '../data/items';
import { getTileDef, TILE_ID, TILES, type TileDef } from '../data/tiles';
import { hash2D } from '../world/noise';
import { TILE_SIZE } from '../world/chunks';

function drawNoiseBlock(
  ctx: CanvasRenderingContext2D,
  base: string,
  accent: string,
  dark: string,
  seed: number,
  density = 0.24
): void {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);

  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      const r = hash2D(x, y, seed);
      if (r < density * 0.55) {
        ctx.fillStyle = dark;
        ctx.fillRect(x, y, 1, 1);
      } else if (r > 1 - density * 0.55) {
        ctx.fillStyle = accent;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function addSubtleBevel(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 0, TILE_SIZE, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(0, TILE_SIZE - 1, TILE_SIZE, 1);
}

function renderTileTexture(def: TileDef, variant: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = TILE_SIZE;
  c.height = TILE_SIZE;
  const ctx = c.getContext('2d')!;
  const seed = def.id * 97 + variant * 31 + 13;

  switch (def.textureStyle) {
    case 'none':
      break;

    case 'turf': {
      drawNoiseBlock(ctx, def.color, '#8a5d3e', def.darkColor, seed, 0.28);
      // Pebbles in dirt body
      ctx.fillStyle = '#5c412c';
      ctx.fillRect((variant * 5 + 2) % 12, 10, 2, 2);
      // Lush green grass cap with hanging tufts
      ctx.fillStyle = def.accentColor;
      ctx.fillRect(0, 0, TILE_SIZE, 4);
      ctx.fillStyle = '#6ec255';
      ctx.fillRect(0, 0, TILE_SIZE, 2);
      for (let x = 0; x < TILE_SIZE; x += 2) {
        const drop = 4 + Math.floor(hash2D(x, variant, seed + 5) * 3);
        ctx.fillStyle = x % 4 === 0 ? def.accentColor : '#3a7a31';
        ctx.fillRect(x, 3, 2, drop - 2);
      }
      break;
    }

    case 'colored_turf': {
      drawNoiseBlock(ctx, def.color, def.darkColor, def.darkColor, seed, 0.28);
      ctx.fillStyle = def.accentColor;
      ctx.fillRect(0, 0, TILE_SIZE, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(0, 0, TILE_SIZE, 2);
      for (let x = 0; x < TILE_SIZE; x += 2) {
        const drop = 4 + Math.floor(hash2D(x, variant, seed + 7) * 3);
        ctx.fillStyle = def.accentColor;
        ctx.fillRect(x, 3, 2, drop - 2);
      }
      break;
    }

    case 'snow_turf': {
      drawNoiseBlock(ctx, def.color, '#876d5b', def.darkColor, seed, 0.25);
      // Thick frosted snow cap
      ctx.fillStyle = '#dbe8f5';
      ctx.fillRect(0, 0, TILE_SIZE, 5);
      ctx.fillStyle = '#f4f9ff';
      ctx.fillRect(0, 0, TILE_SIZE, 2);
      for (let x = 0; x < TILE_SIZE; x += 2) {
        const drop = 5 + Math.floor(hash2D(x, variant, seed + 9) * 3);
        ctx.fillStyle = '#c2d6e8';
        ctx.fillRect(x, 4, 2, drop - 3);
      }
      break;
    }

    case 'soil': {
      drawNoiseBlock(ctx, def.color, def.accentColor, def.darkColor, seed, 0.34);
      // Organic pebble flecks
      for (let i = 0; i < 3; i++) {
        const px = Math.floor(hash2D(i, 1, seed) * 13) + 1;
        const py = Math.floor(hash2D(i, 2, seed) * 13) + 1;
        ctx.fillStyle = i % 2 === 0 ? '#5c3c27' : '#9c7150';
        ctx.fillRect(px, py, 2, 1);
      }
      break;
    }

    case 'sand': {
      drawNoiseBlock(ctx, def.color, def.accentColor, def.darkColor, seed, 0.28);
      // Wind ripples
      ctx.fillStyle = 'rgba(255,248,220,0.28)';
      ctx.fillRect((variant * 3) % 8, 4, 7, 1);
      ctx.fillRect(((variant * 5) + 4) % 9, 11, 6, 1);
      break;
    }

    case 'sandstone': {
      drawNoiseBlock(ctx, def.color, def.accentColor, def.darkColor, seed, 0.22);
      // Horizontal sedimentary bands
      ctx.fillStyle = 'rgba(115,72,36,0.3)';
      ctx.fillRect(0, 3, TILE_SIZE, 2);
      ctx.fillRect(0, 9, TILE_SIZE, 2);
      ctx.fillStyle = 'rgba(255,226,184,0.2)';
      ctx.fillRect(0, 5, TILE_SIZE, 1);
      ctx.fillRect(0, 12, TILE_SIZE, 1);
      addSubtleBevel(ctx);
      break;
    }

    case 'rock':
    case 'deep_rock': {
      drawNoiseBlock(ctx, def.color, def.accentColor, def.darkColor, seed, 0.3);
      // Subtle fracture lines
      ctx.fillStyle = def.darkColor;
      const fx = Math.floor(hash2D(1, variant, seed) * 9) + 2;
      const fy = Math.floor(hash2D(2, variant, seed) * 8) + 2;
      ctx.fillRect(fx, fy, 4, 1);
      ctx.fillRect(fx + 2, fy + 1, 3, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(fx, fy - 1, 3, 1);
      addSubtleBevel(ctx);
      break;
    }

    case 'ice': {
      drawNoiseBlock(ctx, def.color, def.accentColor, def.darkColor, seed, 0.16);
      // Diagonal crystalline streaks
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(2 + i, 9 - i, 2, 1);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(9, 11, 4, 1);
      addSubtleBevel(ctx);
      break;
    }

    case 'ore': {
      drawNoiseBlock(ctx, def.color, '#7e8896', '#3d444f', seed, 0.28);
      // Prominent shaded ore nodules so veins pop in caves
      const clusters = [
        [2, 2, 4, 3],
        [9, 4, 4, 4],
        [4, 9, 5, 4],
        [11, 11, 3, 3],
      ];
      for (let i = 0; i < clusters.length; i++) {
        const [cx, cy, cw, ch] = clusters[i];
        const ox = (cx + variant) % 12;
        const oy = (cy + (i % 2 === 0 ? variant : 0)) % 12;
        ctx.fillStyle = def.darkColor;
        ctx.fillRect(ox, oy, cw, ch);
        ctx.fillStyle = def.accentColor;
        ctx.fillRect(ox + 1, oy, Math.max(1, cw - 1), Math.max(1, ch - 1));
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(ox + 1, oy, 1, 1);
      }
      addSubtleBevel(ctx);
      break;
    }

    case 'bark': {
      // Narrower vertical trunk centered inside the 16x16 cell
      ctx.fillStyle = def.darkColor;
      ctx.fillRect(3, 0, 10, TILE_SIZE);
      ctx.fillStyle = def.color;
      ctx.fillRect(4, 0, 8, TILE_SIZE);
      ctx.fillStyle = def.accentColor;
      ctx.fillRect(5, 0, 2, TILE_SIZE);
      ctx.fillStyle = def.darkColor;
      ctx.fillRect(9, 2 + (variant * 3) % 8, 1, 5);
      ctx.fillRect(6, 7 + (variant * 2) % 6, 1, 4);
      break;
    }

    case 'foliage':
    case 'pine': {
      for (let y = 0; y < TILE_SIZE; y++) {
        for (let x = 0; x < TILE_SIZE; x++) {
          const edge = x === 0 || x === 15 || y === 0 || y === 15;
          const r = hash2D(x, y, seed);
          if (edge && r < 0.42) continue; // airy organic canopy edge
          if (def.textureStyle === 'pine' && y <= 3 && r > 0.35) {
            ctx.fillStyle = def.accentColor; // snow dusting on pine needles
          } else if (r < 0.32) {
            ctx.fillStyle = def.darkColor;
          } else if (r > 0.72) {
            ctx.fillStyle = def.accentColor;
          } else {
            ctx.fillStyle = def.color;
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
      break;
    }

    case 'cactus': {
      ctx.fillStyle = def.darkColor;
      ctx.fillRect(3, 0, 10, TILE_SIZE);
      ctx.fillStyle = def.color;
      ctx.fillRect(4, 0, 8, TILE_SIZE);
      ctx.fillStyle = def.accentColor;
      ctx.fillRect(6, 0, 2, TILE_SIZE);
      ctx.fillRect(10, 0, 1, TILE_SIZE);
      // Small pale spines
      ctx.fillStyle = '#dce8b5';
      ctx.fillRect(2, 4, 1, 1);
      ctx.fillRect(13, 8, 1, 1);
      ctx.fillRect(2, 12, 1, 1);
      break;
    }

    case 'planks': {
      drawNoiseBlock(ctx, def.color, def.accentColor, def.darkColor, seed, 0.16);
      // Horizontal plank seams & subtle nails
      ctx.fillStyle = def.darkColor;
      ctx.fillRect(0, 0, TILE_SIZE, 1);
      ctx.fillRect(0, 5, TILE_SIZE, 1);
      ctx.fillRect(0, 10, TILE_SIZE, 1);
      ctx.fillRect(0, 15, TILE_SIZE, 1);
      ctx.fillStyle = def.accentColor;
      ctx.fillRect(0, 1, TILE_SIZE, 1);
      ctx.fillRect(0, 6, TILE_SIZE, 1);
      ctx.fillRect(0, 11, TILE_SIZE, 1);
      ctx.fillStyle = '#4f321a';
      ctx.fillRect(2, 3, 1, 1);
      ctx.fillRect(13, 3, 1, 1);
      ctx.fillRect(7, 8, 1, 1);
      ctx.fillRect(2, 13, 1, 1);
      ctx.fillRect(13, 13, 1, 1);
      break;
    }

    case 'torch': {
      // Wooden handle
      ctx.fillStyle = '#4f3018';
      ctx.fillRect(6, 7, 4, 8);
      ctx.fillStyle = '#875732';
      ctx.fillRect(7, 7, 2, 8);
      // Warm flame tip
      ctx.fillStyle = '#e06716';
      ctx.fillRect(5, 3, 6, 5);
      ctx.fillStyle = '#ffbe3d';
      ctx.fillRect(6, 2, 4, 5);
      ctx.fillStyle = '#fff5bd';
      ctx.fillRect(7, 3, 2, 3);
      break;
    }

    case 'workbench': {
      // Legs
      ctx.fillStyle = def.darkColor;
      ctx.fillRect(1, 9, 3, 7);
      ctx.fillRect(12, 9, 3, 7);
      // Crossbeam
      ctx.fillStyle = def.color;
      ctx.fillRect(2, 12, 12, 2);
      // Tabletop
      ctx.fillStyle = def.darkColor;
      ctx.fillRect(0, 5, 16, 4);
      ctx.fillStyle = def.accentColor;
      ctx.fillRect(0, 5, 16, 2);
      ctx.fillStyle = def.color;
      ctx.fillRect(1, 7, 14, 2);
      // Small tool detail on table
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(3, 3, 4, 2);
      ctx.fillStyle = '#d99a5b';
      ctx.fillRect(10, 4, 4, 1);
      break;
    }

    case 'obsidian': {
      drawNoiseBlock(ctx, def.color, def.accentColor, def.darkColor, seed, 0.28);
      ctx.fillStyle = 'rgba(139, 92, 246, 0.25)';
      ctx.fillRect(2, 2, 4, 2);
      ctx.fillRect(9, 10, 4, 2);
      addSubtleBevel(ctx);
      break;
    }

    case 'bedrock': {
      drawNoiseBlock(ctx, def.color, def.accentColor, def.darkColor, seed, 0.42);
      ctx.fillStyle = '#0c0f14';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 8, 16, 1);
      break;
    }

    case 'liquid': {
      ctx.fillStyle = def.id === TILE_ID.LAVA ? '#e0531b' : 'rgba(42,124,181,0.78)';
      ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
      for (let y = 0; y < TILE_SIZE; y += 2) {
        const shift = (y + variant * 3) % 8;
        ctx.fillStyle =
          def.id === TILE_ID.LAVA
            ? y % 4 === 0
              ? 'rgba(255,212,92,0.5)'
              : 'rgba(143,36,14,0.45)'
            : 'rgba(155,220,255,0.28)';
        ctx.fillRect(shift, y, 5, 1);
      }
      break;
    }
  }

  return c;
}

function renderCrackStage(stage: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = TILE_SIZE;
  c.height = TILE_SIZE;
  const ctx = c.getContext('2d')!;
  const branches = stage + 2;

  ctx.strokeStyle = 'rgba(10, 14, 20, 0.85)';
  ctx.lineWidth = 1.2;

  for (let b = 0; b < branches; b++) {
    const angle = (b / branches) * Math.PI * 2 + 0.35;
    const len = 2.2 + stage * 1.45;
    ctx.beginPath();
    ctx.moveTo(8, 8);
    ctx.lineTo(8 + Math.cos(angle) * len * 0.55, 8 + Math.sin(angle) * len * 0.55);
    ctx.lineTo(
      8 + Math.cos(angle + 0.25) * len,
      8 + Math.sin(angle - 0.25) * len
    );
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(7, 7, 2, 1);
  return c;
}

export class TextureAtlas {
  private tileVariants = new Map<number, HTMLCanvasElement[]>();
  readonly crackStages: HTMLCanvasElement[] = [];
  private wallTile: HTMLCanvasElement;
  private itemIconUrls = new Map<string, string>();
  private itemIconCanvases = new Map<string, HTMLCanvasElement>();

  constructor() {
    for (const def of TILES) {
      if (def.id === TILE_ID.AIR) continue;
      const variants = [
        renderTileTexture(def, 0),
        renderTileTexture(def, 1),
        renderTileTexture(def, 2),
      ];
      this.tileVariants.set(def.id, variants);
    }

    for (let s = 0; s < 5; s++) {
      this.crackStages.push(renderCrackStage(s));
    }

    // Subdued background cave wall texture
    const wc = document.createElement('canvas');
    wc.width = TILE_SIZE;
    wc.height = TILE_SIZE;
    const wctx = wc.getContext('2d')!;
    drawNoiseBlock(wctx, '#2b303a', '#353c48', '#20242c', 777, 0.32);
    this.wallTile = wc;
  }

  getTile(tileId: number, worldX: number, worldY: number): HTMLCanvasElement | null {
    const arr = this.tileVariants.get(tileId);
    if (!arr) return null;
    const idx = Math.abs((worldX * 7 + worldY * 13) % arr.length);
    return arr[idx];
  }

  getWall(): HTMLCanvasElement {
    return this.wallTile;
  }

  getItemIconCanvas(itemId: string): HTMLCanvasElement | null {
    const cached = this.itemIconCanvases.get(itemId);
    if (cached) return cached;

    const item = getItemDef(itemId);
    if (!item) return null;

    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext('2d')!;

    if (item.toolKind === 'pickaxe') {
      // Diagonal wooden handle
      ctx.fillStyle = '#5c3a21';
      for (let i = 0; i < 10; i++) ctx.fillRect(3 + i, 12 - i, 2, 2);
      ctx.fillStyle = '#a67247';
      for (let i = 0; i < 9; i++) ctx.fillRect(4 + i, 11 - i, 1, 1);
      // Curved pick head
      ctx.fillStyle = item.color;
      ctx.fillRect(5, 2, 7, 2);
      ctx.fillRect(10, 3, 3, 3);
      ctx.fillRect(12, 5, 2, 5);
      ctx.fillStyle = item.accentColor;
      ctx.fillRect(6, 2, 5, 1);
      ctx.fillRect(11, 3, 2, 2);
    } else if (item.toolKind === 'axe') {
      // Wooden handle
      ctx.fillStyle = '#5c3a21';
      for (let i = 0; i < 10; i++) ctx.fillRect(3 + i, 12 - i, 2, 2);
      ctx.fillStyle = '#a67247';
      for (let i = 0; i < 9; i++) ctx.fillRect(4 + i, 11 - i, 1, 1);
      // Broad axe blade
      ctx.fillStyle = '#64748b';
      ctx.fillRect(8, 2, 5, 5);
      ctx.fillRect(10, 1, 3, 2);
      ctx.fillStyle = item.accentColor;
      ctx.fillRect(12, 2, 1, 5);
      ctx.fillRect(9, 2, 3, 2);
    } else if (item.toolKind === 'sword') {
      // Hilt & guard
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(2, 11, 3, 3);
      ctx.fillStyle = '#d9a441';
      ctx.fillRect(3, 8, 5, 2);
      ctx.fillRect(5, 10, 2, 2);
      // Diagonal blade
      ctx.fillStyle = item.color;
      for (let i = 0; i < 8; i++) ctx.fillRect(6 + i, 8 - i, 2, 3);
      ctx.fillStyle = item.accentColor;
      for (let i = 0; i < 7; i++) ctx.fillRect(7 + i, 8 - i, 1, 1);
    } else if (item.toolKind === 'net') {
      // Handle
      ctx.fillStyle = '#8f5e35';
      for (let i = 0; i < 7; i++) ctx.fillRect(2 + i, 13 - i, 2, 2);
      // Net hoop & mesh
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(7, 2, 7, 1);
      ctx.fillRect(7, 7, 7, 1);
      ctx.fillRect(7, 2, 1, 6);
      ctx.fillRect(13, 2, 1, 6);
      ctx.fillStyle = 'rgba(226,232,240,0.45)';
      ctx.fillRect(8, 3, 5, 4);
    } else if (item.toolKind === 'bow') {
      ctx.fillStyle = item.accentColor;
      ctx.fillRect(5, 2, 2, 12);
      ctx.fillRect(7, 3, 2, 2);
      ctx.fillRect(8, 5, 2, 6);
      ctx.fillRect(7, 11, 2, 2);
      ctx.fillStyle = item.color;
      ctx.fillRect(4, 2, 1, 12);
    } else if (item.toolKind === 'staff') {
      ctx.fillStyle = '#5c3a21';
      for (let i = 0; i < 10; i++) ctx.fillRect(3 + i, 12 - i, 2, 2);
      ctx.fillStyle = item.color;
      ctx.fillRect(9, 2, 5, 5);
      ctx.fillStyle = item.accentColor;
      ctx.fillRect(10, 3, 3, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(11, 3, 1, 1);
    } else if (item.toolKind === 'rod') {
      ctx.fillStyle = item.color;
      for (let i = 0; i < 10; i++) ctx.fillRect(2 + i, 12 - i, 1, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(12, 3, 1, 8);
      ctx.fillStyle = item.accentColor;
      ctx.fillRect(11, 10, 3, 3);
    } else if (item.toolKind === 'seed') {
      ctx.fillStyle = item.color;
      ctx.fillRect(4, 8, 8, 5);
      ctx.fillRect(6, 5, 4, 3);
      ctx.fillStyle = item.accentColor;
      ctx.fillRect(5, 9, 2, 2);
      ctx.fillRect(9, 10, 2, 2);
    } else if (item.healAmount) {
      // Flask / Healing Fruit icon
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(6, 2, 4, 2);
      ctx.fillStyle = item.color;
      ctx.fillRect(4, 5, 8, 8);
      ctx.fillRect(5, 4, 6, 10);
      ctx.fillStyle = item.accentColor;
      ctx.fillRect(5, 6, 3, 3);
    } else if (item.category === 'summon') {
      // Glowing boss relic medallion
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(4, 3, 8, 11);
      ctx.fillStyle = item.color;
      ctx.fillRect(5, 2, 6, 11);
      ctx.fillRect(3, 5, 10, 6);
      ctx.fillStyle = item.accentColor;
      ctx.fillRect(6, 5, 4, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(7, 6, 2, 2);
    } else if (item.placeTileId !== undefined && item.placeTileId !== TILE_ID.AIR) {
      const tileCanvas = this.getTile(item.placeTileId, 0, 0);
      if (tileCanvas) {
        const def = getTileDef(item.placeTileId);
        if (def.opaque) {
          ctx.drawImage(tileCanvas, 2, 2, 12, 12);
          ctx.strokeStyle = 'rgba(0,0,0,0.45)';
          ctx.strokeRect(1.5, 1.5, 13, 13);
        } else {
          ctx.drawImage(tileCanvas, 0, 0, 16, 16);
        }
      }
    } else {
      // Raw ore nugget / crystal shard icon
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(4, 5, 9, 8);
      ctx.fillStyle = item.color;
      ctx.fillRect(3, 4, 9, 8);
      ctx.fillRect(5, 3, 5, 2);
      ctx.fillRect(4, 12, 6, 1);
      ctx.fillStyle = item.accentColor;
      ctx.fillRect(4, 4, 4, 3);
      ctx.fillRect(6, 5, 2, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(5, 4, 1, 1);
    }

    this.itemIconCanvases.set(itemId, c);
    return c;
  }

  getItemIconDataUrl(itemId: string): string {
    const cached = this.itemIconUrls.get(itemId);
    if (cached) return cached;
    const c = this.getItemIconCanvas(itemId);
    if (!c) return '';
    const url = c.toDataURL();
    this.itemIconUrls.set(itemId, url);
    return url;
  }
}
