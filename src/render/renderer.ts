/**
 * High-performance Canvas 2D world renderer.
 * - Renders only chunks/tiles visible inside the active camera viewport
 * - Caches static 32x32 chunk terrain to offscreen canvases (rebuilds only when dirty)
 * - Smooth parallax background hills & clouds matched to current biome
 * - Crisp procedural miner sprite with headlamp, trailing scarf, and swinging tool
 * - Local flood-fill lighting darkness overlay with flickering torch/lava warmth
 */

import type { Camera } from '../core/camera';
import { BIOMES } from '../data/biomes';
import { getItemDef } from '../data/items';
import { getTileDef, TILE_ID } from '../data/tiles';
import type { ActiveBoss } from '../entities/bosses';
import type { EnemyEntity } from '../entities/enemies';
import type { AnimalEntity, BirdEntity } from '../entities/fauna';
import type { ItemDropManager } from '../entities/itemDrop';
import type { NpcEntity } from '../entities/npcs';
import type { ParticleSystem } from '../entities/particles';
import type { Player } from '../entities/player';
import type { CombatEffectsManager } from '../entities/projectiles';
import type { ActivitiesManager } from '../systems/activities';
import type { Inventory } from '../systems/inventory';
import type { MiningState, TargetInfo } from '../systems/mining';
import type { RemotePeer } from '../systems/multiplayer';
import { CHUNK_SIZE, TILE_SIZE, type Chunk, type World } from '../world/chunks';
import { drawCustomCharacter } from './characterDraw';
import {
  drawAnimalSprite,
  drawBirdSprite,
  drawBossSprite,
  drawCombatEffects,
  drawEnemySprite,
  drawPetBird,
} from './creatureRenderer';
import type { TextureAtlas } from './textures';

export interface RenderStats {
  visibleChunks: number;
  rebuiltChunks: number;
  totalChunks: number;
}

interface Cloud {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
}

export class GameRenderer {
  private ctx: CanvasRenderingContext2D;
  private clouds: Cloud[] = [];
  stats: RenderStats = { visibleChunks: 0, rebuiltChunks: 0, totalChunks: 0 };

  constructor(private canvas: HTMLCanvasElement, private atlas: TextureAtlas) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;

    // Seed gentle clouds across sky layer
    for (let i = 0; i < 16; i++) {
      this.clouds.push({
        x: Math.random() * 2200,
        y: 28 + Math.random() * 145,
        w: 58 + Math.random() * 88,
        h: 16 + Math.random() * 14,
        speed: 5 + Math.random() * 11,
      });
    }
  }

  private ensureChunkCanvas(world: World, chunk: Chunk): HTMLCanvasElement {
    const pxSize = CHUNK_SIZE * TILE_SIZE;
    if (!chunk.canvas) {
      chunk.canvas = document.createElement('canvas');
      chunk.canvas.width = pxSize;
      chunk.canvas.height = pxSize;
      chunk.dirty = true;
    }

    if (!chunk.dirty) return chunk.canvas;

    const cctx = chunk.canvas.getContext('2d')!;
    cctx.clearRect(0, 0, pxSize, pxSize);
    cctx.imageSmoothingEnabled = false;

    const baseX = chunk.cx * CHUNK_SIZE;
    const baseY = chunk.cy * CHUNK_SIZE;
    const wallTex = this.atlas.getWall();

    for (let ly = 0; ly < CHUNK_SIZE; ly++) {
      const wy = baseY + ly;
      if (wy >= world.height) break;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = baseX + lx;
        if (wx >= world.width) break;

        const idx = (ly << 5) | lx;
        const tileId = chunk.tiles[idx];
        const wallId = chunk.walls[idx];
        const def = getTileDef(tileId);
        const dx = lx * TILE_SIZE;
        const dy = ly * TILE_SIZE;

        // Draw underground cave backdrop wall where open or behind non-opaque tiles
        if (wallId > 0 && !def.opaque) {
          cctx.drawImage(wallTex, dx, dy);
        }

        if (tileId !== TILE_ID.AIR) {
          const tex = this.atlas.getTile(tileId, wx, wy);
          if (tex) {
            cctx.drawImage(tex, dx, dy);
          }
          // Subtle dark bottom edge where solid block meets air below
          if (def.opaque && wy < world.height - 1 && !world.isSolid(wx, wy + 1)) {
            cctx.fillStyle = 'rgba(0,0,0,0.2)';
            cctx.fillRect(dx, dy + TILE_SIZE - 1, TILE_SIZE, 1);
          }
        }
      }
    }

    chunk.dirty = false;
    this.stats.rebuiltChunks++;
    return chunk.canvas;
  }

  private drawSkyAndParallax(
    camera: Camera,
    world: World,
    elapsedSec: number,
    viewW: number,
    viewH: number
  ): void {
    const ctx = this.ctx;
    const centerTileX = Math.floor(camera.x / TILE_SIZE);
    const centerTileY = Math.floor(camera.y / TILE_SIZE);
    const biome = BIOMES[world.getBiomeAt(centerTileX)];
    const surfaceY = world.surfaceY[Math.max(0, Math.min(world.width - 1, centerTileX))];
    const depthRatio = Math.max(0, Math.min(1, (centerTileY - surfaceY) / 38));

    // Sky gradient transitions cleanly into slate subterranean backdrop as player descends
    const grad = ctx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, biome.skyTop);
    grad.addColorStop(1, biome.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, viewH);

    // Subtle warm sun halo on surface
    if (depthRatio < 0.9) {
      const sunX = viewW * 0.78 - camera.x * 0.015;
      const sunY = viewH * 0.22 - camera.y * 0.02;
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 92);
      sunGrad.addColorStop(0, 'rgba(255, 246, 200, 0.92)');
      sunGrad.addColorStop(0.28, 'rgba(255, 232, 165, 0.45)');
      sunGrad.addColorStop(1, 'rgba(255, 232, 165, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 92, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft drifting clouds
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    for (const cl of this.clouds) {
      const sx = ((cl.x + elapsedSec * cl.speed - camera.x * 0.14) % (viewW + 280) + (viewW + 280)) % (viewW + 280) - 140;
      const sy = cl.y - (camera.y - surfaceY * TILE_SIZE) * 0.08;
      if (sy > -40 && sy < viewH * 0.72) {
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.round(cl.w), Math.round(cl.h));
        ctx.fillRect(Math.round(sx + 10), Math.round(sy - 7), Math.round(cl.w - 22), 8);
      }
    }

    // Distant mountain ridge silhouette
    const horizonBase = viewH * 0.58 - (camera.y - surfaceY * TILE_SIZE) * 0.12;
    ctx.fillStyle = biome.farHillColor;
    ctx.beginPath();
    ctx.moveTo(0, viewH);
    for (let sx = 0; sx <= viewW + 32; sx += 32) {
      const wx = sx + camera.x * 0.18;
      const h = Math.sin(wx * 0.0045) * 34 + Math.cos(wx * 0.011) * 18;
      ctx.lineTo(sx, horizonBase + h);
    }
    ctx.lineTo(viewW, viewH);
    ctx.closePath();
    ctx.fill();

    // Closer rolling hill layer
    ctx.fillStyle = biome.nearHillColor;
    ctx.beginPath();
    ctx.moveTo(0, viewH);
    for (let sx = 0; sx <= viewW + 24; sx += 24) {
      const wx = sx + camera.x * 0.34;
      const h = Math.sin(wx * 0.007 + 2) * 24 + Math.cos(wx * 0.019) * 11;
      ctx.lineTo(sx, horizonBase + 46 + h);
    }
    ctx.lineTo(viewW, viewH);
    ctx.closePath();
    ctx.fill();

    // Deep underground backdrop fade
    if (depthRatio > 0) {
      ctx.fillStyle = `rgba(12, 16, 23, ${Math.min(0.95, depthRatio * 0.95)})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  private drawNpcSprite(npc: NpcEntity, elapsedSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(Math.round(npc.x + 6), Math.round(npc.y + 26));
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(-5, -1, 10, 2);

    ctx.save();
    ctx.scale(npc.facing, 1);
    const step = Math.abs(npc.vx) > 2 ? Math.sin(elapsedSec * 9) * 2 : 0;
    // Legs
    ctx.fillStyle = '#2d231e';
    ctx.fillRect(Math.round(-3 - step * 0.5), -6, 3, 6);
    ctx.fillRect(Math.round(1 + step * 0.5), -6, 3, 6);
    // Coat
    ctx.fillStyle = npc.coatColor;
    ctx.fillRect(-4, -17, 8, 11);
    ctx.fillStyle = '#d6b48a';
    ctx.fillRect(-4, -10, 8, 2);
    // Head
    ctx.fillStyle = '#f0c49b';
    ctx.fillRect(-4, -24, 8, 7);
    ctx.fillStyle = '#1e2430';
    ctx.fillRect(2, -21, 1, 2);
    // Hair
    ctx.fillStyle = npc.hairColor;
    ctx.fillRect(-4, -25, 8, 3);
    ctx.fillRect(-4, -23, 2, 4);
    ctx.restore();

    // Overhead name tag
    ctx.font = 'bold 6px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(13,19,28,0.75)';
    ctx.fillRect(-16, -35, 32, 8);
    ctx.fillStyle = '#fde68a';
    ctx.fillText(npc.name, 0, -29);
    ctx.restore();
  }

  private drawRemotePeer(peer: RemotePeer, elapsedSec: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(Math.round(peer.x + 6), Math.round(peer.y + 26));
    drawCustomCharacter(ctx, {
      appearance: peer.appearance,
      elapsedSec,
      facing: peer.facing,
      bob: Math.sin(elapsedSec * 4) * 0.6,
      showWisp: peer.appearance.classId === 'warden',
    });

    ctx.font = 'bold 6px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(13,19,28,0.78)';
    const label = (peer.username || peer.appearance.name || 'Ally').slice(0, 12);
    ctx.fillRect(-18, -36, 36, 8);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText(label, 0, -30);
    ctx.restore();
  }

  private drawPlayer(
    player: Player,
    inventory: Inventory,
    alpha: number,
    elapsedSec: number
  ): void {
    const ctx = this.ctx;
    const pos = player.getRenderPosition(alpha);
    const cx = pos.x + player.w * 0.5;
    const footY = pos.y + player.h;

    // Active grappling hook chain
    if (player.grappleActive) {
      ctx.save();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, pos.y + 10);
      ctx.lineTo(player.grappleX, player.grappleY);
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(Math.round(player.grappleX - 2.5), Math.round(player.grappleY - 2.5), 5, 5);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(footY));

    const stride = player.grounded ? Math.sin(player.walkPhase * 2) * 2.5 : 2;
    const bob = player.grounded && Math.abs(player.vx) > 10 ? Math.abs(Math.sin(player.walkPhase * 2)) * 1.1 : 0;

    if (player.hitFlashTimer > 0) {
      ctx.filter = 'brightness(2.2)';
    }

    drawCustomCharacter(ctx, {
      appearance: player.appearance,
      elapsedSec,
      stride,
      bob,
      facing: player.facing,
      mounted: player.mounted,
      canGlide: player.canGlide,
      grounded: player.grounded,
      walkPhase: player.walkPhase,
      isMoving: Math.abs(player.vx) > 12,
      showWisp: player.appearance.classId === 'warden',
    });

    // Held tool / block with swing arc
    ctx.save();
    ctx.scale(player.facing, 1);
    if (player.mounted) ctx.translate(0, -6);
    const held = inventory.getSelected();
    const heldIcon = held ? this.atlas.getItemIconCanvas(held.itemId) : null;
    if (held && heldIcon) {
      const heldDef = getItemDef(held.itemId);
      let angle = -0.3;
      if (player.swingActive) {
        const t = 1 - player.swingTimer / player.swingDuration;
        angle = -1.65 + t * 2.55;
      }
      if (heldDef?.toolKind === 'sword' && player.swingActive) {
        ctx.save();
        ctx.strokeStyle = heldDef.accentColor;
        ctx.lineWidth = 3;
        ctx.globalAlpha = Math.max(0.2, player.swingTimer / player.swingDuration);
        ctx.beginPath();
        ctx.arc(4, -14 - bob, 24, -1.1, 0.85);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.translate(2, Math.round(-14 - bob));
      ctx.rotate(angle);
      if (heldDef?.toolKind) {
        ctx.drawImage(heldIcon, 0, -11, 13, 13);
      } else {
        ctx.drawImage(heldIcon, 2, -6, 9, 9);
      }
      ctx.restore();
    }
    ctx.restore();

    ctx.restore();
  }

  render(
    world: World,
    camera: Camera,
    player: Player,
    inventory: Inventory,
    drops: ItemDropManager,
    particles: ParticleSystem,
    mining: MiningState,
    target: TargetInfo | null,
    enemies: EnemyEntity[],
    birds: BirdEntity[],
    animals: AnimalEntity[],
    activeBoss: ActiveBoss | null,
    fx: CombatEffectsManager,
    isNight: boolean,
    alpha: number,
    elapsedSec: number,
    npcs: NpcEntity[] = [],
    peers: RemotePeer[] = [],
    activities?: ActivitiesManager
  ): void {
    const ctx = this.ctx;
    const viewW = camera.viewportW;
    const viewH = camera.viewportH;
    const center = camera.getRenderCenter(alpha);
    const bounds = camera.getBounds(alpha);

    this.stats.visibleChunks = 0;
    this.stats.rebuiltChunks = 0;
    this.stats.totalChunks = world.chunks.length;

    ctx.imageSmoothingEnabled = false;

    // 1. Sky + parallax background
    this.drawSkyAndParallax(camera, world, elapsedSec, viewW, viewH);
    if (isNight) {
      ctx.fillStyle = 'rgba(10, 14, 34, 0.56)';
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // 2. Transform into world camera space
    ctx.save();
    ctx.translate(Math.round(viewW * 0.5), Math.round(viewH * 0.5));
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-Math.round(center.x), -Math.round(center.y));

    // 3. Draw ONLY visible chunk canvases
    const minCx = Math.max(0, Math.floor(bounds.minTileX / CHUNK_SIZE));
    const maxCx = Math.min(world.chunksX - 1, Math.floor(bounds.maxTileX / CHUNK_SIZE));
    const minCy = Math.max(0, Math.floor(bounds.minTileY / CHUNK_SIZE));
    const maxCy = Math.min(world.chunksY - 1, Math.floor(bounds.maxTileY / CHUNK_SIZE));

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const chunk = world.getChunk(cx, cy);
        if (!chunk) continue;
        const cCanvas = this.ensureChunkCanvas(world, chunk);
        ctx.drawImage(cCanvas, cx * CHUNK_SIZE * TILE_SIZE, cy * CHUNK_SIZE * TILE_SIZE);
        this.stats.visibleChunks++;
      }
    }

    // 4. Subtle animated torch/lava glows over visible light emitters
    const flicker = 0.88 + Math.sin(elapsedSec * 11) * 0.08 + Math.cos(elapsedSec * 17) * 0.04;
    for (let ty = bounds.minTileY; ty <= bounds.maxTileY; ty++) {
      for (let tx = bounds.minTileX; tx <= bounds.maxTileX; tx++) {
        const tid = world.getTile(tx, ty);
        if (tid === TILE_ID.TORCH) {
          const gx = tx * TILE_SIZE + 8;
          const gy = ty * TILE_SIZE + 5;
          const r = 48 * flicker;
          const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, r);
          g.addColorStop(0, 'rgba(255, 200, 105, 0.28)');
          g.addColorStop(1, 'rgba(255, 160, 60, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
        } else if (tid === TILE_ID.LAVA) {
          const gx = tx * TILE_SIZE + 8;
          const gy = ty * TILE_SIZE + 8;
          ctx.fillStyle = 'rgba(255, 120, 40, 0.14)';
          ctx.fillRect(gx - 18, gy - 18, 36, 36);
        }
      }
    }

    // 5. Dropped collectible items
    for (const d of drops.drops) {
      if (
        d.x < bounds.left - 16 ||
        d.x > bounds.right + 16 ||
        d.y < bounds.top - 16 ||
        d.y > bounds.bottom + 16
      ) {
        continue;
      }
      const icon = this.atlas.getItemIconCanvas(d.itemId);
      if (!icon) continue;
      const bob = Math.sin(elapsedSec * 5 + d.bobOffset) * 1.8;
      ctx.drawImage(icon, Math.round(d.x - 5.5), Math.round(d.y - 5.5 + bob), 11, 11);
    }

    // 5a. Planted farming crops (3 visual stages: sprout -> bud -> glowing Life Fruit)
    if (activities) {
      for (const crop of activities.crops) {
        const cx = crop.tx * TILE_SIZE + 8;
        const baseY = (crop.ty + 1) * TILE_SIZE;
        ctx.fillStyle = '#22c55e';
        if (crop.growth < 0.35) {
          ctx.fillRect(cx - 1, baseY - 4, 2, 4);
          ctx.fillRect(cx - 3, baseY - 4, 2, 1);
          ctx.fillRect(cx + 1, baseY - 5, 2, 1);
        } else if (crop.growth < 1) {
          ctx.fillRect(cx - 1, baseY - 9, 2, 9);
          ctx.fillRect(cx - 4, baseY - 6, 3, 2);
          ctx.fillRect(cx + 1, baseY - 8, 3, 2);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(cx - 1, baseY - 11, 2, 2);
        } else {
          ctx.fillRect(cx - 1, baseY - 11, 2, 11);
          ctx.fillRect(cx - 5, baseY - 7, 4, 2);
          ctx.fillRect(cx + 1, baseY - 8, 4, 2);
          const glow = 0.7 + Math.sin(elapsedSec * 5) * 0.3;
          ctx.fillStyle = `rgba(244, 63, 94, ${glow})`;
          ctx.beginPath();
          ctx.arc(cx, baseY - 12, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fda4af';
          ctx.fillRect(cx - 2, baseY - 14, 2, 2);
        }
      }
    }

    // 5b. Passive animals & birds
    for (const a of animals) {
      if (a.x + a.def.width < bounds.left - 16 || a.x > bounds.right + 16) continue;
      drawAnimalSprite(ctx, a);
    }
    for (const b of birds) {
      if (b.x + b.def.width < bounds.left - 16 || b.x > bounds.right + 16) continue;
      drawBirdSprite(ctx, b);
    }

    // 5b2. Friendly camp NPCs & remote Co-op peers
    for (const npc of npcs) {
      this.drawNpcSprite(npc, elapsedSec);
    }
    for (const peer of peers) {
      this.drawRemotePeer(peer, elapsedSec);
    }

    // 5c. Hostile enemies
    for (const e of enemies) {
      if (e.x + e.def.width < bounds.left - 24 || e.x > bounds.right + 24) continue;
      drawEnemySprite(ctx, e);
    }

    // 5d. Active boss
    if (activeBoss) {
      drawBossSprite(ctx, activeBoss);
    }

    // 6. Player character + shoulder bird pet
    if (player.petBirdId) {
      drawPetBird(ctx, player.petBirdId, player.petX, player.petY, player.facing, elapsedSec);
    }
    this.drawPlayer(player, inventory, alpha, elapsedSec);

    // 6a. Fishing line & bobber
    if (activities?.fishing.active) {
      const f = activities.fishing;
      const bobOffset = f.biteReady ? Math.sin(elapsedSec * 28) * 3 : Math.sin(elapsedSec * 4) * 1;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(player.centerX + player.facing * 8, player.y + 8);
      ctx.quadraticCurveTo(
        (player.centerX + f.bobberX) * 0.5,
        Math.min(player.y, f.bobberY) - 10,
        f.bobberX,
        f.bobberY + bobOffset
      );
      ctx.stroke();

      if (f.biteReady) {
        const ring = 4 + ((elapsedSec * 18) % 10);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(f.bobberX, f.bobberY + 2, ring, ring * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(Math.round(f.bobberX - 2), Math.round(f.bobberY - 3 + bobOffset), 4, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(Math.round(f.bobberX - 2), Math.round(f.bobberY + bobOffset), 4, 2);
    }

    // 6b. Combat projectiles, hazards, fire patches, floating damage numbers
    drawCombatEffects(ctx, fx.projectiles, fx.firePatches, fx.hazards, fx.floatingTexts, elapsedSec);

    // 7. Particles (debris, dust, landing puffs)
    for (let i = 0; i < particles.pool.length; i++) {
      const p = particles.pool[i];
      if (!p.active) continue;
      const lifeRatio = p.life / p.maxLife;
      ctx.globalAlpha = lifeRatio;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.size), Math.round(p.size));
    }
    ctx.globalAlpha = 1;

    // 8. Tile lighting darkness pass (smooth subterranean atmosphere)
    for (let ty = bounds.minTileY; ty <= bounds.maxTileY; ty++) {
      for (let tx = bounds.minTileX; tx <= bounds.maxTileX; tx++) {
        const level = world.getLight(tx, ty);
        if (level >= 15) continue;
        // Keep deep caves gently readable rather than pure pitch black
        const darkness = (1 - level / 15) * 0.84;
        if (darkness > 0.02) {
          ctx.fillStyle = `rgba(8, 12, 18, ${darkness.toFixed(2)})`;
          ctx.fillRect(tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // 9. Player miner headlamp soft visibility circle underground
    const playerTileLight = world.getLight(
      Math.floor(player.centerX / TILE_SIZE),
      Math.floor(player.centerY / TILE_SIZE)
    );
    if (playerTileLight < 11) {
      const hx = player.centerX + player.facing * 4;
      const hy = player.y + 4;
      const lamp = ctx.createRadialGradient(hx, hy, 4, hx, hy, 78);
      lamp.addColorStop(0, 'rgba(255, 232, 175, 0.24)');
      lamp.addColorStop(1, 'rgba(255, 220, 150, 0)');
      ctx.fillStyle = lamp;
      ctx.beginPath();
      ctx.arc(hx, hy, 78, 0, Math.PI * 2);
      ctx.fill();
    }

    // 10. Crack progress overlay on actively mined block
    if (mining.active && mining.progress > 0.03) {
      const stage = Math.min(4, Math.floor(mining.progress * 5));
      const crack = this.atlas.crackStages[stage];
      ctx.drawImage(crack, mining.tx * TILE_SIZE, mining.ty * TILE_SIZE);

      // Subtle progress bar directly underneath mined tile
      const bx = mining.tx * TILE_SIZE + 1;
      const by = mining.ty * TILE_SIZE + TILE_SIZE - 3;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bx, by, TILE_SIZE - 2, 2);
      ctx.fillStyle = '#f5b942';
      ctx.fillRect(bx, by, (TILE_SIZE - 2) * mining.progress, 2);
    }

    // 11. Subtle hover/target reticle
    if (target && world.inBounds(target.tx, target.ty)) {
      const rx = target.tx * TILE_SIZE;
      const ry = target.ty * TILE_SIZE;
      if (target.canMine) {
        ctx.strokeStyle = 'rgba(255, 240, 190, 0.85)';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx + 0.5, ry + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      } else if (target.canPlace) {
        ctx.strokeStyle = 'rgba(130, 224, 170, 0.85)';
        ctx.fillStyle = 'rgba(130, 224, 170, 0.14)';
        ctx.fillRect(rx, ry, TILE_SIZE, TILE_SIZE);
        ctx.lineWidth = 1;
        ctx.strokeRect(rx + 0.5, ry + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      } else if (!target.inReach) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 1;
        ctx.strokeRect(rx + 0.5, ry + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      }
    }

    ctx.restore();

    // 12. Screen-space biome weather (rain / snow) & world event overlays
    if (activities) {
      if (activities.weatherEnabled && activities.weather.length > 0) {
        ctx.save();
        for (const d of activities.weather) {
          if (d.kind === 'snow') {
            ctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
            ctx.fillRect(Math.round(d.x), Math.round(d.y), 2.5, 2.5);
          } else {
            ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x - 3, d.y + 11);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      if (activities.activeEvent === 'ember_night') {
        ctx.fillStyle = 'rgba(180, 42, 18, 0.14)';
        ctx.fillRect(0, 0, viewW, viewH);
      } else if (activities.activeEvent === 'meteor_shower') {
        ctx.save();
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const prog = ((elapsedSec * 0.9 + i * 0.37) % 1);
          const mx = viewW * (0.2 + i * 0.22) - prog * 140;
          const my = prog * viewH * 0.75;
          ctx.beginPath();
          ctx.moveTo(mx + 22, my - 26);
          ctx.lineTo(mx, my);
          ctx.stroke();
        }
        ctx.restore();
      } else if (activities.activeEvent === 'treasure_breeze') {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.06)';
        ctx.fillRect(0, 0, viewW, viewH);
      }
    }
  }

  /** Renders a crisp live minimap directly to the minimap canvas element. */
  renderMinimap(canvas: HTMLCanvasElement, world: World, player: Player): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    const sx = world.width / w;
    const sy = world.height / h;

    ctx.fillStyle = '#0e1520';
    ctx.fillRect(0, 0, w, h);

    for (let my = 0; my < h; my++) {
      const wy = Math.floor(my * sy);
      for (let mx = 0; mx < w; mx++) {
        const wx = Math.floor(mx * sx);
        const tid = world.getTile(wx, wy);
        if (tid === TILE_ID.AIR) {
          const wall = world.getWall(wx, wy);
          if (wall > 0) {
            ctx.fillStyle = '#1b222e';
            ctx.fillRect(mx, my, 1, 1);
          } else {
            ctx.fillStyle = wy < world.surfaceY[wx] ? '#31547d' : '#121821';
            ctx.fillRect(mx, my, 1, 1);
          }
          continue;
        }
        const def = getTileDef(tid);
        ctx.fillStyle =
          tid === TILE_ID.GRASS || tid === TILE_ID.SNOW ? def.accentColor : def.color;
        ctx.fillRect(mx, my, 1, 1);
      }
    }

    // Player marker
    const px = Math.floor((player.centerX / TILE_SIZE) / sx);
    const py = Math.floor((player.centerY / TILE_SIZE) / sy);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 1, py - 1, 3, 3);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(px, py, 1, 1);
  }
}
