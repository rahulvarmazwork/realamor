/**
 * Player entity with crisp platformer physics, dynamic world-bound clamping,
 * 100->500 HP & 20->200 Mana crystal progression, Crit Chance, Double Jump,
 * Sprint (Shift), Grappling Hook (G), Obsidian Wings Glide, and Underwater Swimming.
 */

import type { EventBus } from '../core/events';
import type { InputManager } from '../core/input';
import { CLASSES, DEFAULT_APPEARANCE, normalizeAppearance, type CharacterAppearance } from '../data/classes';
import { TILE_ID } from '../data/tiles';
import { TILE_SIZE, type World } from '../world/chunks';

export const PLAYER_WIDTH = 12;
export const PLAYER_HEIGHT = 26;
export const PLAYER_REACH_TILES = 7.0;

const GRAVITY = 940;
const MAX_FALL_SPEED = 490;
const MOVE_ACCEL_GROUND = 1850;
const MOVE_ACCEL_AIR = 1240;
const MAX_RUN_SPEED = 188;
const GROUND_FRICTION = 1520;
const AIR_DRAG = 320;
const JUMP_VELOCITY = -358;
const COYOTE_DURATION = 0.12;
const JUMP_BUFFER_DURATION = 0.13;

export class Player {
  x = 0;
  y = 0;
  prevX = 0;
  prevY = 0;
  vx = 0;
  vy = 0;
  readonly w = PLAYER_WIDTH;
  readonly h = PLAYER_HEIGHT;

  grounded = false;
  inWater = false;
  facing: 1 | -1 = 1;

  // Classic Realamora progression: start at 100 HP (upgradeable to 500) and 20 MP (to 200)
  lifeCrystalBonus = 0; // +20 per crystal up to 300 (100+300=400)
  lifeFruitBonus = 0; // +5 per fruit up to 100 (400+100=500)
  manaCrystalBonus = 0; // +20 per crystal up to 180 (20+180=200)
  hp = 100;
  maxHp = 100;
  mana = 20;
  maxMana = 20;
  defense = 12;
  critChance = 8;
  speedBonus = 0;
  canGlide = false;
  mounted = false;
  hasDoubleJump = true;
  private doubleJumpReady = false;

  // Grappling hook state
  grappleActive = false;
  grappleX = 0;
  grappleY = 0;

  appearance: CharacterAppearance = { ...DEFAULT_APPEARANCE };
  invulnTimer = 0;
  hitFlashTimer = 0;
  slowTimer = 0;
  private regenDelayTimer = 0;
  private regenAccum = 0;

  petBirdId: string | null = null;
  petX = 0;
  petY = 0;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private stepDustTimer = 0;

  walkPhase = 0;
  swingTimer = 0;
  swingDuration = 0.24;
  swingActive = false;

  get centerX(): number {
    return this.x + this.w * 0.5;
  }

  get centerY(): number {
    return this.y + this.h * 0.5;
  }

  applyEquipmentAndClass(equipDefense: number, speedBonus: number, canGlide: boolean): void {
    const cls = CLASSES[this.appearance.classId];
    this.maxHp = Math.min(500, 100 + this.lifeCrystalBonus + this.lifeFruitBonus + cls.hpBonus);
    this.hp = Math.min(this.maxHp, this.hp);
    this.maxMana = Math.min(200, 20 + this.manaCrystalBonus);
    this.mana = Math.min(this.maxMana, this.mana);
    this.defense = 8 + cls.defenseBonus + equipDefense;
    this.critChance = 8 + cls.critBonus;
    this.speedBonus = speedBonus;
    this.canGlide = canGlide;
  }

  consumeLifeCrystal(): boolean {
    if (this.lifeCrystalBonus >= 300) return false;
    this.lifeCrystalBonus = Math.min(300, this.lifeCrystalBonus + 20);
    this.maxHp = Math.min(500, 100 + this.lifeCrystalBonus + this.lifeFruitBonus + CLASSES[this.appearance.classId].hpBonus);
    this.hp = Math.min(this.maxHp, this.hp + 20);
    return true;
  }

  consumeLifeFruit(): boolean {
    if (this.lifeFruitBonus >= 100) return false;
    this.lifeFruitBonus = Math.min(100, this.lifeFruitBonus + 5);
    this.maxHp = Math.min(500, 100 + this.lifeCrystalBonus + this.lifeFruitBonus + CLASSES[this.appearance.classId].hpBonus);
    this.hp = Math.min(this.maxHp, this.hp + 55);
    return true;
  }

  consumeManaCrystal(): boolean {
    if (this.manaCrystalBonus >= 180) return false;
    this.manaCrystalBonus = Math.min(180, this.manaCrystalBonus + 20);
    this.maxMana = Math.min(200, 20 + this.manaCrystalBonus);
    this.mana = Math.min(this.maxMana, this.mana + 20);
    return true;
  }

  spawnAtTile(tx: number, ty: number): void {
    this.x = tx * TILE_SIZE + (TILE_SIZE - this.w) * 0.5;
    this.y = ty * TILE_SIZE + TILE_SIZE - this.h;
    this.prevX = this.x;
    this.prevY = this.y;
    this.petX = this.x - 24;
    this.petY = this.y - 6;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.grappleActive = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.hp = this.maxHp;
    this.mana = this.maxMana;
    this.invulnTimer = 0;
    this.hitFlashTimer = 0;
    this.slowTimer = 0;
  }

  setAppearance(next: Partial<CharacterAppearance>): void {
    this.appearance = normalizeAppearance(next);
  }

  fireGrapple(world: World, targetX: number, targetY: number): boolean {
    const dx = targetX - this.centerX;
    const dy = targetY - this.centerY;
    const dist = Math.hypot(dx, dy);
    if (dist < 12) return false;
    const step = 6;
    const maxDist = 148;
    const nx = dx / dist;
    const ny = dy / dist;
    for (let d = 14; d <= maxDist; d += step) {
      const wx = this.centerX + nx * d;
      const wy = this.centerY + ny * d;
      if (world.isSolid(Math.floor(wx / TILE_SIZE), Math.floor(wy / TILE_SIZE))) {
        this.grappleActive = true;
        this.grappleX = wx;
        this.grappleY = wy;
        return true;
      }
    }
    return false;
  }

  releaseGrapple(): void {
    this.grappleActive = false;
  }

  takeDamage(
    rawDamage: number,
    source: string,
    knockX: number,
    knockY: number,
    events: EventBus
  ): number {
    if (this.invulnTimer > 0) return 0;
    const dmg = Math.max(1, Math.round(rawDamage - this.defense * 0.6));
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.72;
    this.hitFlashTimer = 0.14;
    this.regenDelayTimer = 2.8;
    if (knockX !== 0) this.vx = knockX;
    if (knockY !== 0) this.vy = knockY;
    events.emit('playerDamaged', { amount: dmg, source });
    return dmg;
  }

  respawn(world: World, events: EventBus): void {
    this.spawnAtTile(world.spawnTileX, world.spawnTileY);
    this.resolveOverlapSafety(world);
    events.emit('playerRespawned', { x: this.centerX, y: this.centerY });
  }

  triggerSwing(): void {
    if (!this.swingActive) {
      this.swingActive = true;
      this.swingTimer = this.swingDuration;
    }
  }

  overlapsTile(tx: number, ty: number): boolean {
    const left = tx * TILE_SIZE;
    const top = ty * TILE_SIZE;
    return (
      this.x < left + TILE_SIZE &&
      this.x + this.w > left &&
      this.y < top + TILE_SIZE &&
      this.y + this.h > top
    );
  }

  private collidesSolid(world: World, x: number, y: number): boolean {
    const minTx = Math.floor(x / TILE_SIZE);
    const maxTx = Math.floor((x + this.w - 0.001) / TILE_SIZE);
    const minTy = Math.floor(y / TILE_SIZE);
    const maxTy = Math.floor((y + this.h - 0.001) / TILE_SIZE);
    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (world.isSolid(tx, ty)) return true;
      }
    }
    return false;
  }

  private resolveOverlapSafety(world: World): void {
    if (!this.collidesSolid(world, this.x, this.y)) return;
    for (let step = 1; step <= 48; step += 2) {
      if (!this.collidesSolid(world, this.x, this.y - step)) {
        this.y -= step;
        this.vy = Math.min(0, this.vy);
        return;
      }
    }
    for (let step = 2; step <= 24; step += 2) {
      if (!this.collidesSolid(world, this.x + step, this.y)) {
        this.x += step;
        return;
      }
      if (!this.collidesSolid(world, this.x - step, this.y)) {
        this.x -= step;
        return;
      }
    }
  }

  update(dt: number, world: World, input: InputManager, events: EventBus): boolean {
    this.prevX = this.x;
    this.prevY = this.y;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);

    // Check underwater immersion
    const midTile = world.getTile(Math.floor(this.centerX / TILE_SIZE), Math.floor(this.centerY / TILE_SIZE));
    this.inWater = midTile === TILE_ID.WATER;

    // Gentle passive health regeneration out of combat
    if (this.regenDelayTimer > 0) {
      this.regenDelayTimer = Math.max(0, this.regenDelayTimer - dt);
    } else if (this.hp < this.maxHp) {
      this.regenAccum += dt * 7;
      if (this.regenAccum >= 1) {
        const heal = Math.floor(this.regenAccum);
        this.hp = Math.min(this.maxHp, this.hp + heal);
        this.regenAccum -= heal;
      }
    }

    // Mana regeneration (faster for Mage/Arcanist)
    const manaRegenRate = this.appearance.classId === 'arcanist' ? 24 : 12;
    if (this.mana < this.maxMana) {
      this.mana = Math.min(this.maxMana, this.mana + manaRegenRate * dt);
    }

    // Pet trailing
    const targetPetX = this.centerX - this.facing * 24;
    const targetPetY = this.y - 4;
    const petFollow = 1 - Math.exp(-5.5 * dt);
    this.petX += (targetPetX - this.petX) * petFollow;
    this.petY += (targetPetY - this.petY) * petFollow;

    this.resolveOverlapSafety(world);

    // Active grappling pull
    if (this.grappleActive) {
      const dx = this.grappleX - this.centerX;
      const dy = this.grappleY - this.centerY;
      const dist = Math.hypot(dx, dy);
      if (dist < 14 || input.wasJumpPressed()) {
        this.grappleActive = false;
        if (input.wasJumpPressed()) this.vy = JUMP_VELOCITY * 0.9;
      } else {
        this.vx = (dx / dist) * 320;
        this.vy = (dy / dist) * 320;
      }
    } else {
      // Sprint (Shift) + Mount + Speed accessory boost
      const sprintBoost = input.isDown('ShiftLeft') || input.isDown('ShiftRight') ? 1.32 : 1.0;
      const mountBoost = this.mounted ? 1.42 : 1.0;
      const swimFactor = this.inWater ? 0.72 : 1.0;
      const baseMax = MAX_RUN_SPEED * (1 + this.speedBonus) * mountBoost * sprintBoost * swimFactor;
      const maxSpeed = this.slowTimer > 0 ? baseMax * 0.56 : baseMax;
      const moveAxis = input.getMoveAxis();
      if (moveAxis !== 0) {
        const accel = this.grounded ? MOVE_ACCEL_GROUND : MOVE_ACCEL_AIR;
        this.vx += moveAxis * accel * dt;
        if (this.vx > maxSpeed) this.vx = maxSpeed;
        if (this.vx < -maxSpeed) this.vx = -maxSpeed;
        this.facing = moveAxis > 0 ? 1 : -1;
      } else {
        const drag = this.grounded ? GROUND_FRICTION : AIR_DRAG;
        if (Math.abs(this.vx) <= drag * dt) this.vx = 0;
        else this.vx -= Math.sign(this.vx) * drag * dt;
      }

      if (this.grounded) {
        this.coyoteTimer = COYOTE_DURATION;
        this.doubleJumpReady = this.hasDoubleJump;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      const jumpJustPressed = input.wasJumpPressed();
      if (jumpJustPressed || (input.touch.jump && this.grounded)) {
        this.jumpBufferTimer = JUMP_BUFFER_DURATION;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      if (this.inWater && input.isJumpHeld()) {
        // Smooth buoyant swimming upward
        this.vy = Math.max(-185, this.vy - 680 * dt);
      } else if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = JUMP_VELOCITY * (this.mounted ? 1.12 : 1.0);
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        events.emit('playerJumped', { x: this.centerX, y: this.y + this.h });
      } else if (jumpJustPressed && !this.grounded && this.doubleJumpReady) {
        // Double jump puff
        this.vy = JUMP_VELOCITY * 0.92;
        this.doubleJumpReady = false;
        events.emit('playerJumped', { x: this.centerX, y: this.y + this.h });
      }

      if (!input.isJumpHeld() && this.vy < -120 && !this.inWater) {
        this.vy *= 0.86;
      }

      const gliding = this.canGlide && input.isJumpHeld() && this.vy > 0;
      const effGrav = this.inWater ? GRAVITY * 0.3 : gliding ? GRAVITY * 0.35 : GRAVITY;
      const fallCap = this.inWater ? 110 : gliding ? 88 : MAX_FALL_SPEED;
      this.vy = Math.min(fallCap, this.vy + effGrav * dt);
    }

    // Move & resolve X axis
    const nextX = this.x + this.vx * dt;
    if (!this.collidesSolid(world, nextX, this.y)) {
      this.x = nextX;
    } else if (
      this.grounded &&
      Math.abs(this.vx) > 15 &&
      !this.collidesSolid(world, nextX, this.y - TILE_SIZE)
    ) {
      this.x = nextX;
      this.y -= TILE_SIZE;
    } else {
      if (this.vx > 0) {
        this.x = Math.floor((nextX + this.w) / TILE_SIZE) * TILE_SIZE - this.w - 0.001;
      } else if (this.vx < 0) {
        this.x = (Math.floor(nextX / TILE_SIZE) + 1) * TILE_SIZE + 0.001;
      }
      this.vx = 0;
    }

    const maxWorldX = world.width * TILE_SIZE - this.w;
    if (this.x < 0) {
      this.x = 0;
      this.vx = 0;
    } else if (this.x > maxWorldX) {
      this.x = maxWorldX;
      this.vx = 0;
    }

    // Move & resolve Y axis
    const wasGrounded = this.grounded;
    const preImpactVy = this.vy;
    const nextY = this.y + this.vy * dt;
    this.grounded = false;

    if (!this.collidesSolid(world, this.x, nextY)) {
      this.y = nextY;
    } else {
      if (this.vy > 0) {
        this.y = Math.floor((nextY + this.h) / TILE_SIZE) * TILE_SIZE - this.h - 0.001;
        this.grounded = true;
      } else if (this.vy < 0) {
        this.y = (Math.floor(nextY / TILE_SIZE) + 1) * TILE_SIZE + 0.001;
      }
      this.vy = 0;
    }

    if (!wasGrounded && this.grounded && preImpactVy > 130) {
      events.emit('playerLanded', { x: this.centerX, y: this.y + this.h, speed: preImpactVy });
    }

    if (this.y < 0) {
      this.y = 0;
      this.vy = Math.max(0, this.vy);
    } else if (this.y > world.height * TILE_SIZE) {
      this.respawn(world, events);
    }

    if (this.grounded && Math.abs(this.vx) > 12) {
      this.walkPhase += Math.abs(this.vx) * dt * 0.085;
      this.stepDustTimer += dt;
    } else {
      this.walkPhase = this.grounded ? 0 : 0.7;
      this.stepDustTimer = 0;
    }

    if (this.swingActive) {
      this.swingTimer -= dt;
      if (this.swingTimer <= 0) {
        this.swingActive = false;
        this.swingTimer = 0;
      }
    }

    const emitStepDust = this.stepDustTimer >= 0.16;
    if (emitStepDust) this.stepDustTimer = 0;
    return emitStepDust;
  }

  getRenderPosition(alpha: number): { x: number; y: number } {
    return {
      x: this.prevX + (this.x - this.prevX) * alpha,
      y: this.prevY + (this.y - this.prevY) * alpha,
    };
  }
}
