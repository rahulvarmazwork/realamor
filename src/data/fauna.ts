/**
 * Passive fauna data tables: 9 bird species and 12 animal/critter species.
 * Sizes are in pixels at 16px/tile. Palettes, light emission, chirp pitches,
 * habitats, active times, and drops are all defined here.
 */

import type { BiomeId } from './biomes';

export type BirdHabitat = 'meadow' | 'dunes' | 'tundra' | 'jungle' | 'skyreach' | 'shore' | 'emberdeep' | 'any_surface';

export interface BirdDef {
  id: string;
  name: string;
  width: number;
  height: number;
  body: string;
  wing: string;
  belly?: string;
  crest?: string;
  beak: string;
  eye: string;
  tail?: string;
  spawnBiomes: BiomeId[];
  habitat: BirdHabitat;
  timeOfDay: 'day' | 'night' | 'any';
  flockRange: [number, number];
  /** Never lands (e.g. Windkite circles high). */
  alwaysFlying?: boolean;
  /** Stays awake at night (Night Raven). */
  nocturnal?: boolean;
  /** Light emitted (0..15). */
  lightEmit?: number;
  /** Base chirp frequency in Hz for Web Audio synthesis. */
  chirpHz: number;
  /** Optional rough squawk timbre for Jade Parrot / Night Raven. */
  squawk?: boolean;
}

export const BIRDS: Record<string, BirdDef> = {
  meadowlark: {
    id: 'meadowlark',
    name: 'Meadowlark',
    width: 8,
    height: 6,
    body: '#8A5A33',
    wing: '#6E4524',
    belly: '#E8D3A8',
    beak: '#F2A53A',
    eye: '#1B1420',
    spawnBiomes: ['forest'],
    habitat: 'meadow',
    timeOfDay: 'day',
    flockRange: [1, 4],
    chirpHz: 1180,
  },
  azure_jay: {
    id: 'azure_jay',
    name: 'Azure Jay',
    width: 8,
    height: 7,
    body: '#3A7BD5',
    wing: '#1F4A9A',
    crest: '#6FB0F0',
    belly: '#F4F8FF',
    beak: '#2E3440',
    eye: '#1B1420',
    spawnBiomes: ['forest'],
    habitat: 'skyreach',
    timeOfDay: 'day',
    flockRange: [1, 3],
    chirpHz: 1320,
  },
  sunbeak: {
    id: 'sunbeak',
    name: 'Sunbeak',
    width: 8,
    height: 6,
    body: '#F2C230',
    wing: '#C98A1A',
    beak: '#E0702A',
    eye: '#1B1420',
    spawnBiomes: ['desert'],
    habitat: 'dunes',
    timeOfDay: 'day',
    flockRange: [1, 3],
    chirpHz: 1460,
  },
  snowdove: {
    id: 'snowdove',
    name: 'Snowdove',
    width: 8,
    height: 6,
    body: '#F4F8FB',
    wing: '#B9CFE0',
    beak: '#E58A3A',
    eye: '#1B1420',
    spawnBiomes: ['snow'],
    habitat: 'tundra',
    timeOfDay: 'day',
    flockRange: [1, 4],
    chirpHz: 940,
  },
  jade_parrot: {
    id: 'jade_parrot',
    name: 'Jade Parrot',
    width: 10,
    height: 8,
    body: '#2EB85C',
    wing: '#3A7BD5',
    crest: '#D8325A',
    beak: '#F2C230',
    eye: '#1B1420',
    spawnBiomes: ['forest'],
    habitat: 'jungle',
    timeOfDay: 'day',
    flockRange: [1, 2],
    chirpHz: 780,
    squawk: true,
  },
  night_raven: {
    id: 'night_raven',
    name: 'Night Raven',
    width: 10,
    height: 7,
    body: '#1F1B2E',
    wing: '#141120',
    beak: '#3B364F',
    eye: '#FF4D4D',
    spawnBiomes: ['forest', 'desert', 'snow'],
    habitat: 'any_surface',
    timeOfDay: 'night',
    flockRange: [1, 2],
    nocturnal: true,
    chirpHz: 420,
    squawk: true,
  },
  sky_gull: {
    id: 'sky_gull',
    name: 'Sky Gull',
    width: 10,
    height: 6,
    body: '#F7F7F7',
    wing: '#5C6370',
    beak: '#F2C230',
    eye: '#1B1420',
    spawnBiomes: ['forest', 'desert'],
    habitat: 'shore',
    timeOfDay: 'day',
    flockRange: [1, 3],
    chirpHz: 1020,
  },
  ember_finch: {
    id: 'ember_finch',
    name: 'Ember Finch',
    width: 7,
    height: 6,
    body: '#FF8A2A',
    wing: '#D9531E',
    tail: '#FFD23C',
    beak: '#FFD23C',
    eye: '#1B1420',
    spawnBiomes: ['forest', 'desert', 'snow'],
    habitat: 'emberdeep',
    timeOfDay: 'any',
    flockRange: [1, 3],
    lightEmit: 4,
    chirpHz: 1620,
  },
  windkite: {
    id: 'windkite',
    name: 'Windkite',
    width: 16,
    height: 10,
    body: '#9A6B3E',
    wing: '#7A522C',
    crest: '#F2F2F2',
    tail: '#C95A2A',
    beak: '#F2C230',
    eye: '#1B1420',
    spawnBiomes: ['forest', 'desert', 'snow'],
    habitat: 'skyreach',
    timeOfDay: 'day',
    flockRange: [1, 2],
    alwaysFlying: true,
    chirpHz: 1520,
  },
};

export type AnimalBehavior = 'hop' | 'wander' | 'waddle' | 'flutter' | 'glow_float' | 'swim';

export interface AnimalDef {
  id: string;
  name: string;
  width: number;
  height: number;
  body: string;
  shade: string;
  accent?: string;
  extra?: string;
  randomColors?: string[];
  hp: number;
  speed: number;
  behavior: AnimalBehavior;
  spawnBiomes: BiomeId[];
  depthBand: 'surface' | 'underground' | 'water';
  timeOfDay: 'day' | 'dusk' | 'any';
  lightEmit?: number;
  drops: Array<{ itemId: string; min: number; max: number; chance: number }>;
}

export const ANIMALS: Record<string, AnimalDef> = {
  bunny: {
    id: 'bunny',
    name: 'Bunny',
    width: 10,
    height: 8,
    body: '#CDBBA5',
    shade: '#A3907B',
    accent: '#F4F8FF',
    hp: 10,
    speed: 92,
    behavior: 'hop',
    spawnBiomes: ['forest'],
    depthBand: 'surface',
    timeOfDay: 'day',
    drops: [
      { itemId: 'meat', min: 1, max: 1, chance: 0.7 },
      { itemId: 'hide', min: 1, max: 1, chance: 0.5 },
    ],
  },
  deer: {
    id: 'deer',
    name: 'Deer',
    width: 24,
    height: 20,
    body: '#A5723A',
    shade: '#7D5327',
    accent: '#E8D3A8',
    extra: '#6B4423',
    hp: 26,
    speed: 118,
    behavior: 'wander',
    spawnBiomes: ['forest'],
    depthBand: 'surface',
    timeOfDay: 'day',
    drops: [
      { itemId: 'meat', min: 2, max: 3, chance: 0.9 },
      { itemId: 'hide', min: 1, max: 2, chance: 0.85 },
    ],
  },
  fox: {
    id: 'fox',
    name: 'Fox',
    width: 20,
    height: 12,
    body: '#E0702A',
    shade: '#A84E19',
    accent: '#F4F8FF',
    hp: 18,
    speed: 124,
    behavior: 'wander',
    spawnBiomes: ['forest'],
    depthBand: 'surface',
    timeOfDay: 'any',
    drops: [
      { itemId: 'meat', min: 1, max: 1, chance: 0.7 },
      { itemId: 'hide', min: 1, max: 1, chance: 0.8 },
    ],
  },
  arctic_hare: {
    id: 'arctic_hare',
    name: 'Arctic Hare',
    width: 10,
    height: 8,
    body: '#F4F8FB',
    shade: '#C2D0DC',
    accent: '#FFFFFF',
    hp: 10,
    speed: 98,
    behavior: 'hop',
    spawnBiomes: ['snow'],
    depthBand: 'surface',
    timeOfDay: 'any',
    drops: [
      { itemId: 'meat', min: 1, max: 1, chance: 0.7 },
      { itemId: 'hide', min: 1, max: 1, chance: 0.5 },
    ],
  },
  penguin: {
    id: 'penguin',
    name: 'Penguin',
    width: 10,
    height: 16,
    body: '#1B1420',
    shade: '#2F2B38',
    accent: '#F4F8FF',
    extra: '#F2A53A',
    hp: 14,
    speed: 62,
    behavior: 'waddle',
    spawnBiomes: ['snow'],
    depthBand: 'surface',
    timeOfDay: 'any',
    drops: [
      { itemId: 'meat', min: 1, max: 1, chance: 0.6 },
      { itemId: 'feather', min: 1, max: 2, chance: 0.75 },
    ],
  },
  desert_lizard: {
    id: 'desert_lizard',
    name: 'Desert Lizard',
    width: 12,
    height: 5,
    body: '#C8A04A',
    shade: '#967430',
    hp: 8,
    speed: 108,
    behavior: 'wander',
    spawnBiomes: ['desert'],
    depthBand: 'surface',
    timeOfDay: 'day',
    drops: [{ itemId: 'meat', min: 1, max: 1, chance: 0.5 }],
  },
  frog: {
    id: 'frog',
    name: 'Frog',
    width: 8,
    height: 6,
    body: '#4FB84F',
    shade: '#2F7D2F',
    hp: 6,
    speed: 84,
    behavior: 'hop',
    spawnBiomes: ['forest'],
    depthBand: 'surface',
    timeOfDay: 'any',
    drops: [{ itemId: 'meat', min: 1, max: 1, chance: 0.5 }],
  },
  butterfly: {
    id: 'butterfly',
    name: 'Butterfly',
    width: 6,
    height: 6,
    body: '#FF8AD8',
    shade: '#1B1420',
    randomColors: ['#FF8AD8', '#FFE066', '#6FB0F0'],
    hp: 4,
    speed: 44,
    behavior: 'flutter',
    spawnBiomes: ['forest'],
    depthBand: 'surface',
    timeOfDay: 'day',
    drops: [{ itemId: 'feather', min: 1, max: 1, chance: 0.35 }],
  },
  firefly: {
    id: 'firefly',
    name: 'Firefly',
    width: 2,
    height: 2,
    body: '#D8FF5A',
    shade: '#86A825',
    hp: 2,
    speed: 28,
    behavior: 'glow_float',
    spawnBiomes: ['forest'],
    depthBand: 'surface',
    timeOfDay: 'dusk',
    lightEmit: 2,
    drops: [],
  },
  cave_moth: {
    id: 'cave_moth',
    name: 'Cave Moth',
    width: 8,
    height: 6,
    body: '#BFA8FF',
    shade: '#7962B8',
    hp: 5,
    speed: 46,
    behavior: 'glow_float',
    spawnBiomes: ['forest', 'desert', 'snow'],
    depthBand: 'underground',
    timeOfDay: 'any',
    lightEmit: 3,
    drops: [{ itemId: 'feather', min: 1, max: 1, chance: 0.4 }],
  },
  silverscale: {
    id: 'silverscale',
    name: 'Silverscale',
    width: 8,
    height: 4,
    body: '#B8C4CE',
    shade: '#7F8D99',
    hp: 6,
    speed: 52,
    behavior: 'swim',
    spawnBiomes: ['forest', 'desert', 'snow'],
    depthBand: 'water',
    timeOfDay: 'any',
    drops: [{ itemId: 'meat', min: 1, max: 1, chance: 0.8 }],
  },
  goldfin: {
    id: 'goldfin',
    name: 'Goldfin',
    width: 8,
    height: 4,
    body: '#F2A530',
    shade: '#BA7816',
    hp: 6,
    speed: 56,
    behavior: 'swim',
    spawnBiomes: ['forest', 'desert', 'snow'],
    depthBand: 'water',
    timeOfDay: 'any',
    drops: [{ itemId: 'meat', min: 1, max: 1, chance: 0.8 }],
  },
};

export const BIRD_LIST: readonly BirdDef[] = Object.values(BIRDS);
export const ANIMAL_LIST: readonly AnimalDef[] = Object.values(ANIMALS);
