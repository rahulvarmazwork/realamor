/**
 * Combat projectiles, floating damage numbers, temporary fire patches,
 * and telegraphed boss arena hazards (root spikes, shockwaves, shard shadows, beams).
 */

import type { World } from '../world/chunks';
import { TILE_SIZE } from '../world/chunks';
import type { Player } from './player';

export type ProjectileKind =
  | 'arrow'
  | 'fireball'
  | 'wind_gust'
  | 'seed_shot'
  | 'leaf_blade'
  | 'rock_chunk'
  | 'crystal_shard'
  | 'lava_arc'
  | 'fire_ring';

export interface Projectile {
  id: number;
  kind: ProjectileKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  gravity: number;
  life: number;
  color: string;
  accent: string;
  fromBoss?: boolean;
  /** Fired by the player / Spirit Wisp — hits enemies and bosses instead of player. */
  friendly?: boolean;
  /** On impact, spawns a temporary burning fire patch. */
  leavesFire?: boolean;
  /** Pushes player strongly on hit (wind gust). */
  pushForce?: number;
}

export interface FirePatch {
  x: number;
  y: number;
  life: number;
  damage: number;
}

export interface FloatingText {
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

export type HazardKind = 'root_crack' | 'root_spike' | 'shard_shadow' | 'crystal_beam' | 'shockwave';

export interface ArenaHazard {
  kind: HazardKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  angle: number;
  angVel: number;
  length: number;
  life: number;
  maxLife: number;
  damage: number;
  active: boolean; // false = telegraph phase
  color: string;
}

export class CombatEffectsManager {
  projectiles: Projectile[] = [];
  firePatches: FirePatch[] = [];
  floatingTexts: FloatingText[] = [];
  hazards: ArenaHazard[] = [];
  private nextId = 1;

  spawnProjectile(opts: Omit<Projectile, 'id'>): void {
    if (this.projectiles.length > 140) this.projectiles.shift();
    this.projectiles.push({ ...opts, id: this.nextId++ });
  }

  spawnFirePatch(x: number, y: number, life = 3.0, damage = 6): void {
    if (this.firePatches.length > 36) this.firePatches.shift();
    this.firePatches.push({ x, y, life, damage });
  }

  spawnDamageText(x: number, y: number, amount: number, color = '#ffffff', prefix = ''): void {
    if (this.floatingTexts.length > 60) this.floatingTexts.shift();
    this.floatingTexts.push({
      text: `${prefix}${amount}`,
      x: x + (Math.random() - 0.5) * 10,
      y,
      vy: -42,
      life: 0.72,
      maxLife: 0.72,
      color,
    });
  }

  spawnHazard(hazard: ArenaHazard): void {
    if (this.hazards.length > 60) this.hazards.shift();
    this.hazards.push(hazard);
  }

  update(
    dt: number,
    world: World,
    player: Player,
    onPlayerHit: (rawDamage: number, source: string, knockX: number, knockY: number) => void,
    onFriendlyProjectileHit?: (x: number, y: number, r: number, damage: number, dir: number) => boolean
  ): void {
    // 1. Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Tile collision (wind gusts pass gently through thin obstacles)
      const hitSolid =
        p.kind !== 'wind_gust' &&
        p.kind !== 'leaf_blade' &&
        world.isSolid(Math.floor(p.x / TILE_SIZE), Math.floor(p.y / TILE_SIZE));
      if (hitSolid) {
        if (p.leavesFire && !p.friendly) {
          this.spawnFirePatch(p.x, p.y - 4, 3.0, 8);
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.friendly) {
        if (onFriendlyProjectileHit && onFriendlyProjectileHit(p.x, p.y, p.radius + 4, p.damage, p.vx >= 0 ? 1 : -1)) {
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      // Player hit check
      const hitX = p.x >= player.x - p.radius && p.x <= player.x + player.w + p.radius;
      const hitY = p.y >= player.y - p.radius && p.y <= player.y + player.h + p.radius;
      if (hitX && hitY) {
        const push = p.pushForce ?? 110;
        const dir = p.vx >= 0 ? 1 : -1;
        onPlayerHit(p.damage, p.kind, dir * push, -80);
        if (p.leavesFire) {
          this.spawnFirePatch(player.centerX, player.y + player.h - 2, 3.0, 7);
        }
        this.projectiles.splice(i, 1);
      }
    }

    // 2. Temporary burning fire tiles (3s burn from Cinderblob / Ashen Wyrm)
    for (let i = this.firePatches.length - 1; i >= 0; i--) {
      const f = this.firePatches[i];
      f.life -= dt;
      if (f.life <= 0) {
        this.firePatches.splice(i, 1);
        continue;
      }
      if (
        Math.abs(player.centerX - f.x) < 12 &&
        player.y + player.h >= f.y - 12 &&
        player.y <= f.y + 8
      ) {
        onPlayerHit(f.damage, 'fire', 0, -90);
      }
    }

    // 3. Boss arena hazards (telegraphed cracks, spikes, shadow drops, sweeping beams, shockwaves)
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.life -= dt;
      if (h.life <= 0) {
        // Trigger follow-up spawn when telegraph completes
        if (h.kind === 'root_crack') {
          this.hazards.push({
            kind: 'root_spike',
            x: h.x,
            y: h.y - 26,
            w: 14,
            h: 28,
            vx: 0,
            vy: 0,
            angle: 0,
            angVel: 0,
            length: 0,
            life: 0.45,
            maxLife: 0.45,
            damage: h.damage,
            active: true,
            color: '#63d44c',
          });
        } else if (h.kind === 'shard_shadow') {
          this.spawnProjectile({
            kind: 'crystal_shard',
            x: h.x,
            y: h.y - 210,
            vx: 0,
            vy: 290,
            damage: h.damage,
            radius: 6,
            gravity: 160,
            life: 1.4,
            color: '#7AE0F5',
            accent: '#D9F8FF',
            fromBoss: true,
          });
        }
        this.hazards.splice(i, 1);
        continue;
      }

      if (h.kind === 'shockwave') {
        h.x += h.vx * dt;
        h.active = true;
        if (
          Math.abs(player.centerX - h.x) < h.w * 0.5 + 6 &&
          player.y + player.h >= h.y - h.h &&
          player.y <= h.y + 8
        ) {
          onPlayerHit(h.damage, 'shockwave', Math.sign(h.vx || 1) * 165, -140);
        }
      } else if (h.kind === 'root_spike' && h.active) {
        if (
          player.x + player.w > h.x - h.w * 0.5 &&
          player.x < h.x + h.w * 0.5 &&
          player.y + player.h > h.y &&
          player.y < h.y + h.h
        ) {
          onPlayerHit(h.damage, 'root_spike', 0, -180);
        }
      } else if (h.kind === 'crystal_beam') {
        const elapsed = h.maxLife - h.life;
        // 1.0s thin telegraph line before activating full beam sweep
        if (elapsed >= 1.0) {
          h.active = true;
          h.angle += h.angVel * dt;
          // Check distance from player center to beam segment
          const bx = h.x + Math.cos(h.angle) * h.length;
          const by = h.y + Math.sin(h.angle) * h.length;
          const segLenSq = (bx - h.x) ** 2 + (by - h.y) ** 2;
          if (segLenSq > 1) {
            const t = Math.max(
              0,
              Math.min(1, ((player.centerX - h.x) * (bx - h.x) + (player.centerY - h.y) * (by - h.y)) / segLenSq)
            );
            const cx = h.x + t * (bx - h.x);
            const cy = h.y + t * (by - h.y);
            const dist = Math.hypot(player.centerX - cx, player.centerY - cy);
            if (dist < 10) {
              onPlayerHit(h.damage, 'crystal_beam', Math.sign(player.centerX - h.x) * 130, -90);
            }
          }
        }
      }
    }

    // 4. Floating damage numbers
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const t = this.floatingTexts[i];
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= 0.94;
      if (t.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  clear(): void {
    this.projectiles.length = 0;
    this.firePatches.length = 0;
    this.floatingTexts.length = 0;
    this.hazards.length = 0;
  }
}
