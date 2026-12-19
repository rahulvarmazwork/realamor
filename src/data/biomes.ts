/**
 * Biome & world layer data tables.
 * Covers all 10 major biomes (Forest, Desert, Snow, Jungle, Ocean, Glowing Mushroom,
 * Corruption, Crimson, Hallow, Underworld) plus the 5 vertical depth layers.
 */

export type BiomeId =
  | 'forest'
  | 'desert'
  | 'snow'
  | 'jungle'
  | 'ocean'
  | 'mushroom'
  | 'corruption'
  | 'crimson'
  | 'hallow'
  | 'underworld';

export type WorldLayerName = 'Space' | 'Surface' | 'Underground' | 'Caverns' | 'Underworld';

export interface BiomeDef {
  id: BiomeId;
  name: string;
  surfaceTileKey: string;
  subsurfaceTileKey: string;
  stoneTileKey: string;
  treeStyle: 'oak' | 'cactus' | 'pine' | 'jungle' | 'palm' | 'evil' | 'hallow';
  skyTop: string;
  skyBottom: string;
  farHillColor: string;
  nearHillColor: string;
  waterTint: string;
  ambientLight: number;
}

export const BIOMES: Record<BiomeId, BiomeDef> = {
  forest: {
    id: 'forest',
    name: 'Verdant Forest',
    surfaceTileKey: 'grass',
    subsurfaceTileKey: 'dirt',
    stoneTileKey: 'stone',
    treeStyle: 'oak',
    skyTop: '#2b5f9e',
    skyBottom: '#9fd0f2',
    farHillColor: '#4d738a',
    nearHillColor: '#365963',
    waterTint: '#2b82b8',
    ambientLight: 1.0,
  },
  desert: {
    id: 'desert',
    name: 'Sunbaked Dunes',
    surfaceTileKey: 'sand',
    subsurfaceTileKey: 'sand',
    stoneTileKey: 'sandstone',
    treeStyle: 'cactus',
    skyTop: '#3c77a8',
    skyBottom: '#f2d9a8',
    farHillColor: '#b38d65',
    nearHillColor: '#8d6847',
    waterTint: '#369bb5',
    ambientLight: 1.0,
  },
  snow: {
    id: 'snow',
    name: 'Frostpeak Tundra',
    surfaceTileKey: 'snow',
    subsurfaceTileKey: 'dirt',
    stoneTileKey: 'stone',
    treeStyle: 'pine',
    skyTop: '#385c87',
    skyBottom: '#cfe2f2',
    farHillColor: '#7691ab',
    nearHillColor: '#566f87',
    waterTint: '#4895c7',
    ambientLight: 1.0,
  },
  jungle: {
    id: 'jungle',
    name: 'Emerald Jungle',
    surfaceTileKey: 'jungle_grass',
    subsurfaceTileKey: 'dirt',
    stoneTileKey: 'stone',
    treeStyle: 'jungle',
    skyTop: '#25606e',
    skyBottom: '#88c999',
    farHillColor: '#2d6a4f',
    nearHillColor: '#1b4332',
    waterTint: '#2a9d8f',
    ambientLight: 0.95,
  },
  ocean: {
    id: 'ocean',
    name: 'Azure Ocean',
    surfaceTileKey: 'sand',
    subsurfaceTileKey: 'sand',
    stoneTileKey: 'sandstone',
    treeStyle: 'palm',
    skyTop: '#1d5b96',
    skyBottom: '#8ce0f5',
    farHillColor: '#3a7ca5',
    nearHillColor: '#2c699a',
    waterTint: '#0284c7',
    ambientLight: 1.0,
  },
  mushroom: {
    id: 'mushroom',
    name: 'Glowing Mushroom',
    surfaceTileKey: 'mushroom_grass',
    subsurfaceTileKey: 'dirt',
    stoneTileKey: 'deep_stone',
    treeStyle: 'oak',
    skyTop: '#0b1026',
    skyBottom: '#1e2c59',
    farHillColor: '#1e3a8a',
    nearHillColor: '#172554',
    waterTint: '#3b82f6',
    ambientLight: 0.75,
  },
  corruption: {
    id: 'corruption',
    name: 'Corruption',
    surfaceTileKey: 'corrupt_grass',
    subsurfaceTileKey: 'dirt',
    stoneTileKey: 'ebonstone',
    treeStyle: 'evil',
    skyTop: '#2d1c45',
    skyBottom: '#6b4f8c',
    farHillColor: '#4c356b',
    nearHillColor: '#32204a',
    waterTint: '#7e22ce',
    ambientLight: 0.85,
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson',
    surfaceTileKey: 'crimson_grass',
    subsurfaceTileKey: 'dirt',
    stoneTileKey: 'crimstone',
    treeStyle: 'evil',
    skyTop: '#4a1721',
    skyBottom: '#a6414b',
    farHillColor: '#7a2c35',
    nearHillColor: '#4f1b21',
    waterTint: '#b91c1c',
    ambientLight: 0.85,
  },
  hallow: {
    id: 'hallow',
    name: 'The Hallow',
    surfaceTileKey: 'hallow_grass',
    subsurfaceTileKey: 'dirt',
    stoneTileKey: 'pearlstone',
    treeStyle: 'hallow',
    skyTop: '#4d79d6',
    skyBottom: '#f7c6e6',
    farHillColor: '#a78bfa',
    nearHillColor: '#ec4899',
    waterTint: '#f472b6',
    ambientLight: 1.05,
  },
  underworld: {
    id: 'underworld',
    name: 'Underworld',
    surfaceTileKey: 'ash',
    subsurfaceTileKey: 'ash',
    stoneTileKey: 'ash',
    treeStyle: 'evil',
    skyTop: '#1f0b0e',
    skyBottom: '#591a16',
    farHillColor: '#3d1512',
    nearHillColor: '#260b0a',
    waterTint: '#ea580c',
    ambientLight: 0.65,
  },
};

export const BIOME_GUIDE: ReadonlyArray<{ id: BiomeId; label: string; color: string; summary: string }> = [
  { id: 'forest', label: 'Forest', color: '#4e9c43', summary: 'Beginner-friendly green woods & spawn.' },
  { id: 'desert', label: 'Desert', color: '#d9bc7a', summary: 'Dunes, cacti, and sandstone strata.' },
  { id: 'snow', label: 'Snow', color: '#9ed5eb', summary: 'Frost peaks, pines, and ice caves.' },
  { id: 'jungle', label: 'Jungle', color: '#16a34a', summary: 'Dense vines, rich herbs, and timber.' },
  { id: 'ocean', label: 'Ocean', color: '#0284c7', summary: 'Sandy beaches and deep water at both edges.' },
  { id: 'mushroom', label: 'Glowing Mushroom', color: '#3b82f6', summary: 'Bioluminescent blue caverns below.' },
  { id: 'corruption', label: 'Corruption', color: '#7c3aed', summary: 'Dark purple evil biome & ebonstone.' },
  { id: 'crimson', label: 'Crimson', color: '#be123c', summary: 'Blood-red terrain & crimstone.' },
  { id: 'hallow', label: 'Hallow', color: '#ec4899', summary: 'Magical pastel hills & pearlstone.' },
  { id: 'underworld', label: 'Underworld', color: '#ea580c', summary: 'Ash caverns & magma lakes at bottom.' },
];

export function getWorldLayer(tileY: number, surfaceY: number, worldHeight: number): WorldLayerName {
  if (tileY < surfaceY - 18) return 'Space';
  if (tileY <= surfaceY + 6) return 'Surface';
  if (tileY < worldHeight * 0.56) return 'Underground';
  if (tileY < worldHeight - 24) return 'Caverns';
  return 'Underworld';
}
