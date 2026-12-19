/**
 * Expanded crafting recipe database (Hand, Workbench, Furnace, Anvil).
 */

export type CraftingStation = 'hand' | 'workbench' | 'furnace' | 'anvil';

export interface RecipeIngredient {
  itemId: string;
  count: number;
}

export interface RecipeDef {
  id: string;
  outputItemId: string;
  outputCount: number;
  station: CraftingStation;
  ingredients: RecipeIngredient[];
}

export const RECIPES: readonly RecipeDef[] = [
  {
    id: 'wood_planks',
    outputItemId: 'wood_plank',
    outputCount: 4,
    station: 'hand',
    ingredients: [{ itemId: 'wood_log', count: 1 }],
  },
  {
    id: 'torches',
    outputItemId: 'torch',
    outputCount: 4,
    station: 'hand',
    ingredients: [
      { itemId: 'wood_log', count: 1 },
      { itemId: 'gel', count: 1 },
    ],
  },
  {
    id: 'workbench',
    outputItemId: 'workbench',
    outputCount: 1,
    station: 'hand',
    ingredients: [{ itemId: 'wood_plank', count: 10 }],
  },
  {
    id: 'herb_seeds_bundle',
    outputItemId: 'herb_seeds',
    outputCount: 4,
    station: 'hand',
    ingredients: [{ itemId: 'wood_log', count: 2 }],
  },
  {
    id: 'fishing_rod_recipe',
    outputItemId: 'fishing_rod',
    outputCount: 1,
    station: 'hand',
    ingredients: [
      { itemId: 'wood_plank', count: 8 },
      { itemId: 'gel', count: 2 },
    ],
  },
  {
    id: 'copper_pickaxe',
    outputItemId: 'copper_pickaxe',
    outputCount: 1,
    station: 'workbench',
    ingredients: [
      { itemId: 'copper_ore', count: 10 },
      { itemId: 'wood_log', count: 4 },
    ],
  },
  {
    id: 'copper_blade',
    outputItemId: 'copper_blade',
    outputCount: 1,
    station: 'workbench',
    ingredients: [
      { itemId: 'copper_ore', count: 8 },
      { itemId: 'wood_log', count: 3 },
    ],
  },
  {
    id: 'iron_pickaxe',
    outputItemId: 'iron_pickaxe',
    outputCount: 1,
    station: 'workbench',
    ingredients: [
      { itemId: 'iron_ore', count: 12 },
      { itemId: 'wood_log', count: 4 },
    ],
  },
  {
    id: 'bone_bow_recipe',
    outputItemId: 'bone_bow',
    outputCount: 1,
    station: 'workbench',
    ingredients: [
      { itemId: 'bone', count: 6 },
      { itemId: 'wood_plank', count: 6 },
    ],
  },
  {
    id: 'acorn_idol_recipe',
    outputItemId: 'acorn_idol',
    outputCount: 1,
    station: 'workbench',
    ingredients: [
      { itemId: 'wood_plank', count: 10 },
      { itemId: 'gel', count: 5 },
      { itemId: 'copper_ore', count: 3 },
    ],
  },
  {
    id: 'resonant_shard_recipe',
    outputItemId: 'resonant_shard',
    outputCount: 1,
    station: 'workbench',
    ingredients: [
      { itemId: 'crystal_shard', count: 5 },
      { itemId: 'iron_ore', count: 4 },
    ],
  },
  {
    id: 'ember_heart_recipe',
    outputItemId: 'ember_heart',
    outputCount: 1,
    station: 'workbench',
    ingredients: [
      { itemId: 'magma_rock', count: 8 },
      { itemId: 'obsidian_block', count: 4 },
      { itemId: 'gold_ore', count: 4 },
    ],
  },
  {
    id: 'ironwood_armor_recipe',
    outputItemId: 'ironwood_armor',
    outputCount: 1,
    station: 'workbench',
    ingredients: [
      { itemId: 'warden_heartwood', count: 3 },
      { itemId: 'wood_plank', count: 12 },
    ],
  },
  {
    id: 'healing_potion_recipe',
    outputItemId: 'healing_potion',
    outputCount: 2,
    station: 'hand',
    ingredients: [
      { itemId: 'gel', count: 2 },
      { itemId: 'life_fruit', count: 1 },
    ],
  },
];
