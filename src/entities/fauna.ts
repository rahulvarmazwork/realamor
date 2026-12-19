/**
 * Passive fauna manager: 9 bird species (flocks of 1-4, max 8 near player)
 * with state machine PERCH -> HOP -> FLY -> FLEE -> SLEEP + Bird Net catching,
 * and 12 animals/critters (bunnies, deer, foxes, penguins, frogs, glowing fireflies, fish).
 */

import type { AudioEngine } from '../core/audio';
import type { EventBus } from '../core/events';
import { ANIMAL_LIST, BIRD_LIST, type AnimalDef, type BirdDef } from '../data/fauna';
import { TILE_ID } from '../data/tiles';
import { TILE_SIZE, World } from '../world/chunks';
import type { ItemDropManager } from './itemDrop';
import type { ParticleSystem } from './particles';
import type { Player } from './player';
import type { CombatEffectsManager } from './projectiles';

export type BirdState = 'perch' | 'hop' | 'fly' | 'flee' | 'sleep';

export interface BirdEntity {
  uid: number;
  def: BirdDef;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  state: BirdState;
  stateTimer: number;
  targetX: number;
  targetY: number;
  hopsRemaining: number;
  animTime: number;
  chirpTimer: number;
  returnTimer: number;
}

export interface AnimalEntity {
  uid: number;
  def: AnimalDef;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  facing: 1 | -1;
  grounded: boolean;
  hitFlash: number;
  stateTimer: number;
  animTime: number;
  fleeing: boolean;
}

const MAX_BIRDS = 8;
const MAX_ANIMALS = 10;
const GRAVITY = 640;

export class FaunaManager {
  birds: BirdEntity[] = [];
  animals: AnimalEntity[] = [];
  private nextUid = 1;
  private spawnTimer = 0.8;

  clear(): void {
    this.birds.length = 0;
    this.animals.length = 0;
  }

  /** Seed initial lively meadow flock and critters immediately around spawn. */
  seedInitialFauna(world: World, player: Player): void {
    const ptx = Math.floor(player.centerX / TILE_SIZE);
    // Spawn a welcoming flock of Meadowlarks/Azure Jays
    for (let i = 0; i < 3; i++) {
      const tx = ptx + (i === 0 ? -9 : i === 1 ? 8 : 13);
      const sy = world.surfaceY[Math.max(2, Math.min(world.width - 3, tx))];
      this.spawnBird(i === 2 ? BIRD_LIST[1] : BIRD_LIST[0], tx * TILE_SIZE, (sy - 1) * TILE_SIZE + 8);
    }
    // Spawn a Bunny and a Butterfly right in view
    const bunnyDef = ANIMAL_LIST.find((a) => a.id === 'bunny');
    const deerDef = ANIMAL_LIST.find((a) => a.id === 'deer');
    const bflyDef = ANIMAL_LIST.find((a) => a.id === 'butterfly');
    if (bunnyDef) {
      const tx = ptx + 7;
      this.spawnAnimal(bunnyDef, tx * TILE_SIZE, (world.surfaceY[tx] - 1) * TILE_SIZE);
    }
    if (deerDef) {
      const tx = ptx - 12;
      this.spawnAnimal(deerDef, tx * TILE_SIZE, (world.surfaceY[tx] - 2) * TILE_SIZE);
    }
    if (bflyDef) {
      const tx = ptx + 4;
      this.spawnAnimal(bflyDef, tx * TILE_SIZE, (world.surfaceY[tx] - 3) * TILE_SIZE);
    }
  }

  spawnBird(def: BirdDef, x: number, y: number): void {
    this.birds.push({
      uid: this.nextUid++,
      def,
      x,
      y,
      vx: 0,
      vy: 0,
      facing: Math.random() < 0.5 ? 1 : -1,
      state: def.alwaysFlying ? 'fly' : 'perch',
      stateTimer: 1.5 + Math.random() * 2.5,
      targetX: x + (Math.random() - 0.5) * 140,
      targetY: y - 60,
      hopsRemaining: 1 + Math.floor(Math.random() * 3),
      animTime: Math.random() * 5,
      chirpTimer: 3 + Math.random() * 6,
      returnTimer: 0,
    });
  }

  spawnAnimal(def: AnimalDef, x: number, y: number): void {
    const color = def.randomColors
      ? def.randomColors[Math.floor(Math.random() * def.randomColors.length)]
      : def.body;
    this.animals.push({
      uid: this.nextUid++,
      def,
      color,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: def.hp,
      facing: Math.random() < 0.5 ? 1 : -1,
      grounded: false,
      hitFlash: 0,
      stateTimer: 1 + Math.random() * 2,
      animTime: Math.random() * 10,
      fleeing: false,
    });
  }

  /** Loud event alert scares nearby perched birds into flight. */
  scareBirdsNear(x: number, y: number, radius = 96): void {
    for (const b of this.birds) {
      if (b.state !== 'flee' && Math.hypot(b.x - x, b.y - y) < radius) {
        b.state = 'flee';
        b.stateTimer = 4.0;
        b.returnTimer = 20.0;
      }
    }
  }

  /** Catch nearby bird with Bug Net -> drops Feather & assigns live shoulder pet! */
  tryCatchBird(
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
    player: Player,
    drops: ItemDropManager,
    particles: ParticleSystem,
    audio: AudioEngine,
    events: EventBus
  ): boolean {
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i];
      if (
        b.x < boxX + boxW &&
        b.x + b.def.width > boxX &&
        b.y < boxY + boxH &&
        b.y + b.def.height > boxY
      ) {
        player.petBirdId = b.def.id;
        player.petX = b.x;
        player.petY = b.y;
        drops.spawn('feather', 1, b.x, b.y);
        particles.spawnBurst(b.x + b.def.width * 0.5, b.y + b.def.height * 0.5, 6, [b.def.body, '#ffffff'], 65, 90);
        audio.playBirdChirp(b.def.chirpHz, b.def.squawk);
        events.emit('birdCaught', { birdId: b.def.id, name: b.def.name });
        events.emit('statusNotice', {
          message: `Befriended ${b.def.name}! Perched behind you.`,
          tone: 'info',
        });
        this.birds.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  /** Hunt passive animals with melee weapons for Meat, Hide, Feather. */
  damageAnimalsInBox(
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number,
    rawDamage: number,
    knockDir: number,
    drops: ItemDropManager,
    particles: ParticleSystem,
    fx: CombatEffectsManager
  ): boolean {
    let hit = false;
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (
        a.x < boxX + boxW &&
        a.x + a.def.width > boxX &&
        a.y < boxY + boxH &&
        a.y + a.def.height > boxY
      ) {
        if (a.hitFlash > 0.04) continue;
        a.hp -= rawDamage;
        a.hitFlash = 0.14;
        a.fleeing = true;
        a.vx = knockDir * 120;
        a.vy = -90;
        fx.spawnDamageText(a.x + a.def.width * 0.5, a.y - 2, Math.round(rawDamage), '#fca5a5');
        hit = true;

        if (a.hp <= 0) {
          particles.spawnBurst(
            a.x + a.def.width * 0.5,
            a.y + a.def.height * 0.5,
            6,
            [a.color],
            80,
            110
          );
          for (const d of a.def.drops) {
            if (Math.random() <= d.chance) {
              const count = d.min + Math.floor(Math.random() * (d.max - d.min + 1));
              drops.spawn(d.itemId, count, a.x, a.y);
            }
          }
          this.animals.splice(i, 1);
        }
      }
    }
    return hit;
  }

  private trySpawnFauna(world: World, player: Player, isNight: boolean): void {
    const ptx = Math.floor(player.centerX / TILE_SIZE);
    const pty = Math.floor(player.centerY / TILE_SIZE);
    const biome = world.getBiomeAt(ptx);
    const sy = world.surfaceY[Math.max(0, Math.min(world.width - 1, ptx))];
    const underground = pty > sy + 10;

    // Birds
    if (this.birds.length < MAX_BIRDS) {
      const birdChoices = BIRD_LIST.filter((b) => {
        if (!b.spawnBiomes.includes(biome)) return false;
        if (b.habitat === 'emberdeep') return pty >= 145;
        if (underground) return false;
        if (b.timeOfDay === 'day' && isNight) return false;
        if (b.timeOfDay === 'night' && !isNight) return false;
        return true;
      });
      if (birdChoices.length > 0) {
        const chosen = birdChoices[Math.floor(Math.random() * birdChoices.length)];
        const tx = Math.max(4, Math.min(world.width - 5, ptx + (Math.random() < 0.5 ? -1 : 1) * (10 + Math.floor(Math.random() * 14))));
        const ty = chosen.alwaysFlying ? world.surfaceY[tx] - 11 : world.surfaceY[tx] - 1;
        const flockCount = Math.min(
          MAX_BIRDS - this.birds.length,
          chosen.flockRange[0] + Math.floor(Math.random() * (chosen.flockRange[1] - chosen.flockRange[0] + 1))
        );
        for (let i = 0; i < flockCount; i++) {
          this.spawnBird(chosen, (tx + i) * TILE_SIZE, ty * TILE_SIZE);
        }
      }
    }

    // Animals
    if (this.animals.length < MAX_ANIMALS) {
      const animalChoices = ANIMAL_LIST.filter((a) => {
        if (!a.spawnBiomes.includes(biome)) return false;
        if (a.depthBand === 'underground') return underground;
        if (a.depthBand === 'water') return false;
        if (underground) return false;
        if (a.timeOfDay === 'day' && isNight) return false;
        if (a.timeOfDay === 'dusk' && !isNight) return false;
        return true;
      });
      if (animalChoices.length > 0) {
        const chosen = animalChoices[Math.floor(Math.random() * animalChoices.length)];
        const tx = Math.max(4, Math.min(world.width - 5, ptx + (Math.random() < 0.5 ? -1 : 1) * (10 + Math.floor(Math.random() * 18))));
        const ty = world.surfaceY[tx] - (chosen.behavior === 'flutter' || chosen.behavior === 'glow_float' ? 3 : 2);
        this.spawnAnimal(chosen, tx * TILE_SIZE, ty * TILE_SIZE);
      }
    }
  }

  update(
    dt: number,
    world: World,
    player: Player,
    isNight: boolean,
    audio: AudioEngine
  ): void {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 4.2 + Math.random() * 2.5;
      this.trySpawnFauna(world, player, isNight);
    }

    const px = player.centerX;
    const py = player.centerY;

    // Birds state machine: PERCH -> HOP -> FLY -> FLEE -> SLEEP
    for (let i = this.birds.length - 1; i >= 0; i--) {
      const b = this.birds[i];
      b.animTime += dt;
      b.stateTimer -= dt;
      b.chirpTimer -= dt;

      const dist = Math.hypot(px - b.x, py - b.y);
      if (dist > 64 * TILE_SIZE) {
        this.birds.splice(i, 1);
        continue;
      }

      if (b.chirpTimer <= 0 && dist < 24 * TILE_SIZE && b.state !== 'sleep') {
        audio.playBirdChirp(b.def.chirpHz, b.def.squawk);
        b.chirpTimer = 6 + Math.random() * 10;
      }

      // Flee if player approaches within 5 tiles
      if (!b.def.alwaysFlying && b.state !== 'flee' && dist < 5 * TILE_SIZE) {
        b.state = 'flee';
        b.stateTimer = 3.2;
        b.returnTimer = 20.0;
        b.facing = b.x >= px ? 1 : -1;
      }

      if (b.def.alwaysFlying) {
        // Windkite circles high and never lands
        b.facing = Math.cos(b.animTime * 0.4) >= 0 ? 1 : -1;
        b.vx = Math.cos(b.animTime * 0.4) * 58;
        b.vy = Math.sin(b.animTime * 0.8) * 14;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        continue;
      }

      if (isNight && !b.def.nocturnal && b.state !== 'flee') {
        b.state = 'sleep';
        b.vx = 0;
        b.vy = 0;
        continue;
      } else if (b.state === 'sleep' && (!isNight || b.def.nocturnal)) {
        b.state = 'perch';
        b.stateTimer = 1.5;
      }

      switch (b.state) {
        case 'perch': {
          b.vx = 0;
          b.vy = Math.min(240, b.vy + GRAVITY * dt);
          const footTy = Math.floor((b.y + b.def.height + b.vy * dt) / TILE_SIZE);
          const tx = Math.floor((b.x + b.def.width * 0.5) / TILE_SIZE);
          if (world.isSolid(tx, footTy) || world.getTile(tx, footTy) === TILE_ID.LEAVES || world.getTile(tx, footTy) === TILE_ID.PINE_LEAVES) {
            b.y = footTy * TILE_SIZE - b.def.height;
            b.vy = 0;
          } else {
            b.y += b.vy * dt;
          }
          if (b.stateTimer <= 0) {
            b.state = 'hop';
            b.hopsRemaining = 1 + Math.floor(Math.random() * 3);
            b.stateTimer = 0.4;
          }
          break;
        }
        case 'hop': {
          b.vy = Math.min(260, b.vy + GRAVITY * dt);
          b.x += b.vx * dt;
          const ny = b.y + b.vy * dt;
          const footTy = Math.floor((ny + b.def.height) / TILE_SIZE);
          const tx = Math.floor((b.x + b.def.width * 0.5) / TILE_SIZE);
          if (world.isSolid(tx, footTy) && b.vy >= 0) {
            b.y = footTy * TILE_SIZE - b.def.height;
            b.vy = 0;
            b.vx = 0;
            if (b.hopsRemaining > 0) {
              b.hopsRemaining--;
              b.facing = Math.random() < 0.5 ? 1 : -1;
              b.vx = b.facing * 26;
              b.vy = -125;
            } else {
              b.state = 'fly';
              const newTx = Math.max(4, Math.min(world.width - 5, tx + (Math.random() < 0.5 ? -1 : 1) * (5 + Math.floor(Math.random() * 7))));
              b.targetX = newTx * TILE_SIZE;
              b.targetY = (world.surfaceY[newTx] - 1) * TILE_SIZE;
              b.stateTimer = 2.6;
            }
          } else {
            b.y = ny;
          }
          break;
        }
        case 'fly': {
          const dx = b.targetX - b.x;
          const dy = b.targetY - b.y;
          const d = Math.hypot(dx, dy);
          if (d < 12 || b.stateTimer <= 0) {
            b.state = 'perch';
            b.stateTimer = 2.0 + Math.random() * 3.0;
            b.vx = 0;
            b.vy = 0;
          } else {
            b.facing = dx >= 0 ? 1 : -1;
            b.vx = (dx / d) * 68;
            b.vy = (dy / d) * 68 + Math.sin(b.animTime * 9) * 18;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
          }
          break;
        }
        case 'flee': {
          b.vx = b.facing * 125;
          b.vy = -95 + Math.sin(b.animTime * 10) * 12;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.returnTimer -= dt;
          if (b.stateTimer <= 0 && b.returnTimer <= 0) {
            b.state = 'fly';
            b.targetX = b.x - b.facing * 120;
            b.targetY = world.surfaceY[Math.max(4, Math.min(world.width - 5, Math.floor(b.x / TILE_SIZE)))] * TILE_SIZE - 16;
            b.stateTimer = 3.0;
          }
          break;
        }
      }
    }

    // Animals
    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      a.animTime += dt;
      if (a.hitFlash > 0) a.hitFlash = Math.max(0, a.hitFlash - dt);
      a.stateTimer -= dt;

      const dist = Math.hypot(px - a.x, py - a.y);
      if (dist > 64 * TILE_SIZE) {
        this.animals.splice(i, 1);
        continue;
      }

      if (a.def.behavior === 'flutter' || a.def.behavior === 'glow_float') {
        if (a.stateTimer <= 0) {
          a.stateTimer = 1.1 + Math.random() * 1.4;
          a.vx = (Math.random() - 0.5) * a.def.speed;
          a.vy = (Math.random() - 0.5) * a.def.speed * 0.65;
          a.facing = a.vx >= 0 ? 1 : -1;
        }
        a.x += a.vx * dt;
        a.y += a.vy * dt + Math.sin(a.animTime * 5) * 10 * dt;
        continue;
      }

      a.fleeing = dist < 6 * TILE_SIZE;
      a.vy = Math.min(360, a.vy + GRAVITY * dt);

      if (a.fleeing) {
        a.facing = a.x >= px ? 1 : -1;
        a.vx = a.facing * a.def.speed;
        if (a.def.behavior === 'hop' && a.grounded && a.stateTimer <= 0) {
          a.vy = -175;
          a.stateTimer = 0.48;
        }
      } else if (a.stateTimer <= 0) {
        a.stateTimer = 1.6 + Math.random() * 2.2;
        const r = Math.random();
        if (r < 0.38) {
          a.vx = 0;
        } else {
          a.facing = Math.random() < 0.5 ? 1 : -1;
          a.vx = a.facing * a.def.speed * 0.42;
          if (a.def.behavior === 'hop' && a.grounded) a.vy = -140;
        }
      }

      const nx = a.x + a.vx * dt;
      const wallTx = Math.floor((nx + (a.vx > 0 ? a.def.width : 0)) / TILE_SIZE);
      const midTy = Math.floor((a.y + a.def.height * 0.5) / TILE_SIZE);
      if (!world.isSolid(wallTx, midTy)) {
        a.x = nx;
      } else if (a.grounded && !world.isSolid(wallTx, midTy - 1)) {
        a.x = nx;
        a.y -= TILE_SIZE;
      } else {
        a.vx = 0;
        a.facing = a.facing === 1 ? -1 : 1;
      }

      const ny = a.y + a.vy * dt;
      a.grounded = false;
      const footTy = Math.floor((ny + a.def.height) / TILE_SIZE);
      const tx = Math.floor((a.x + a.def.width * 0.5) / TILE_SIZE);
      if (world.isSolid(tx, footTy) && a.vy >= 0) {
        a.y = footTy * TILE_SIZE - a.def.height;
        a.vy = 0;
        a.grounded = true;
      } else {
        a.y = ny;
      }
    }
  }
}
