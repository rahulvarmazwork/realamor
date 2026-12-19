/**
 * Advanced sandbox activities:
 * - Fishing (cast bobber near water, wait for bite ripple, reel in fish/loot)
 * - Farming (Life Seeds grow across 3 stages into harvestable Life Fruit)
 * - Dynamic World Events (Meteor Shower, Ember Night, Treasure Breeze)
 * - Weather particles (Rain in Forest, Snow in Tundra)
 */

import type { BiomeId } from '../data/biomes';
import { TILE_ID } from '../data/tiles';
import { TILE_SIZE, type World } from '../world/chunks';
import type { ItemDropManager } from '../entities/itemDrop';
import type { Player } from '../entities/player';

export interface CropPlant {
  tx: number;
  ty: number;
  growth: number; // 0..1 (stage 0: <0.35, stage 1: <0.85, stage 2: mature >=1)
}

export interface FishingState {
  active: boolean;
  bobberX: number;
  bobberY: number;
  timer: number;
  biteReady: boolean;
}

export type WorldEventKind = 'none' | 'meteor_shower' | 'ember_night' | 'treasure_breeze';

export interface WeatherDrop {
  x: number;
  y: number;
  speed: number;
  kind: 'rain' | 'snow';
}

export class ActivitiesManager {
  crops: CropPlant[] = [];
  fishing: FishingState = { active: false, bobberX: 0, bobberY: 0, timer: 0, biteReady: false };
  activeEvent: WorldEventKind = 'none';
  eventTimer = 0;
  private eventDropTimer = 0;
  weather: WeatherDrop[] = [];
  weatherEnabled = true;

  plantSeed(world: World, tx: number, ty: number): boolean {
    if (!world.inBounds(tx, ty)) return false;
    const ground = world.getTile(tx, ty + 1);
    const cur = world.getTile(tx, ty);
    if (cur !== TILE_ID.AIR) return false;
    if (ground !== TILE_ID.GRASS && ground !== TILE_ID.DIRT) return false;
    if (this.crops.some((c) => c.tx === tx && c.ty === ty)) return false;
    this.crops.push({ tx, ty, growth: 0 });
    return true;
  }

  harvestCropNear(tx: number, ty: number, drops: ItemDropManager): boolean {
    for (let i = this.crops.length - 1; i >= 0; i--) {
      const c = this.crops[i];
      if (Math.abs(c.tx - tx) <= 1 && Math.abs(c.ty - ty) <= 1 && c.growth >= 1) {
        drops.spawn('life_fruit', 1 + (Math.random() < 0.35 ? 1 : 0), c.tx * TILE_SIZE + 8, c.ty * TILE_SIZE + 4);
        drops.spawn('herb_seeds', 1, c.tx * TILE_SIZE + 8, c.ty * TILE_SIZE + 4);
        this.crops.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  toggleFishingCast(
    world: World,
    player: Player,
    drops: ItemDropManager,
    onResult: (msg: string) => void
  ): 'cast' | 'caught' | 'missed' | 'no_water' {
    if (this.fishing.active) {
      if (this.fishing.biteReady) {
        const roll = Math.random();
        const prize =
          roll < 0.14
            ? { id: 'crystal_shard', n: 1, label: 'Aether Crystal' }
            : roll < 0.35
              ? { id: 'coin', n: 18, label: 'Sunken Coins (18)' }
              : roll < 0.65
                ? { id: 'meat', n: 2, label: 'Goldfin Catch' }
                : { id: 'life_fruit', n: 1, label: 'River Life Fruit' };
        drops.spawn(prize.id, prize.n, player.centerX, player.y);
        onResult(`Reeled in ${prize.label}!`);
        this.fishing.active = false;
        this.fishing.biteReady = false;
        return 'caught';
      } else {
        this.fishing.active = false;
        onResult('Line reeled in too early.');
        return 'missed';
      }
    }

    // Look for water within 6 tiles in front of player (or allow shore casting near surface pond)
    let wx = player.centerX + player.facing * 52;
    let wy = player.centerY + 8;
    let foundWater = false;
    for (let dx = -4; dx <= 6; dx++) {
      const tx = Math.floor(player.centerX / TILE_SIZE) + dx * player.facing;
      for (let dy = -3; dy <= 5; dy++) {
        const ty = Math.floor(player.centerY / TILE_SIZE) + dy;
        if (world.getTile(tx, ty) === TILE_ID.WATER) {
          wx = tx * TILE_SIZE + 8;
          wy = ty * TILE_SIZE + 4;
          foundWater = true;
          break;
        }
      }
      if (foundWater) break;
    }

    if (!foundWater) {
      onResult('Move closer to a water pool to fish!');
      return 'no_water';
    }

    this.fishing = {
      active: true,
      bobberX: wx,
      bobberY: wy,
      timer: 1.8 + Math.random() * 2.2,
      biteReady: false,
    };
    onResult('Bobber cast — click again when it splashes!');
    return 'cast';
  }

  triggerEvent(kind: WorldEventKind, duration = 35): void {
    this.activeEvent = kind;
    this.eventTimer = kind === 'none' ? 0 : duration;
    this.eventDropTimer = 1.6;
  }

  update(
    dt: number,
    player: Player,
    biome: BiomeId,
    viewW: number,
    viewH: number,
    drops: ItemDropManager
  ): void {
    // 1. Crop growth (mature in ~35s so players see it clearly)
    for (const c of this.crops) {
      if (c.growth < 1) {
        c.growth = Math.min(1, c.growth + dt / 35);
      }
    }

    // 2. Fishing timer
    if (this.fishing.active) {
      this.fishing.timer -= dt;
      if (this.fishing.timer <= 0 && !this.fishing.biteReady) {
        this.fishing.biteReady = true;
        this.fishing.timer = 2.6;
      } else if (this.fishing.timer <= 0 && this.fishing.biteReady) {
        this.fishing.biteReady = false;
        this.fishing.timer = 2.2;
      }
    }

    // 3. Dynamic world events
    if (this.activeEvent !== 'none') {
      this.eventTimer -= dt;
      this.eventDropTimer -= dt;
      if (this.eventDropTimer <= 0) {
        this.eventDropTimer = 2.2;
        if (this.activeEvent === 'meteor_shower') {
          const rx = player.centerX + (Math.random() - 0.5) * 280;
          const item = Math.random() < 0.35 ? 'gold_ore' : Math.random() < 0.65 ? 'iron_ore' : 'crystal_shard';
          drops.spawn(item, 1, rx, player.y - 160);
        } else if (this.activeEvent === 'treasure_breeze') {
          const rx = player.centerX + (Math.random() - 0.5) * 220;
          drops.spawn('coin', 5 + Math.floor(Math.random() * 8), rx, player.y - 90);
        }
      }
      if (this.eventTimer <= 0) {
        this.activeEvent = 'none';
      }
    }

    // 4. Biome-driven weather particles (rain in Forest, snow in Snow biome)
    if (!this.weatherEnabled || biome === 'desert') {
      this.weather.length = 0;
      return;
    }
    const targetKind = biome === 'snow' ? 'snow' : 'rain';
    while (this.weather.length < 48) {
      this.weather.push({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        speed: targetKind === 'snow' ? 32 + Math.random() * 28 : 260 + Math.random() * 120,
        kind: targetKind,
      });
    }
    for (const d of this.weather) {
      d.kind = targetKind;
      d.y += d.speed * dt;
      d.x += (targetKind === 'snow' ? Math.sin(d.y * 0.04) * 18 : -48) * dt;
      if (d.y > viewH + 10) {
        d.y = -10;
        d.x = Math.random() * (viewW + 60);
      }
      if (d.x < -10) d.x = viewW + 10;
    }
  }
}
