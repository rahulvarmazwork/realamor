/**
 * Hostile enemy entities, state-machine AI for all 15 enemy types + Thornling,
 * and biome/depth/time/torch-aware spawn controller.
 */

import type { EventBus } from '../core/events';
import { ENEMY_LIST, getEnemyDef, type DepthBand, type EnemyDef } from '../data/enemies';
import { TILE_ID } from '../data/tiles';
import { TILE_SIZE, World } from '../world/chunks';
import type { ItemDropManager } from './itemDrop';
import type { ParticleSystem } from './particles';
import type { Player } from './player';
import type { CombatEffectsManager } from './projectiles';

export interface EnemyEntity {
  uid: number;
  def: EnemyDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  grounded: boolean;
  hitFlash: number;
  state: 'idle' | 'chase' | 'telegraph' | 'attack' | 'retreat' | 'curled' | 'hidden';
  stateTimer: number;
  attackTimer: number;
  animTime: number;
  /** Used by Geode Crawler when curled (+10 defense). */
  curledDefenseBonus: number;
  /** Used by Ember Imp teleport blink flash. */
  blinkTimer: number;
  /** Home anchor for rooted Vine Lurker. */
  anchorX: number;
  anchorY: number;
  /** Spawn time fire trail cooldown for Cinderblob. */
  fireTrailTimer: number;
}

const MAX_HOSTILE = 3;
const DESPAWN_TILES = 60;
const TORCH_SAFE_RADIUS = 14;
const GRAVITY = 720;

export class EnemyManager {
  enemies: EnemyEntity[] = [];
  private nextUid = 1;
  private spawnTimer = 9.0;
  /** Hook for dynamic world events (multiplies spawn rate by 1.5 during events). */
  eventSpawnMultiplier = 1.0;

  clear(): void {
    this.enemies.length = 0;
  }

  hasTorchNearby(world: World, tx: number, ty: number, radius = TORCH_SAFE_RADIUS): boolean {
    const x0 = Math.max(0, tx - radius);
    const x1 = Math.min(world.width - 1, tx + radius);
    const y0 = Math.max(0, ty - radius);
    const y1 = Math.min(world.height - 1, ty + radius);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const tid = world.getTile(x, y);
        if (tid === TILE_ID.TORCH || tid === TILE_ID.WORKBENCH) {
          return true;
        }
      }
    }
    return false;
  }

  private getDepthBand(world: World, tx: number, ty: number): DepthBand {
    const sy = world.surfaceY[Math.max(0, Math.min(world.width - 1, tx))];
    if (ty < sy - 18) return 'sky';
    if (ty <= sy + 4) {
      // Shoreline check near water pools near surface
      for (let dx = -3; dx <= 3; dx++) {
        if (world.getTile(tx + dx, ty + 1) === TILE_ID.WATER) return 'shore';
      }
      return 'surface';
    }
    if (ty < 118) return 'underground';
    if (ty < 145) return 'hollows';
    return 'emberdeep';
  }

  spawnEnemy(enemyId: string, worldX: number, worldY: number): EnemyEntity | null {
    const def = getEnemyDef(enemyId);
    if (!def) return null;
    const e: EnemyEntity = {
      uid: this.nextUid++,
      def,
      x: worldX,
      y: worldY,
      vx: 0,
      vy: 0,
      hp: def.hp,
      maxHp: def.hp,
      facing: 1,
      grounded: false,
      hitFlash: 0,
      state: def.ai === 'ambush_rooted' ? 'hidden' : 'idle',
      stateTimer: 0.6 + Math.random() * 0.8,
      attackTimer: def.attackCooldown * (0.5 + Math.random() * 0.5),
      animTime: Math.random() * 10,
      curledDefenseBonus: 0,
      blinkTimer: 0,
      anchorX: worldX,
      anchorY: worldY,
      fireTrailTimer: 0.8,
    };
    this.enemies.push(e);
    return e;
  }

  private trySpawnNearPlayer(world: World, player: Player, isNight: boolean): void {
    if (this.enemies.length >= MAX_HOSTILE) return;

    const ptx = Math.floor(player.centerX / TILE_SIZE);
    const pty = Math.floor(player.centerY / TILE_SIZE);

    for (let attempt = 0; attempt < 12; attempt++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const dist = 16 + Math.floor(Math.random() * 20);
      const tx = ptx + side * dist;
      if (tx < 3 || tx >= world.width - 4) continue;

      const surfaceY = world.surfaceY[tx];
      const playerUnderground = pty > surfaceY + 8;
      let ty = playerUnderground
        ? Math.max(surfaceY + 6, Math.min(world.height - 6, pty + Math.floor((Math.random() - 0.5) * 16)))
        : surfaceY - 1;

      if (playerUnderground) {
        // Seek open floor inside cave
        let found = false;
        for (let dy = -6; dy <= 6; dy++) {
          const checkY = ty + dy;
          if (
            world.inBounds(tx, checkY) &&
            !world.isSolid(tx, checkY) &&
            !world.isSolid(tx, checkY - 1) &&
            world.isSolid(tx, checkY + 1)
          ) {
            ty = checkY;
            found = true;
            break;
          }
        }
        if (!found) continue;
      } else {
        // Scan down to solid ground
        for (let y = Math.max(6, surfaceY - 8); y < world.height - 6; y++) {
          if (world.isSolid(tx, y)) {
            ty = y - 1;
            break;
          }
        }
      }

      // Never spawn within 10 tiles of torches or houses
      if (this.hasTorchNearby(world, tx, ty, TORCH_SAFE_RADIUS)) continue;

      const biome = world.getBiomeAt(tx);
      const band = this.getDepthBand(world, tx, ty);

      const candidates = ENEMY_LIST.filter((def) => {
        if (def.spawnWeight <= 0) return false;
        if (!def.spawnBiomes.includes(biome)) return false;
        if (def.timeOfDay === 'day' && isNight) return false;
        if (def.timeOfDay === 'night' && !isNight) return false;
        if (def.id === 'grimbat') {
          return band !== 'surface' || isNight;
        }
        return def.depthBand === 'any' || def.depthBand === band;
      });

      if (candidates.length === 0) continue;

      const totalWeight = candidates.reduce((s, d) => s + d.spawnWeight, 0);
      let roll = Math.random() * totalWeight;
      let chosen = candidates[0];
      for (const c of candidates) {
        roll -= c.spawnWeight;
        if (roll <= 0) {
          chosen = c;
          break;
        }
      }

      const packMin = chosen.packSize?.[0] ?? 1;
      const packMax = chosen.packSize?.[1] ?? 1;
      const count = Math.min(
        MAX_HOSTILE - this.enemies.length,
        packMin + Math.floor(Math.random() * (packMax - packMin + 1))
      );

      for (let i = 0; i < count; i++) {
        const sx = (tx + i * 2) * TILE_SIZE;
        const sy = (ty + 1) * TILE_SIZE - chosen.height;
        this.spawnEnemy(chosen.id, sx, sy);
      }
      return;
    }
  }

  private collidesSolid(world: World, x: number, y: number, w: number, h: number): boolean {
    const minTx = Math.floor(x / TILE_SIZE);
    const maxTx = Math.floor((x + w - 0.001) / TILE_SIZE);
    const minTy = Math.floor(y / TILE_SIZE);
    const maxTy = Math.floor((y + h - 0.001) / TILE_SIZE);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (world.isSolid(tx, ty)) return true;
      }
    }
    return false;
  }

  private moveWithCollision(world: World, e: EnemyEntity, dt: number, stepUp = false): void {
    const { width: w, height: h } = e.def;
    const nx = e.x + e.vx * dt;
    if (!this.collidesSolid(world, nx, e.y, w, h)) {
      e.x = nx;
    } else if (stepUp && e.grounded && !this.collidesSolid(world, nx, e.y - TILE_SIZE, w, h)) {
      e.x = nx;
      e.y -= TILE_SIZE;
    } else {
      e.vx = 0;
    }

    const ny = e.y + e.vy * dt;
    e.grounded = false;
    if (!this.collidesSolid(world, e.x, ny, w, h)) {
      e.y = ny;
    } else {
      if (e.vy > 0) {
        const floorTy = Math.floor((ny + h) / TILE_SIZE);
        e.y = floorTy * TILE_SIZE - h - 0.001;
        e.grounded = true;
      } else if (e.vy < 0) {
        const ceilTy = Math.floor(ny / TILE_SIZE);
        e.y = (ceilTy + 1) * TILE_SIZE + 0.001;
      }
      e.vy = 0;
    }
  }

  /** Apply player melee damage to enemies inside the attack box. Returns true if any hit. */
  damageInBox(
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
    rawDamage: number,
    knockDir: number,
    world: World,
    drops: ItemDropManager,
    particles: ParticleSystem,
    fx: CombatEffectsManager,
    events: EventBus
  ): boolean {
    let hitAny = false;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const ew = e.def.width;
      const eh = e.def.height;
      const overlap =
        e.x < boxX + boxW && e.x + ew > boxX && e.y < boxY + boxH && e.y + eh > boxY;
      if (!overlap) continue;
      if (e.hitFlash > 0.04) continue; // brief anti-double-hit guard

      const effDef = e.def.defense + e.curledDefenseBonus;
      const dmg = Math.max(1, Math.round(rawDamage - effDef * 0.55));
      e.hp -= dmg;
      e.hitFlash = 0.16;
      hitAny = true;

      if (e.def.ai !== 'ambush_rooted') {
        e.vx = knockDir * 145;
        e.vy = Math.min(e.vy, -110);
      }

      fx.spawnDamageText(e.x + ew * 0.5, e.y - 2, dmg, '#fef08a');

      // Special hit reactions from spec
      if (e.def.ai === 'curl_beetle') {
        e.state = 'curled';
        e.stateTimer = 2.0;
        e.curledDefenseBonus = 10;
      } else if (e.def.ai === 'imp_blink' && e.hp > 0) {
        e.blinkTimer = 0.3;
        const bx = e.x + (Math.random() < 0.5 ? -1 : 1) * (48 + Math.random() * 48);
        const by = e.y - 24 + Math.random() * 32;
        if (!this.collidesSolid(world, bx, by, ew, eh)) {
          particles.spawnBurst(e.x + ew * 0.5, e.y + eh * 0.5, 6, ['#FF6A1A', '#2A1F3D'], 70);
          e.x = bx;
          e.y = by;
        }
      }

      if (e.hp <= 0) {
        // Death puff of exactly 6 particles in main color
        particles.spawnBurst(
          e.x + ew * 0.5,
          e.y + eh * 0.5,
          6,
          [e.def.palette.main],
          95,
          120
        );
        for (const drop of e.def.drops) {
          if (Math.random() <= drop.chance) {
            const count = drop.min + Math.floor(Math.random() * (drop.max - drop.min + 1));
            drops.spawn(drop.itemId, count, e.x + ew * 0.5, e.y + eh * 0.5);
          }
        }
        events.emit('enemyKilled', {
          enemyId: e.def.id,
          x: e.x + ew * 0.5,
          y: e.y + eh * 0.5,
        });
        this.enemies.splice(i, 1);
      }
    }
    return hitAny;
  }

  update(
    dt: number,
    world: World,
    player: Player,
    isNight: boolean,
    fx: CombatEffectsManager,
    particles: ParticleSystem,
    onPlayerHit: (rawDamage: number, source: string, knockX: number, knockY: number) => void
  ): void {
    // Periodic spawning (relaxed cadence)
    this.spawnTimer -= dt * this.eventSpawnMultiplier;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 11.0 + Math.random() * 5.0;
      this.trySpawnNearPlayer(world, player, isNight);
    }

    const px = player.centerX;
    const py = player.centerY;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const cx = e.x + e.def.width * 0.5;
      const cy = e.y + e.def.height * 0.5;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);

      // Despawn beyond 60 tiles
      if (dist > DESPAWN_TILES * TILE_SIZE) {
        this.enemies.splice(i, 1);
        continue;
      }

      e.animTime += dt;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.blinkTimer > 0) e.blinkTimer = Math.max(0, e.blinkTimer - dt);
      if (e.attackTimer > 0) e.attackTimer -= dt;
      if (e.stateTimer > 0) e.stateTimer -= dt;
      e.facing = dx >= 0 ? 1 : -1;

      const ai = e.def.ai;

      switch (ai) {
        case 'hop':
        case 'hop_slow':
        case 'hop_fire': {
          e.vy = Math.min(420, e.vy + GRAVITY * dt);
          if (e.grounded) {
            e.vx *= 0.8;
            if (e.attackTimer <= 0) {
              e.vy = -220;
              e.vx = Math.sign(dx || 1) * e.def.speed;
              e.attackTimer = e.def.attackCooldown;
            }
          }
          this.moveWithCollision(world, e, dt, false);

          if (ai === 'hop_fire' && e.grounded) {
            e.fireTrailTimer -= dt;
            if (e.fireTrailTimer <= 0) {
              e.fireTrailTimer = 0.9;
              fx.spawnFirePatch(cx, e.y + e.def.height, 3.0, 7);
            }
          }
          break;
        }

        case 'walk_step':
        case 'heavy_walk': {
          e.vy = Math.min(420, e.vy + GRAVITY * dt);
          e.vx = Math.sign(dx || 1) * e.def.speed;
          this.moveWithCollision(world, e, dt, true);
          break;
        }

        case 'crab_scuttle': {
          e.vy = Math.min(420, e.vy + GRAVITY * dt);
          e.vx = Math.sign(dx || 1) * e.def.speed * (Math.sin(e.animTime * 8) > -0.2 ? 1 : 0.25);
          this.moveWithCollision(world, e, dt, false);
          break;
        }

        case 'curl_beetle': {
          e.vy = Math.min(420, e.vy + GRAVITY * dt);
          if (e.state === 'curled') {
            e.vx *= 0.82;
            if (e.stateTimer <= 0) {
              e.state = 'chase';
              e.curledDefenseBonus = 0;
            }
          } else {
            e.vx = Math.sign(dx || 1) * e.def.speed;
          }
          this.moveWithCollision(world, e, dt, false);
          break;
        }

        case 'circle_dash':
        case 'wolf_lunge': {
          e.vy = Math.min(420, e.vy + GRAVITY * dt);
          const telegraphTime = ai === 'wolf_lunge' ? 0.5 : 0.4;
          if (e.state === 'telegraph') {
            e.vx *= 0.72;
            if (e.stateTimer <= 0) {
              e.state = 'attack';
              e.stateTimer = 0.36;
              e.vx = Math.sign(dx || 1) * (ai === 'wolf_lunge' ? 220 : 195);
              if (ai === 'wolf_lunge' && e.grounded) e.vy = -155;
            }
          } else if (e.state === 'attack') {
            if (e.stateTimer <= 0) {
              e.state = 'chase';
              e.attackTimer = e.def.attackCooldown;
            }
          } else {
            const desiredDist = ai === 'wolf_lunge' ? 92 : 76;
            e.vx = (dist > desiredDist ? Math.sign(dx || 1) : -Math.sign(dx || 1) * 0.45) * e.def.speed;
            if (dist < 130 && e.attackTimer <= 0) {
              e.state = 'telegraph';
              e.stateTimer = telegraphTime;
            }
          }
          this.moveWithCollision(world, e, dt, true);
          break;
        }

        case 'ranged_archer': {
          e.vy = Math.min(420, e.vy + GRAVITY * dt);
          const keepDist = 6 * TILE_SIZE;
          if (dist < keepDist - 18) {
            e.vx = -Math.sign(dx || 1) * e.def.speed;
          } else if (dist > keepDist + 48) {
            e.vx = Math.sign(dx || 1) * e.def.speed;
          } else {
            e.vx *= 0.75;
          }
          if (dist < 240 && e.attackTimer <= 0) {
            const spd = 240;
            const ang = Math.atan2(dy - 10, dx);
            fx.spawnProjectile({
              kind: 'arrow',
              x: cx,
              y: cy - 4,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 20,
              damage: e.def.damage,
              radius: 4,
              gravity: 160,
              life: 2.2,
              color: '#E8E2CF',
              accent: '#7A4B2A',
            });
            e.attackTimer = e.def.attackCooldown;
          }
          this.moveWithCollision(world, e, dt, true);
          break;
        }

        case 'ambush_rooted': {
          e.x = e.anchorX;
          e.y = e.anchorY;
          e.state = dist <= 3 * TILE_SIZE ? 'attack' : 'hidden';
          break;
        }

        case 'fly_swoop':
        case 'wasp_dive':
        case 'harpy_gust': {
          const hoverY = py - (ai === 'harpy_gust' ? 62 : 34) + Math.sin(e.animTime * 4.5) * 18;
          if (e.state === 'retreat') {
            e.vx += (-Math.sign(dx || 1) * e.def.speed - e.vx) * dt * 3;
            e.vy += (hoverY - 38 - cy) * dt * 2.5;
            if (e.stateTimer <= 0) e.state = 'chase';
          } else {
            const targetVx = Math.sign(dx || 1) * e.def.speed * (dist > 36 ? 1 : 0.35);
            const targetVy = (ai === 'fly_swoop' ? dy : hoverY - cy) * (ai === 'wasp_dive' ? 2.4 : 1.7);
            e.vx += (targetVx - e.vx) * dt * 4;
            e.vy += (Math.max(-150, Math.min(150, targetVy)) - e.vy) * dt * 4;

            if (ai === 'harpy_gust' && dist < 210 && e.attackTimer <= 0) {
              const ang = Math.atan2(dy, dx);
              fx.spawnProjectile({
                kind: 'wind_gust',
                x: cx,
                y: cy,
                vx: Math.cos(ang) * 185,
                vy: Math.sin(ang) * 185,
                damage: e.def.damage,
                radius: 8,
                gravity: 0,
                life: 1.9,
                color: '#DCEFFA',
                accent: '#6FB8E8',
                pushForce: 215,
              });
              e.attackTimer = e.def.attackCooldown;
              e.state = 'retreat';
              e.stateTimer = 0.9;
            }
          }
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          break;
        }

        case 'imp_blink': {
          const targetVx = (dist < 110 ? -Math.sign(dx || 1) : Math.sign(dx || 1)) * e.def.speed * 0.7;
          const targetVy = (py - 46 + Math.sin(e.animTime * 4) * 14 - cy) * 2.4;
          e.vx += (targetVx - e.vx) * dt * 3.5;
          e.vy += (Math.max(-110, Math.min(110, targetVy)) - e.vy) * dt * 3.5;
          e.x += e.vx * dt;
          e.y += e.vy * dt;

          if (dist < 260 && e.attackTimer <= 0) {
            const ang = Math.atan2(dy, dx);
            fx.spawnProjectile({
              kind: 'fireball',
              x: cx,
              y: cy,
              vx: Math.cos(ang) * 170,
              vy: Math.sin(ang) * 170,
              damage: e.def.damage,
              radius: 5,
              gravity: 0,
              life: 2.3,
              color: '#FF6A1A',
              accent: '#FFD23C',
              leavesFire: true,
            });
            e.attackTimer = e.def.attackCooldown;
          }
          break;
        }
      }

      // Contact damage check
      if (e.state !== 'hidden') {
        const hitPlayer =
          player.x < e.x + e.def.width &&
          player.x + player.w > e.x &&
          player.y < e.y + e.def.height &&
          player.y + player.h > e.y;
        if (hitPlayer) {
          onPlayerHit(
            e.def.damage,
            e.def.name,
            Math.sign(dx || 1) * 135,
            -120
          );
          if (e.def.ai === 'hop_slow') {
            player.slowTimer = Math.max(player.slowTimer, 2.0);
          }
          if (e.def.ai === 'fly_swoop' || e.def.ai === 'wasp_dive') {
            e.state = 'retreat';
            e.stateTimer = 0.85;
          }
        }
      }
    }
  }
}
