/**
 * Dropped world items with gravity, bouncing, merging, and magnetic pickup.
 */

import type { EventBus } from '../core/events';
import { getItemDef } from '../data/items';
import type { Inventory } from '../systems/inventory';
import { TILE_SIZE, World } from '../world/chunks';
import type { Player } from './player';

export interface ItemDrop {
  id: number;
  itemId: string;
  count: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  pickupDelay: number;
  bobOffset: number;
}

const GRAVITY = 560;
const MAGNET_RADIUS = 62;
const COLLECT_RADIUS = 16;
const MAX_DROPS = 180;

export class ItemDropManager {
  drops: ItemDrop[] = [];
  private nextId = 1;
  private fullNoticeCooldown = 0;
  autoPickup = true;
  magnetRadius = MAGNET_RADIUS;

  spawn(itemId: string, count: number, worldX: number, worldY: number): void {
    if (!getItemDef(itemId) || count <= 0) return;

    // Try merging with a nearby identical drop to keep entity count low
    for (const d of this.drops) {
      if (d.itemId === itemId && d.count < 999) {
        const dx = d.x - worldX;
        const dy = d.y - worldY;
        if (dx * dx + dy * dy < 20 * 20) {
          d.count += count;
          d.vy = Math.min(d.vy, -75);
          return;
        }
      }
    }

    if (this.drops.length >= MAX_DROPS) {
      this.drops.shift();
    }

    this.drops.push({
      id: this.nextId++,
      itemId,
      count,
      x: worldX,
      y: worldY,
      vx: (Math.random() - 0.5) * 85,
      vy: -135 - Math.random() * 55,
      age: 0,
      pickupDelay: 0.22,
      bobOffset: Math.random() * Math.PI * 2,
    });
  }

  clear(): void {
    this.drops.length = 0;
  }

  update(dt: number, world: World, player: Player, inventory: Inventory, events: EventBus): void {
    if (this.fullNoticeCooldown > 0) this.fullNoticeCooldown -= dt;

    const px = player.centerX;
    const py = player.centerY;
    const radius = Math.max(24, this.magnetRadius);

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      if (d.pickupDelay > 0) d.pickupDelay -= dt;

      // Despawn very old items after 5 minutes to protect performance
      if (d.age > 300) {
        this.drops.splice(i, 1);
        continue;
      }

      const dx = px - d.x;
      const dy = py - d.y;
      const distSq = dx * dx + dy * dy;

      const canMagnet =
        this.autoPickup &&
        d.pickupDelay <= 0 &&
        distSq <= radius * radius &&
        inventory.canAccept(d.itemId, 1);

      if (canMagnet) {
        const dist = Math.max(1, Math.sqrt(distSq));
        const pull = 360 * (1 - dist / (radius + 18)) + 130;
        d.vx += (dx / dist) * pull * dt * 6;
        d.vy += (dy / dist) * pull * dt * 6;
        const maxSpeed = 290;
        const spd = Math.hypot(d.vx, d.vy);
        if (spd > maxSpeed) {
          d.vx = (d.vx / spd) * maxSpeed;
          d.vy = (d.vy / spd) * maxSpeed;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      } else {
        // Normal physics + bounce on solid tiles
        d.vy = Math.min(340, d.vy + GRAVITY * dt);
        d.vx *= 1 - Math.min(1, dt * 4.5);

        const nextX = d.x + d.vx * dt;
        if (!world.isSolid(Math.floor(nextX / TILE_SIZE), Math.floor(d.y / TILE_SIZE))) {
          d.x = nextX;
        } else {
          d.vx *= -0.35;
        }

        const nextY = d.y + d.vy * dt;
        const footTy = Math.floor((nextY + 5) / TILE_SIZE);
        const curTx = Math.floor(d.x / TILE_SIZE);
        if (!world.isSolid(curTx, footTy)) {
          d.y = nextY;
        } else {
          if (d.vy > 80) d.vy *= -0.25;
          else d.vy = 0;
          d.y = footTy * TILE_SIZE - 5;
          d.vx *= 0.82;
        }
      }

      // Check pickup when close to player
      if (d.pickupDelay <= 0 && distSq <= COLLECT_RADIUS * COLLECT_RADIUS) {
        const added = inventory.addItem(d.itemId, d.count);
        if (added > 0) {
          d.count -= added;
          events.emit('itemPickedUp', { itemId: d.itemId, count: added });
          if (d.count <= 0) {
            this.drops.splice(i, 1);
          }
        } else if (this.fullNoticeCooldown <= 0) {
          this.fullNoticeCooldown = 2.2;
          events.emit('inventoryFull', { itemId: d.itemId });
          events.emit('statusNotice', { message: 'Inventory full', tone: 'warn' });
        }
      }
    }
  }
}
