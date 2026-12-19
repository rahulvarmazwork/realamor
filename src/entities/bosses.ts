/**
 * Multi-phase boss AI manager for:
 * 1. Verdant Warden (3 phases, root slams, seed fan, Thornlings, leaf spiral, healing sprouts)
 * 2. Crystal Colossus (3 phases, leg-glow shockwaves, rocks, shard rain, twin sweeping beams, 4 orbiting crystals)
 * 3. Ashen Wyrm (14-segment serpentine worm, burrowing/erupting, lava arcs, enraged fire rings)
 */

import type { AudioEngine } from '../core/audio';
import type { Camera } from '../core/camera';
import type { EventBus } from '../core/events';
import { BOSSES, type BossDef, type BossId } from '../data/bosses';
import { TILE_SIZE, type World } from '../world/chunks';
import type { EnemyManager } from './enemies';
import type { ItemDropManager } from './itemDrop';
import type { ParticleSystem } from './particles';
import type { Player } from './player';
import type { CombatEffectsManager } from './projectiles';

export interface HealingSprout {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

export interface OrbitCrystal {
  angle: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
  x: number;
  y: number;
  attackCooldown: number;
}

export interface WyrmSegment {
  x: number;
  y: number;
}

export interface ActiveBoss {
  def: BossDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3;
  facing: 1 | -1;
  hitFlash: number;
  attackTimer: number;
  attackIndex: number;
  telegraphTimer: number;
  telegraphType: '' | 'root_slam' | 'stomp' | 'erupt' | 'vine_sweep';
  animTime: number;
  /** Verdant Warden P3 bark shattered (-50% defense, core exposed). */
  coreExposed: boolean;
  /** Verdant Warden P2 Thornlings already summoned. */
  summonedMinions: boolean;
  sprouts: HealingSprout[];
  /** Crystal Colossus P3 orbiting crystals. */
  orbitCrystals: OrbitCrystal[];
  orbitPhaseStarted: boolean;
  /** Ashen Wyrm trailing body segments. */
  segments: WyrmSegment[];
  wyrmAngle: number;
  wyrmLoopTimer: number;
  healTickTimer: number;
}

export class BossManager {
  active: ActiveBoss | null = null;

  summon(
    bossId: BossId,
    player: Player,
    world: World,
    audio: AudioEngine,
    camera: Camera,
    events: EventBus
  ): boolean {
    if (this.active) {
      events.emit('statusNotice', { message: `${this.active.def.name} is already awake`, tone: 'warn' });
      return false;
    }

    const def = BOSSES[bossId];
    const spawnX = player.centerX + player.facing * 120 - def.width * 0.5;
    const ptx = Math.max(4, Math.min(world.width - 5, Math.floor(spawnX / TILE_SIZE)));
    const spawnY =
      bossId === 'ashen_wyrm'
        ? player.centerY + 95
        : bossId === 'crystal_colossus'
          ? player.y - 36
          : world.surfaceY[ptx] * TILE_SIZE - def.height;

    const segments: WyrmSegment[] = [];
    if (def.segmentCount) {
      for (let i = 0; i < def.segmentCount; i++) {
        segments.push({ x: spawnX - i * 13, y: spawnY + i * 3 });
      }
    }

    this.active = {
      def,
      x: spawnX,
      y: spawnY,
      vx: 0,
      vy: 0,
      hp: def.hp,
      maxHp: def.hp,
      phase: 1,
      facing: -player.facing as 1 | -1,
      hitFlash: 0,
      attackTimer: 1.6,
      attackIndex: 0,
      telegraphTimer: 0,
      telegraphType: '',
      animTime: 0,
      coreExposed: false,
      summonedMinions: false,
      sprouts: [],
      orbitCrystals: [],
      orbitPhaseStarted: false,
      segments,
      wyrmAngle: -Math.PI * 0.5,
      wyrmLoopTimer: 0,
      healTickTimer: 2.0,
    };

    audio.playBossRoar();
    audio.setBossMusicActive(true);
    camera.addShake(5, 0.35);
    events.emit('bossSummoned', { bossId, name: def.name });
    events.emit('statusNotice', { message: `${def.name} has awakened!`, tone: 'warn' });
    return true;
  }

  retreat(audio: AudioEngine, events: EventBus): void {
    if (!this.active) return;
    const b = this.active;
    this.active = null;
    audio.setBossMusicActive(false);
    events.emit('bossRetreated', { bossId: b.def.id, name: b.def.name });
    events.emit('statusNotice', { message: `${b.def.name} retreated...`, tone: 'info' });
  }

  private defeat(
    boss: ActiveBoss,
    drops: ItemDropManager,
    particles: ParticleSystem,
    audio: AudioEngine,
    camera: Camera,
    events: EventBus
  ): void {
    const cx = boss.x + boss.def.width * 0.5;
    const cy = boss.y + boss.def.height * 0.5;

    // Dramatic loot burst + main color puff
    particles.spawnBurst(cx, cy, 24, [boss.def.palette.main, boss.def.palette.accent, boss.def.palette.core], 185, 220);
    for (const d of boss.def.drops) {
      const count = d.min + Math.floor(Math.random() * (d.max - d.min + 1));
      const dropChunks = count > 20 ? 6 : count;
      for (let i = 0; i < dropChunks; i++) {
        const amt = count > 20 ? Math.ceil(count / dropChunks) : 1;
        drops.spawn(d.itemId, amt, cx + (Math.random() - 0.5) * 36, cy + (Math.random() - 0.5) * 20);
      }
    }

    audio.setBossMusicActive(false);
    audio.playVictoryFanfare();
    camera.addShake(6, 0.4);
    events.emit('bossDefeated', { bossId: boss.def.id, name: boss.def.name });
    events.emit('statusNotice', { message: `${boss.def.name} defeated!`, tone: 'info' });
    this.active = null;
  }

  damageInBox(
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
    rawDamage: number,
    drops: ItemDropManager,
    particles: ParticleSystem,
    fx: CombatEffectsManager,
    audio: AudioEngine,
    camera: Camera,
    events: EventBus
  ): boolean {
    const b = this.active;
    if (!b) return false;
    let hitAny = false;

    // 1. Check destructible Verdant Warden healing sprouts first
    for (let i = b.sprouts.length - 1; i >= 0; i--) {
      const s = b.sprouts[i];
      if (s.x + 12 > boxX && s.x - 12 < boxX + boxW && s.y + 18 > boxY && s.y - 18 < boxY + boxH) {
        s.hp -= rawDamage;
        s.hitFlash = 0.14;
        fx.spawnDamageText(s.x, s.y - 16, Math.round(rawDamage), '#86efac');
        hitAny = true;
        if (s.hp <= 0) {
          particles.spawnBurst(s.x, s.y, 6, ['#7CCB4A'], 80);
          b.sprouts.splice(i, 1);
        }
      }
    }

    // 2. Check Crystal Colossus P3 orbiting crystals
    if (b.orbitPhaseStarted) {
      for (const c of b.orbitCrystals) {
        if (!c.alive) continue;
        if (c.x + 14 > boxX && c.x - 14 < boxX + boxW && c.y + 14 > boxY && c.y - 14 < boxY + boxH) {
          if (c.hitFlash > 0.04) continue;
          c.hp -= rawDamage;
          c.hitFlash = 0.14;
          fx.spawnDamageText(c.x, c.y - 12, Math.round(rawDamage), '#7ae0f5');
          hitAny = true;
          if (c.hp <= 0) {
            c.alive = false;
            particles.spawnBurst(c.x, c.y, 8, ['#7AE0F5', '#D9F8FF'], 110);
            b.hp = Math.max(0, b.hp - Math.round(b.maxHp * 0.08));
          }
        }
      }
      if (b.orbitCrystals.every((c) => !c.alive)) {
        this.defeat(b, drops, particles, audio, camera, events);
        return true;
      }
    }

    // 3. Check main boss hitbox
    const overlap =
      b.x < boxX + boxW &&
      b.x + b.def.width > boxX &&
      b.y < boxY + boxH &&
      b.y + b.def.height > boxY;
    if (overlap && b.hitFlash <= 0.04) {
      const effectiveDef =
        b.def.id === 'verdant_warden' && b.coreExposed ? b.def.defense * 0.5 : b.def.defense;
      const dmg = Math.max(1, Math.round(rawDamage - effectiveDef * 0.5));
      b.hp -= dmg;
      b.hitFlash = 0.12;
      hitAny = true;
      fx.spawnDamageText(b.x + b.def.width * 0.5, b.y - 4, dmg, '#fde047');

      if (b.hp <= 0) {
        this.defeat(b, drops, particles, audio, camera, events);
      }
    }

    return hitAny;
  }

  update(
    dt: number,
    world: World,
    player: Player,
    enemies: EnemyManager,
    fx: CombatEffectsManager,
    particles: ParticleSystem,
    audio: AudioEngine,
    camera: Camera,
    events: EventBus,
    onPlayerHit: (rawDamage: number, source: string, knockX: number, knockY: number) => void
  ): void {
    const b = this.active;
    if (!b) return;

    b.animTime += dt;
    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);

    // Phase transitions
    const hpRatio = b.hp / b.maxHp;
    const prevPhase = b.phase;
    if (hpRatio <= 0.33) b.phase = 3;
    else if (hpRatio <= 0.66) b.phase = 2;
    else b.phase = 1;

    if (b.phase !== prevPhase) {
      audio.playBossRoar();
      camera.addShake(5, 0.25);
      events.emit('statusNotice', {
        message: `${b.def.name} enters Phase ${b.phase}!`,
        tone: 'warn',
      });
    }

    const cx = b.x + b.def.width * 0.5;
    const cy = b.y + b.def.height * 0.5;
    const dx = player.centerX - cx;
    const dy = player.centerY - cy;
    const dist = Math.hypot(dx, dy);
    b.facing = dx >= 0 ? 1 : -1;

    if (b.def.id === 'verdant_warden') {
      this.updateWarden(b, dt, world, player, enemies, fx, audio, camera, onPlayerHit);
    } else if (b.def.id === 'crystal_colossus') {
      this.updateColossus(b, dt, player, fx, audio, camera);
    } else if (b.def.id === 'ashen_wyrm') {
      this.updateWyrm(b, dt, player, fx, particles, audio, camera, dist);
    }

    // Contact damage
    if (
      player.x < b.x + b.def.width &&
      player.x + player.w > b.x &&
      player.y < b.y + b.def.height &&
      player.y + player.h > b.y
    ) {
      onPlayerHit(
        b.def.id === 'ashen_wyrm' ? 28 : b.def.id === 'crystal_colossus' ? 22 : 16,
        b.def.name,
        Math.sign(dx || 1) * 165,
        -135
      );
    }
  }

  private updateWarden(
    b: ActiveBoss,
    dt: number,
    world: World,
    player: Player,
    enemies: EnemyManager,
    fx: CombatEffectsManager,
    audio: AudioEngine,
    camera: Camera,
    onPlayerHit: (rawDamage: number, source: string, knockX: number, knockY: number) => void
  ): void {
    const cx = b.x + b.def.width * 0.5;
    const cy = b.y + b.def.height * 0.5;
    const moveSpeed = b.phase === 1 ? 30 : b.phase === 2 ? 48 : 56;

    // Gentle grounding on surface near player
    if (Math.abs(player.centerX - cx) > 62 && b.telegraphTimer <= 0) {
      b.x += Math.sign(player.centerX - cx) * moveSpeed * dt;
    }
    const gtx = Math.max(2, Math.min(world.width - 3, Math.floor((b.x + b.def.width * 0.5) / TILE_SIZE)));
    const targetY = world.surfaceY[gtx] * TILE_SIZE - b.def.height;
    b.y += (targetY - b.y) * Math.min(1, dt * 6);

    if (b.phase >= 2 && !b.summonedMinions) {
      b.summonedMinions = true;
      enemies.spawnEnemy('thornling', b.x - 42, b.y + 30);
      enemies.spawnEnemy('thornling', b.x + b.def.width + 26, b.y + 30);
    }

    if (b.phase === 3) {
      b.coreExposed = true;
      // Healing sprouts restore Warden HP unless player destroys them
      b.healTickTimer -= dt;
      if (b.healTickTimer <= 0 && b.sprouts.length > 0) {
        b.healTickTimer = 2.2;
        const heal = b.sprouts.length * 14;
        b.hp = Math.min(b.maxHp, b.hp + heal);
        fx.spawnDamageText(cx, b.y - 6, heal, '#86efac', '+');
      }
      for (const s of b.sprouts) {
        if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt);
      }
    }

    if (b.telegraphTimer > 0) {
      b.telegraphTimer -= dt;
      if (b.telegraphTimer <= 0) {
        if (b.telegraphType === 'root_slam') {
          audio.playBossSlam();
          camera.addShake(4.5, 0.22);
          const groundY = b.y + b.def.height;
          for (let i = 1; i <= 4; i++) {
            fx.spawnHazard({
              kind: 'root_crack',
              x: cx + b.facing * i * 38,
              y: groundY,
              w: 18,
              h: 6,
              vx: 0,
              vy: 0,
              angle: 0,
              angVel: 0,
              length: 0,
              life: 0.8,
              maxLife: 0.8,
              damage: 18,
              active: false,
              color: '#9BFF6A',
            });
          }
        } else if (b.telegraphType === 'vine_sweep') {
          audio.playBossSlam();
          camera.addShake(3.5, 0.16);
          if (Math.abs(player.centerX - cx) < 120 && Math.abs(player.centerY - cy) < 60) {
            onPlayerHit(20, 'Vine Sweep', b.facing * 200, -140);
          }
        }
        b.telegraphType = '';
      }
      return;
    }

    b.attackTimer -= dt;
    if (b.attackTimer <= 0) {
      b.attackIndex++;
      const mod = b.attackIndex % 3;
      if (mod === 0) {
        // Root slam telegraph
        b.telegraphType = 'root_slam';
        b.telegraphTimer = 0.7;
        b.attackTimer = b.phase === 3 ? 2.1 : 2.8;
      } else if (mod === 1) {
        // Seed fan of 3
        const baseAng = Math.atan2(player.centerY - cy, player.centerX - cx);
        for (const off of [-0.24, 0, 0.24]) {
          fx.spawnProjectile({
            kind: 'seed_shot',
            x: cx,
            y: cy - 8,
            vx: Math.cos(baseAng + off) * 175,
            vy: Math.sin(baseAng + off) * 175,
            damage: 14,
            radius: 5,
            gravity: 110,
            life: 2.5,
            color: '#7CCB4A',
            accent: '#FFE066',
            fromBoss: true,
          });
        }
        b.attackTimer = 2.0;
      } else if (b.phase === 2) {
        // Leaf spiral ring
        const count = 8;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + b.animTime;
          fx.spawnProjectile({
            kind: 'leaf_blade',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * 145,
            vy: Math.sin(ang) * 145,
            damage: 13,
            radius: 5,
            gravity: 0,
            life: 2.8,
            color: '#3E8E3E',
            accent: '#9BFF6A',
            fromBoss: true,
          });
        }
        b.attackTimer = 2.4;
      } else if (b.phase === 3) {
        // Vine sweep + healing sprout spawn
        b.telegraphType = 'vine_sweep';
        b.telegraphTimer = 0.6;
        if (b.sprouts.length < 2) {
          const sx = cx + (Math.random() < 0.5 ? -84 : 84);
          b.sprouts.push({ x: sx, y: b.y + b.def.height - 10, hp: 45, maxHp: 45, hitFlash: 0 });
        }
        b.attackTimer = 2.5;
      } else {
        b.attackTimer = 1.6;
      }
    }
  }

  private updateColossus(
    b: ActiveBoss,
    dt: number,
    player: Player,
    fx: CombatEffectsManager,
    audio: AudioEngine,
    camera: Camera
  ): void {
    const cx = b.x + b.def.width * 0.5;
    const cy = b.y + b.def.height * 0.5;

    // Float/march smoothly toward player
    const targetX = player.centerX - b.def.width * 0.5 + Math.sin(b.animTime * 0.6) * 110;
    const targetY = player.centerY - b.def.height - 18 + Math.sin(b.animTime * 1.4) * 12;
    b.x += (targetX - b.x) * Math.min(1, dt * 1.15);
    b.y += (targetY - b.y) * Math.min(1, dt * 1.4);

    // P3 split into 4 orbiting crystals
    if (b.phase === 3 && !b.orbitPhaseStarted) {
      b.orbitPhaseStarted = true;
      b.coreExposed = true;
      b.orbitCrystals = [];
      for (let i = 0; i < 4; i++) {
        b.orbitCrystals.push({
          angle: (i / 4) * Math.PI * 2,
          hp: 150,
          maxHp: 150,
          alive: true,
          hitFlash: 0,
          x: cx,
          y: cy,
          attackCooldown: 1.4 + i * 0.7,
        });
      }
    }

    if (b.orbitPhaseStarted) {
      for (const c of b.orbitCrystals) {
        if (!c.alive) continue;
        c.angle += dt * 1.5;
        c.x = cx + Math.cos(c.angle) * 76;
        c.y = cy + Math.sin(c.angle) * 58;
        if (c.hitFlash > 0) c.hitFlash = Math.max(0, c.hitFlash - dt);
        c.attackCooldown -= dt;
        if (c.attackCooldown <= 0) {
          c.attackCooldown = 2.6;
          const ang = Math.atan2(player.centerY - c.y, player.centerX - c.x);
          fx.spawnProjectile({
            kind: 'crystal_shard',
            x: c.x,
            y: c.y,
            vx: Math.cos(ang) * 195,
            vy: Math.sin(ang) * 195,
            damage: 16,
            radius: 5,
            gravity: 0,
            life: 2.4,
            color: '#7AE0F5',
            accent: '#FF5FA8',
            fromBoss: true,
          });
        }
      }
    }

    if (b.telegraphTimer > 0) {
      b.telegraphTimer -= dt;
      if (b.telegraphTimer <= 0 && b.telegraphType === 'stomp') {
        audio.playBossSlam();
        camera.addShake(5.5, 0.25);
        const groundY = player.y + player.h;
        for (const dir of [-1, 1]) {
          fx.spawnHazard({
            kind: 'shockwave',
            x: cx,
            y: groundY,
            w: 18,
            h: 20,
            vx: dir * 180,
            vy: 0,
            angle: 0,
            angVel: 0,
            length: 0,
            life: 1.5,
            maxLife: 1.5,
            damage: 18,
            active: true,
            color: '#7AE0F5',
          });
        }
        b.telegraphType = '';
      }
      return;
    }

    b.attackTimer -= dt;
    if (b.attackTimer <= 0) {
      b.attackIndex++;
      if (b.phase === 1) {
        if (b.attackIndex % 2 === 0) {
          b.telegraphType = 'stomp';
          b.telegraphTimer = 0.65;
          b.attackTimer = 2.5;
        } else {
          // Hurl rock chunk
          const ang = Math.atan2(player.centerY - cy, player.centerX - cx);
          fx.spawnProjectile({
            kind: 'rock_chunk',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * 185,
            vy: Math.sin(ang) * 185 - 40,
            damage: 17,
            radius: 7,
            gravity: 220,
            life: 2.4,
            color: '#5B6070',
            accent: '#7AE0F5',
            fromBoss: true,
          });
          b.attackTimer = 1.9;
        }
      } else if (b.phase === 2) {
        if (b.attackIndex % 2 === 0) {
          // Ceiling shard rain telegraphed by shadow circles
          for (let i = -2; i <= 2; i++) {
            fx.spawnHazard({
              kind: 'shard_shadow',
              x: player.centerX + i * 44,
              y: player.y + player.h,
              w: 20,
              h: 6,
              vx: 0,
              vy: 0,
              angle: 0,
              angVel: 0,
              length: 0,
              life: 0.75 + Math.abs(i) * 0.1,
              maxLife: 0.85,
              damage: 19,
              active: false,
              color: '#7AE0F5',
            });
          }
          b.attackTimer = 2.8;
        } else {
          // Twin sweeping crystal beams (1s thin telegraph line)
          fx.spawnHazard({
            kind: 'crystal_beam',
            x: cx,
            y: cy,
            w: 4,
            h: 4,
            vx: 0,
            vy: 0,
            angle: Math.PI * 0.18,
            angVel: 0.85,
            length: 260,
            life: 2.1,
            maxLife: 2.1,
            damage: 22,
            active: false,
            color: '#FF5FA8',
          });
          fx.spawnHazard({
            kind: 'crystal_beam',
            x: cx,
            y: cy,
            w: 4,
            h: 4,
            vx: 0,
            vy: 0,
            angle: Math.PI * 0.82,
            angVel: -0.85,
            length: 260,
            life: 2.1,
            maxLife: 2.1,
            damage: 22,
            active: false,
            color: '#7AE0F5',
          });
          b.attackTimer = 3.2;
        }
      } else {
        b.attackTimer = 2.6;
      }
    }
  }

  private updateWyrm(
    b: ActiveBoss,
    dt: number,
    player: Player,
    fx: CombatEffectsManager,
    particles: ParticleSystem,
    audio: AudioEngine,
    camera: Camera,
    dist: number
  ): void {
    const cx = b.x + b.def.width * 0.5;
    const cy = b.y + b.def.height * 0.5;
    const desiredAng = Math.atan2(player.centerY - cy, player.centerX - cx);

    let diff = desiredAng - b.wyrmAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const turnRate = b.phase === 3 ? 2.85 : 2.05;
    const speed = b.phase === 3 ? 205 : b.phase === 2 ? 168 : 142;

    b.wyrmAngle += Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));
    b.vx = Math.cos(b.wyrmAngle) * speed;
    b.vy = Math.sin(b.wyrmAngle) * speed;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // Follow-the-leader kinematics for 14 body segments
    let prevX = b.x + 4;
    let prevY = b.y + 4;
    const spacing = 13;
    for (const seg of b.segments) {
      const sdx = prevX - seg.x;
      const sdy = prevY - seg.y;
      const sdist = Math.hypot(sdx, sdy);
      if (sdist > spacing) {
        seg.x = prevX - (sdx / sdist) * spacing;
        seg.y = prevY - (sdy / sdist) * spacing;
      }
      prevX = seg.x;
      prevY = seg.y;
    }

    // Subtle eruption ember burst periodically
    b.wyrmLoopTimer -= dt;
    if (b.wyrmLoopTimer <= 0) {
      b.wyrmLoopTimer = 0.5;
      particles.spawnBurst(cx, cy, 4, ['#FF6A1A', '#FFD23C'], 65, 90);
    }

    b.attackTimer -= dt;
    if (b.attackTimer <= 0 && dist < 320) {
      if (b.phase === 2) {
        // Lava arcs leaving temporary burning patches
        for (const spread of [-0.3, 0, 0.3]) {
          fx.spawnProjectile({
            kind: 'lava_arc',
            x: cx,
            y: cy,
            vx: Math.cos(desiredAng + spread) * 185,
            vy: Math.sin(desiredAng + spread) * 185 - 65,
            damage: 20,
            radius: 6,
            gravity: 210,
            life: 2.5,
            color: '#FF6A1A',
            accent: '#FFD23C',
            fromBoss: true,
            leavesFire: true,
          });
        }
        audio.playBossSlam();
        camera.addShake(3.0, 0.14);
        b.attackTimer = 2.4;
      } else if (b.phase === 3) {
        // Enraged fire ring
        const ringCount = 10;
        for (let i = 0; i < ringCount; i++) {
          const ang = (i / ringCount) * Math.PI * 2 + b.animTime;
          fx.spawnProjectile({
            kind: 'fire_ring',
            x: cx,
            y: cy,
            vx: Math.cos(ang) * 165,
            vy: Math.sin(ang) * 165,
            damage: 22,
            radius: 5,
            gravity: 0,
            life: 2.4,
            color: '#FF6A1A',
            accent: '#FFD23C',
            fromBoss: true,
          });
        }
        audio.playBossRoar();
        camera.addShake(4.2, 0.2);
        b.attackTimer = 2.6;
      } else {
        b.attackTimer = 1.8;
      }
    }
  }
}
