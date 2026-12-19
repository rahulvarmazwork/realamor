/**
 * Crafting helper evaluating ingredients and nearby crafting station proximity.
 */

import type { EventBus } from '../core/events';
import { RECIPES, type CraftingStation, type RecipeDef } from '../data/recipes';
import { TILE_ID } from '../data/tiles';
import { TILE_SIZE, type World } from '../world/chunks';
import type { Player } from '../entities/player';
import type { Inventory } from './inventory';

export function getNearbyStations(world: World, player: Player): Set<CraftingStation> {
  const stations = new Set<CraftingStation>(['hand']);
  const ptx = Math.floor(player.centerX / TILE_SIZE);
  const pty = Math.floor(player.centerY / TILE_SIZE);
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const tid = world.getTile(ptx + dx, pty + dy);
      if (tid === TILE_ID.WORKBENCH) {
        stations.add('workbench');
      }
    }
  }
  return stations;
}

export function canCraftRecipe(
  recipe: RecipeDef,
  inventory: Inventory,
  nearbyStations: Set<CraftingStation>
): boolean {
  if (!nearbyStations.has(recipe.station)) return false;
  for (const ing of recipe.ingredients) {
    if (inventory.countItem(ing.itemId) < ing.count) return false;
  }
  return inventory.canAccept(recipe.outputItemId, recipe.outputCount);
}

export function craftRecipe(
  recipeId: string,
  inventory: Inventory,
  nearbyStations: Set<CraftingStation>,
  events: EventBus
): boolean {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  if (!canCraftRecipe(recipe, inventory, nearbyStations)) return false;
  for (const ing of recipe.ingredients) {
    inventory.consumeItem(ing.itemId, ing.count);
  }
  inventory.addItem(recipe.outputItemId, recipe.outputCount);
  events.emit('itemCrafted', {
    recipeId: recipe.id,
    itemId: recipe.outputItemId,
    count: recipe.outputCount,
  });
  return true;
}
