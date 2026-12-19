/**
 * Friendly village NPCs (Blacksmith & Herbalist) with peaceful wandering,
 * dialogue greetings, and coin-based Buy/Sell shop inventories.
 */

import { TILE_SIZE, type World } from '../world/chunks';

export interface ShopItem {
  itemId: string;
  price: number;
}

export interface NpcEntity {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  vx: number;
  facing: 1 | -1;
  homeX: number;
  wanderTimer: number;
  coatColor: string;
  hairColor: string;
  lines: string[];
  shop: ShopItem[];
}

export class NpcManager {
  npcs: NpcEntity[] = [];

  spawnCampNpcs(world: World): void {
    const baseTx = world.spawnTileX;
    const smithTx = baseTx - 5;
    const herbTx = baseTx - 9;

    const smithY = world.surfaceY[smithTx] * TILE_SIZE - 26;
    const herbY = world.surfaceY[herbTx] * TILE_SIZE - 26;

    this.npcs = [
      {
        id: 'blacksmith',
        name: 'Bram',
        role: 'Blacksmith',
        x: smithTx * TILE_SIZE,
        y: smithY,
        vx: 0,
        facing: 1,
        homeX: smithTx * TILE_SIZE,
        wanderTimer: 2,
        coatColor: '#7c2d12',
        hairColor: '#3f2e21',
        lines: [
          'Fine ore in these hills. Keep your pickaxe sharp!',
          'Need a fresh blade or boss relic? Take a look at my bench.',
          'Press E anytime to craft stations and armor.',
        ],
        shop: [
          { itemId: 'copper_pickaxe', price: 25 },
          { itemId: 'iron_pickaxe', price: 50 },
          { itemId: 'bone_bow', price: 40 },
          { itemId: 'fire_staff', price: 75 },
          { itemId: 'torch', price: 2 },
        ],
      },
      {
        id: 'herbalist',
        name: 'Mira',
        role: 'Herbalist',
        x: herbTx * TILE_SIZE,
        y: herbY,
        vx: 0,
        facing: 1,
        homeX: herbTx * TILE_SIZE,
        wanderTimer: 3,
        coatColor: '#166534',
        hairColor: '#8c5a2b',
        lines: [
          'Plant Life Seeds in grass or dirt — they grow into healing fruit!',
          'Cast an Angler Rod into any water pool to reel in silver fish.',
          'Catch a meadow bird with your Net for a loyal flying companion.',
        ],
        shop: [
          { itemId: 'herb_seeds', price: 5 },
          { itemId: 'fishing_rod', price: 20 },
          { itemId: 'healing_potion', price: 12 },
          { itemId: 'living_staff', price: 65 },
          { itemId: 'wind_charm', price: 45 },
          { itemId: 'life_crystal', price: 55 },
          { itemId: 'mana_crystal', price: 35 },
        ],
      },
      {
        id: 'stylist',
        name: 'Lyra',
        role: 'Stylist',
        x: (baseTx + 5) * TILE_SIZE,
        y: world.surfaceY[baseTx + 5] * TILE_SIZE - 26,
        vx: 0,
        facing: -1,
        homeX: (baseTx + 5) * TILE_SIZE,
        wanderTimer: 2.6,
        coatColor: '#7e22ce',
        hairColor: '#f472b6',
        lines: [
          'Ready for a fresh hairstyle, dye, or vanity costume?',
          'Vanity outfits change your look without changing combat stats!',
        ],
        shop: [],
      },
    ];
  }

  getNearestNpc(px: number, py: number, maxDist = 52): NpcEntity | null {
    let best: NpcEntity | null = null;
    let bestD = maxDist;
    for (const npc of this.npcs) {
      const d = Math.hypot(px - (npc.x + 6), py - (npc.y + 13));
      if (d < bestD) {
        bestD = d;
        best = npc;
      }
    }
    return best;
  }

  update(dt: number, world: World): void {
    for (const npc of this.npcs) {
      npc.wanderTimer -= dt;
      if (npc.wanderTimer <= 0) {
        npc.wanderTimer = 2.0 + Math.random() * 2.5;
        const r = Math.random();
        if (r < 0.45) {
          npc.vx = 0;
        } else {
          const dir = npc.x > npc.homeX + 36 ? -1 : npc.x < npc.homeX - 36 ? 1 : Math.random() < 0.5 ? -1 : 1;
          npc.facing = dir as 1 | -1;
          npc.vx = dir * 24;
        }
      }
      npc.x += npc.vx * dt;
      const tx = Math.max(2, Math.min(world.width - 3, Math.floor((npc.x + 6) / TILE_SIZE)));
      const sy = world.surfaceY[tx] * TILE_SIZE - 26;
      npc.y += (sy - npc.y) * Math.min(1, dt * 8);
    }
  }
}
