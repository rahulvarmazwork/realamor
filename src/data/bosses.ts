/**
 * Master boss data table (3 multi-phase bosses).
 * Each boss defines exact pixel dimensions, palettes, summon item/recipe,
 * phase thresholds, and guaranteed unique drops.
 */

export type BossId = 'verdant_warden' | 'crystal_colossus' | 'ashen_wyrm';

export interface BossDrop {
  itemId: string;
  min: number;
  max: number;
}

export interface BossDef {
  id: BossId;
  name: string;
  title: string;
  width: number;
  height: number;
  hp: number;
  defense: number;
  summonItemId: string;
  summonRecipeText: string;
  habitatText: string;
  palette: {
    main: string;
    dark: string;
    accent: string;
    secondary: string;
    eyes: string;
    core: string;
  };
  /** Number of body segments for worm-style bosses. */
  segmentCount?: number;
  segmentSize?: number;
  drops: BossDrop[];
}

export const BOSSES: Record<BossId, BossDef> = {
  verdant_warden: {
    id: 'verdant_warden',
    name: 'Verdant Warden',
    title: 'Ancient Guardian',
    width: 48,
    height: 64,
    hp: 900,
    defense: 6,
    summonItemId: 'acorn_idol',
    summonRecipeText: 'Planks x10, Gel x5, Copper Bar x3',
    habitatText: 'Meadow',
    palette: {
      main: '#6B4423',
      dark: '#4A2E18',
      accent: '#3E8E3E',
      secondary: '#7CCB4A',
      eyes: '#FFE066',
      core: '#9BFF6A',
    },
    drops: [
      { itemId: 'warden_heartwood', min: 3, max: 5 },
      { itemId: 'living_staff', min: 1, max: 1 },
      { itemId: 'ironwood_armor', min: 1, max: 1 },
      { itemId: 'coin', min: 100, max: 200 },
    ],
  },
  crystal_colossus: {
    id: 'crystal_colossus',
    name: 'Crystal Colossus',
    title: 'Subterranean Titan',
    width: 64,
    height: 80,
    hp: 1800,
    defense: 12,
    summonItemId: 'resonant_shard',
    summonRecipeText: 'Crystal Shard x5, Iron Bar x4',
    habitatText: 'Crystal Hollows',
    palette: {
      main: '#5B6070',
      dark: '#3F4452',
      accent: '#7AE0F5',
      secondary: '#D9F8FF',
      eyes: '#7AE0F5',
      core: '#FF5FA8',
    },
    drops: [
      { itemId: 'colossus_core', min: 1, max: 1 },
      { itemId: 'prismatic_pickaxe', min: 1, max: 1 },
      { itemId: 'crystal_armor', min: 1, max: 1 },
      { itemId: 'coin', min: 160, max: 280 },
    ],
  },
  ashen_wyrm: {
    id: 'ashen_wyrm',
    name: 'Ashen Wyrm',
    title: 'Emberdeep Serpent',
    width: 24,
    height: 24,
    hp: 3000,
    defense: 15,
    summonItemId: 'ember_heart',
    summonRecipeText: 'Magma Rock x10, Obsidian x5, Gold Bar x4',
    habitatText: 'Emberdeep',
    palette: {
      main: '#3A2A2A',
      dark: '#221818',
      accent: '#FF6A1A',
      secondary: '#FFD23C',
      eyes: '#FFD23C',
      core: '#FF6A1A',
    },
    segmentCount: 14,
    segmentSize: 16,
    drops: [
      { itemId: 'wyrmscale_armor', min: 1, max: 1 },
      { itemId: 'magma_blade', min: 1, max: 1 },
      { itemId: 'obsidian_wings', min: 1, max: 1 },
      { itemId: 'coin', min: 250, max: 400 },
    ],
  },
};

export const BOSS_LIST: readonly BossDef[] = Object.values(BOSSES);
