/**
 * Master enemy data table (15 hostile creatures + boss minion).
 * Sizes are in pixels at 16px/tile. All stats, palettes, AI behaviors,
 * spawn rules, and drops are strictly data-driven.
 */

import type { BiomeId } from './biomes';

export type EnemyAI =
  | 'hop'
  | 'walk_step'
  | 'fly_swoop'
  | 'ranged_archer'
  | 'circle_dash'
  | 'heavy_walk'
  | 'hop_slow'
  | 'wolf_lunge'
  | 'wasp_dive'
  | 'ambush_rooted'
  | 'curl_beetle'
  | 'hop_fire'
  | 'imp_blink'
  | 'harpy_gust'
  | 'crab_scuttle'
  | 'minion_plant';

export type DepthBand = 'sky' | 'surface' | 'underground' | 'hollows' | 'emberdeep' | 'shore' | 'any';
export type SpawnTime = 'day' | 'night' | 'any';

export interface EnemyDrop {
  itemId: string;
  min: number;
  max: number;
  chance: number;
}

export interface EnemyPalette {
  main: string;
  shade: string;
  accent?: string;
  eyes?: string;
  extra?: string;
}

export interface EnemyDef {
  id: string;
  numId: number;
  name: string;
  width: number;
  height: number;
  palette: EnemyPalette;
  hp: number;
  damage: number;
  defense: number;
  speed: number;
  ai: EnemyAI;
  isRanged?: boolean;
  projectileType?: 'arrow' | 'fireball' | 'wind_gust';
  attackCooldown: number;
  fireImmune?: boolean;
  spawnBiomes: BiomeId[];
  depthBand: DepthBand;
  timeOfDay: SpawnTime;
  spawnWeight: number;
  packSize?: [number, number];
  drops: EnemyDrop[];
  /** Optional habitat label matching game lore. */
  habitat: string;
}

export const ENEMIES: Record<string, EnemyDef> = {
  gloop: {
    id: 'gloop',
    numId: 1,
    name: 'Gloop',
    width: 20,
    height: 14,
    palette: { main: '#6FCF4A', shade: '#3E9A2E', accent: '#A8F07A', eyes: '#1B1420' },
    hp: 24,
    damage: 6,
    defense: 0,
    speed: 80,
    ai: 'hop',
    attackCooldown: 1.2,
    spawnBiomes: ['forest'],
    depthBand: 'surface',
    timeOfDay: 'any',
    spawnWeight: 16,
    drops: [
      { itemId: 'gel', min: 1, max: 3, chance: 1.0 },
      { itemId: 'coin', min: 1, max: 2, chance: 0.1 },
    ],
    habitat: 'Meadow',
  },
  shambler: {
    id: 'shambler',
    numId: 2,
    name: 'Shambler',
    width: 16,
    height: 32,
    palette: { main: '#7FA37A', shade: '#5A4A7A', accent: '#3B3B4F', eyes: '#D83A3A' },
    hp: 40,
    damage: 10,
    defense: 2,
    speed: 50,
    ai: 'walk_step',
    attackCooldown: 0.8,
    spawnBiomes: ['forest', 'desert', 'snow'],
    depthBand: 'surface',
    timeOfDay: 'night',
    spawnWeight: 15,
    drops: [
      { itemId: 'rotten_cloth', min: 1, max: 2, chance: 0.85 },
      { itemId: 'tattered_hood', min: 1, max: 1, chance: 0.03 },
    ],
    habitat: 'Surface',
  },
  grimbat: {
    id: 'grimbat',
    numId: 3,
    name: 'Grimbat',
    width: 14,
    height: 10,
    palette: { main: '#5B3F8C', shade: '#3C2A5E', eyes: '#F5E050' },
    hp: 14,
    damage: 5,
    defense: 0,
    speed: 96,
    ai: 'fly_swoop',
    attackCooldown: 1.3,
    spawnBiomes: ['forest', 'desert', 'snow'],
    depthBand: 'any',
    timeOfDay: 'any', // surface at night, caves any time (enforced by spawn rules)
    spawnWeight: 14,
    drops: [{ itemId: 'bat_wing', min: 1, max: 1, chance: 0.3 }],
    habitat: 'Caves & Night Surface',
  },
  rattler: {
    id: 'rattler',
    numId: 4,
    name: 'Rattler',
    width: 16,
    height: 32,
    palette: { main: '#E8E2CF', shade: '#B8B09A', eyes: '#1B1420', extra: '#7A4B2A' },
    hp: 55,
    damage: 12,
    defense: 2,
    speed: 58,
    ai: 'ranged_archer',
    isRanged: true,
    projectileType: 'arrow',
    attackCooldown: 1.8,
    spawnBiomes: ['forest', 'desert', 'snow'],
    depthBand: 'underground',
    timeOfDay: 'any',
    spawnWeight: 12,
    drops: [
      { itemId: 'bone', min: 1, max: 3, chance: 0.9 },
      { itemId: 'bone_bow', min: 1, max: 1, chance: 0.04 },
    ],
    habitat: 'Underground',
  },
  sand_skitter: {
    id: 'sand_skitter',
    numId: 5,
    name: 'Sand Skitter',
    width: 22,
    height: 12,
    palette: { main: '#D9A441', shade: '#8A5A1E', accent: '#B03030', eyes: '#1B1420' },
    hp: 35,
    damage: 9,
    defense: 3,
    speed: 78,
    ai: 'circle_dash',
    attackCooldown: 1.7,
    spawnBiomes: ['desert'],
    depthBand: 'surface',
    timeOfDay: 'day',
    spawnWeight: 14,
    drops: [
      { itemId: 'chitin', min: 1, max: 2, chance: 0.8 },
      { itemId: 'venom_gland', min: 1, max: 1, chance: 0.08 },
    ],
    habitat: 'Dunes',
  },
  dustwrapped: {
    id: 'dustwrapped',
    numId: 6,
    name: 'Dustwrapped',
    width: 16,
    height: 32,
    palette: { main: '#E6D9B8', shade: '#BFAF86', eyes: '#FF9A3C' },
    hp: 70,
    damage: 14,
    defense: 4,
    speed: 35,
    ai: 'heavy_walk',
    attackCooldown: 1.9,
    spawnBiomes: ['desert'],
    depthBand: 'surface',
    timeOfDay: 'night',
    spawnWeight: 10,
    drops: [
      { itemId: 'ancient_wrap', min: 1, max: 2, chance: 0.85 },
      { itemId: 'sun_amulet', min: 1, max: 1, chance: 0.02 },
    ],
    habitat: 'Dunes & Ruins',
  },
  rimeblob: {
    id: 'rimeblob',
    numId: 7,
    name: 'Rimeblob',
    width: 20,
    height: 14,
    palette: { main: '#8FD8F5', shade: '#4FA8D0', accent: '#D9F4FF', eyes: '#1B1420' },
    hp: 36,
    damage: 8,
    defense: 0,
    speed: 76,
    ai: 'hop_slow',
    attackCooldown: 1.25,
    spawnBiomes: ['snow'],
    depthBand: 'surface',
    timeOfDay: 'any',
    spawnWeight: 14,
    drops: [
      { itemId: 'gel', min: 1, max: 2, chance: 0.85 },
      { itemId: 'ice_block', min: 1, max: 2, chance: 0.2 },
    ],
    habitat: 'Tundra',
  },
  frostfang: {
    id: 'frostfang',
    numId: 8,
    name: 'Frostfang',
    width: 26,
    height: 16,
    palette: { main: '#DCE6EE', shade: '#A9B8C6', eyes: '#3AA0FF' },
    hp: 60,
    damage: 13,
    defense: 2,
    speed: 102,
    ai: 'wolf_lunge',
    attackCooldown: 2.0,
    spawnBiomes: ['snow'],
    depthBand: 'surface',
    timeOfDay: 'any',
    spawnWeight: 10,
    packSize: [2, 2],
    drops: [
      { itemId: 'hide', min: 1, max: 2, chance: 0.85 },
      { itemId: 'fang', min: 1, max: 1, chance: 0.15 },
    ],
    habitat: 'Tundra',
  },
  stingwing: {
    id: 'stingwing',
    numId: 9,
    name: 'Stingwing',
    width: 16,
    height: 12,
    palette: { main: '#F2C230', shade: '#1B1420', accent: '#CFE9F5', eyes: '#1B1420' },
    hp: 28,
    damage: 10,
    defense: 0,
    speed: 112,
    ai: 'wasp_dive',
    attackCooldown: 1.6,
    spawnBiomes: ['forest'],
    depthBand: 'surface',
    timeOfDay: 'day',
    spawnWeight: 7,
    drops: [{ itemId: 'stinger', min: 1, max: 1, chance: 0.2 }],
    habitat: 'Jungle',
  },
  vine_lurker: {
    id: 'vine_lurker',
    numId: 10,
    name: 'Vine Lurker',
    width: 16,
    height: 32,
    palette: { main: '#2E7D32', shade: '#1E5221', accent: '#D8325A', extra: '#F4F8FF' },
    hp: 65,
    damage: 15,
    defense: 3,
    speed: 0,
    ai: 'ambush_rooted',
    attackCooldown: 1.35,
    spawnBiomes: ['forest'],
    depthBand: 'underground',
    timeOfDay: 'any',
    spawnWeight: 8,
    drops: [
      { itemId: 'vine_rope', min: 1, max: 2, chance: 0.8 },
      { itemId: 'life_fruit', min: 1, max: 1, chance: 0.03 },
    ],
    habitat: 'Jungle Underground',
  },
  geode_crawler: {
    id: 'geode_crawler',
    numId: 11,
    name: 'Geode Crawler',
    width: 20,
    height: 12,
    palette: { main: '#6A6F7A', shade: '#3A3F4A', accent: '#7AE0F5', eyes: '#1B1420' },
    hp: 50,
    damage: 11,
    defense: 8,
    speed: 42,
    ai: 'curl_beetle',
    attackCooldown: 1.4,
    spawnBiomes: ['forest', 'desert', 'snow'],
    depthBand: 'hollows',
    timeOfDay: 'any',
    spawnWeight: 12,
    drops: [{ itemId: 'crystal_shard', min: 1, max: 2, chance: 0.25 }],
    habitat: 'Crystal Hollows',
  },
  cinderblob: {
    id: 'cinderblob',
    numId: 12,
    name: 'Cinderblob',
    width: 22,
    height: 16,
    palette: { main: '#FF6A1A', shade: '#5A1F12', accent: '#FFD23C', eyes: '#1B1420' },
    hp: 80,
    damage: 18,
    defense: 4,
    speed: 74,
    ai: 'hop_fire',
    attackCooldown: 1.3,
    fireImmune: true,
    spawnBiomes: ['forest', 'desert', 'snow'],
    depthBand: 'emberdeep',
    timeOfDay: 'any',
    spawnWeight: 12,
    drops: [
      { itemId: 'magma_rock', min: 1, max: 2, chance: 0.8 },
      { itemId: 'fire_gel', min: 1, max: 2, chance: 0.7 },
    ],
    habitat: 'Emberdeep',
  },
  ember_imp: {
    id: 'ember_imp',
    numId: 13,
    name: 'Ember Imp',
    width: 14,
    height: 16,
    palette: { main: '#C23B22', shade: '#7A1F1F', accent: '#2A1F3D', eyes: '#FFD23C' },
    hp: 60,
    damage: 16,
    defense: 0,
    speed: 92,
    ai: 'imp_blink',
    isRanged: true,
    projectileType: 'fireball',
    attackCooldown: 2.0,
    fireImmune: true,
    spawnBiomes: ['forest', 'desert', 'snow'],
    depthBand: 'emberdeep',
    timeOfDay: 'any',
    spawnWeight: 10,
    drops: [
      { itemId: 'imp_horn', min: 1, max: 1, chance: 0.8 },
      { itemId: 'fire_staff', min: 1, max: 1, chance: 0.03 },
    ],
    habitat: 'Emberdeep',
  },
  gale_harpy: {
    id: 'gale_harpy',
    numId: 14,
    name: 'Gale Harpy',
    width: 22,
    height: 20,
    palette: { main: '#6FB8E8', shade: '#DCEFFA', accent: '#E0A030', extra: '#F1C27D', eyes: '#1B1420' },
    hp: 45,
    damage: 12,
    defense: 1,
    speed: 118,
    ai: 'harpy_gust',
    isRanged: true,
    projectileType: 'wind_gust',
    attackCooldown: 2.1,
    spawnBiomes: ['forest', 'desert', 'snow'],
    depthBand: 'sky',
    timeOfDay: 'any',
    spawnWeight: 11,
    drops: [
      { itemId: 'sky_feather', min: 1, max: 2, chance: 0.8 },
      { itemId: 'wind_charm', min: 1, max: 1, chance: 0.04 },
    ],
    habitat: 'Sky Islands',
  },
  snapclaw: {
    id: 'snapclaw',
    numId: 15,
    name: 'Snapclaw',
    width: 16,
    height: 10,
    palette: { main: '#E0553A', shade: '#9E311E', accent: '#FF8A5C', eyes: '#1B1420' },
    hp: 30,
    damage: 8,
    defense: 3,
    speed: 68,
    ai: 'crab_scuttle',
    attackCooldown: 1.0,
    spawnBiomes: ['desert', 'forest'],
    depthBand: 'shore',
    timeOfDay: 'any',
    spawnWeight: 9,
    drops: [{ itemId: 'crab_meat', min: 1, max: 1, chance: 0.9 }],
    habitat: 'Shoreline',
  },
  // Boss minion spawned by Verdant Warden Phase 2
  thornling: {
    id: 'thornling',
    numId: 16,
    name: 'Thornling',
    width: 14,
    height: 18,
    palette: { main: '#4A8C38', shade: '#2D5921', accent: '#9BFF6A', eyes: '#FFE066' },
    hp: 38,
    damage: 9,
    defense: 1,
    speed: 74,
    ai: 'hop',
    attackCooldown: 1.0,
    spawnBiomes: [],
    depthBand: 'any',
    timeOfDay: 'any',
    spawnWeight: 0,
    drops: [{ itemId: 'wood_log', min: 1, max: 2, chance: 0.5 }],
    habitat: 'Verdant Warden Minion',
  },
};

export const ENEMY_LIST: readonly EnemyDef[] = Object.values(ENEMIES);

export function getEnemyDef(id: string): EnemyDef | undefined {
  return ENEMIES[id];
}
