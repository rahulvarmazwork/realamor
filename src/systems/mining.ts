/**
 * Mining and block-placement system.
 * Respects player reach limit, tile hardness vs. tool power, preferred tools,
 * cascading tree felling, overlap-free placement, and localized light updates.
 */

import type { EventBus } from '../core/events';
import { getItemDef } from '../data/items';
import { getTileDef, TILE_ID } from '../data/tiles';
import type { ItemDropManager } from '../entities/itemDrop';
import type { Player } from '../entities/player';
import { PLAYER_REACH_TILES } from '../entities/player';
import { TILE_SIZE, World } from '../world/chunks';
import { recalculateLightRegion } from '../world/lighting';
import type { Inventory } from './inventory';

export interface MiningState {
  tx: number;
  ty: number;
  progress: number; // 0..1
  active: boolean;
}

export interface TargetInfo {
  tx: number;
  ty: number;
  tileId: number;
  inReach: boolean;
  canMine: boolean;
  canPlace: boolean;
}

export class MiningSystem {
  state: MiningState = { tx: -1, ty: -1, progress: 0, active: false };
  private digSoundTimer = 0;
  private placeCooldown = 0;
  private tooHardCooldown = 0;

  reset(): void {
    this.state = { tx: -1, ty: -1, progress: 0, active: false };
    this.digSoundTimer = 0;
    this.placeCooldown = 0;
    this.tooHardCooldown = 0;
  }

  evaluateTarget(
    world: World,
    player: Player,
    inventory: Inventory,
    tx: number,
    ty: number
  ): TargetInfo {
    const inBounds = world.inBounds(tx, ty);
    const tileId = inBounds ? world.getTile(tx, ty) : TILE_ID.AIR;
    const def = getTileDef(tileId);

    const tileCx = tx * TILE_SIZE + TILE_SIZE * 0.5;
    const tileCy = ty * TILE_SIZE + TILE_SIZE * 0.5;
    const distTiles = Math.hypot(tileCx - player.centerX, tileCy - player.centerY) / TILE_SIZE;
    const inReach = inBounds && distTiles <= PLAYER_REACH_TILES;

    const canMine = inReach && tileId !== TILE_ID.AIR && !def.isLiquid;

    const held = inventory.getSelected();
    const heldDef = held ? getItemDef(held.itemId) : undefined;
    const placeId = heldDef?.placeTileId;
    const placeDef = placeId !== undefined ? getTileDef(placeId) : null;

    let canPlace = false;
    if (inReach && placeId !== undefined && placeDef && (tileId === TILE_ID.AIR || def.isLiquid)) {
      // Never allow placing a solid block directly on top of the player
      canPlace = !placeDef.solid || !player.overlapsTile(tx, ty);
    }

    return { tx, ty, tileId, inReach, canMine, canPlace };
  }

  update(
    dt: number,
    world: World,
    player: Player,
    inventory: Inventory,
    drops: ItemDropManager,
    events: EventBus,
    target: TargetInfo,
    miningHeld: boolean,
    placingHeld: boolean
  ): void {
    if (this.placeCooldown > 0) this.placeCooldown -= dt;
    if (this.tooHardCooldown > 0) this.tooHardCooldown -= dt;
    if (this.digSoundTimer > 0) this.digSoundTimer -= dt;

    // 1. Placing blocks / torches / workbenches
    if (placingHeld && target.canPlace && this.placeCooldown <= 0) {
      const held = inventory.getSelected();
      const heldDef = held ? getItemDef(held.itemId) : undefined;
      if (held && heldDef?.placeTileId !== undefined) {
        const placeTileId = heldDef.placeTileId;
        const ok = world.setTile(target.tx, target.ty, placeTileId);
        if (ok) {
          inventory.consumeFromSlot(inventory.selectedSlot, 1);
          recalculateLightRegion(world, target.tx, target.ty, target.tx, target.ty);
          player.triggerSwing();
          player.facing = target.tx * TILE_SIZE + 8 >= player.centerX ? 1 : -1;
          this.placeCooldown = 0.17;
          events.emit('tilePlaced', {
            x: target.tx,
            y: target.ty,
            tileId: placeTileId,
            itemId: held.itemId,
          });
          // Clear mining progress if player placed over cursor
          this.state.active = false;
          this.state.progress = 0;
        }
      }
      return;
    }

    // 2. Mining tiles
    if (!miningHeld || !target.canMine) {
      if (this.state.active) {
        this.state.active = false;
        this.state.progress = Math.max(0, this.state.progress - dt * 2.5);
      }
      return;
    }

    const def = getTileDef(target.tileId);
    const held = inventory.getSelected();
    const heldDef = held ? getItemDef(held.itemId) : undefined;
    const isPickaxe = heldDef?.toolKind === 'pickaxe';
    const isAxe = heldDef?.toolKind === 'axe';

    // Determine effective tool power & speed
    let toolPower = 12; // bare hands baseline
    let toolSpeed = 0.7;

    if (isPickaxe && heldDef?.toolPower) {
      toolPower = heldDef.toolPower;
      toolSpeed = heldDef.toolSpeed ?? 1.0;
    } else if (isAxe && heldDef?.toolPower) {
      // Axe excels on trees/wood but is weaker on stone/ores
      toolPower = def.preferredTool === 'axe' ? heldDef.toolPower : 12;
      toolSpeed = def.preferredTool === 'axe' ? (heldDef.toolSpeed ?? 1.4) : 0.65;
    }

    // Facing & tool swing feedback
    player.facing = target.tx * TILE_SIZE + 8 >= player.centerX ? 1 : -1;
    player.triggerSwing();

    // Check minimum pickaxe power requirement
    if (toolPower < def.minPickaxePower) {
      this.state.active = false;
      this.state.progress = 0;
      if (this.tooHardCooldown <= 0) {
        this.tooHardCooldown = 0.55;
        events.emit('tileTooHard', {
          x: target.tx,
          y: target.ty,
          tileId: target.tileId,
          requiredPower: def.minPickaxePower,
        });
        events.emit('statusNotice', {
          message:
            def.minPickaxePower >= 999
              ? `${def.name} cannot be mined`
              : `Requires stronger pickaxe (${def.minPickaxePower} power)`,
          tone: 'warn',
        });
      }
      return;
    }

    // Reset progress when moving cursor to a different tile
    if (this.state.tx !== target.tx || this.state.ty !== target.ty) {
      this.state.tx = target.tx;
      this.state.ty = target.ty;
      this.state.progress = 0;
    }
    this.state.active = true;

    // Bonus speed when using preferred tool
    const matchBonus =
      def.preferredTool === 'any' || def.preferredTool === heldDef?.toolKind ? 1.35 : 0.78;
    const minePowerPerSec = (toolPower * 2.1 + 12) * toolSpeed * matchBonus;
    const rate = minePowerPerSec / Math.max(4, def.hardness);

    this.state.progress = Math.min(1, this.state.progress + rate * dt);

    if (this.digSoundTimer <= 0) {
      this.digSoundTimer = 0.16;
      events.emit('tileDamaged', {
        x: target.tx,
        y: target.ty,
        tileId: target.tileId,
        progress: this.state.progress,
      });
    }

    if (this.state.progress >= 1) {
      this.breakTile(world, drops, events, target.tx, target.ty, def.id, def.isTree ?? false);
      this.state.progress = 0;
      this.state.active = false;
    }
  }

  private breakTile(
    world: World,
    drops: ItemDropManager,
    events: EventBus,
    tx: number,
    ty: number,
    tileId: number,
    isTree: boolean
  ): void {
    const def = getTileDef(tileId);
    world.setTile(tx, ty, TILE_ID.AIR);

    if (def.dropItemId) {
      drops.spawn(def.dropItemId, 1, tx * TILE_SIZE + 8, ty * TILE_SIZE + 8);
    }

    events.emit('tileBroken', { x: tx, y: ty, tileId, dropItemId: def.dropItemId });

    // Natural tree felling: chopping a trunk/cactus cascades upward cleanly
    if (isTree && (tileId === TILE_ID.WOOD_LOG || tileId === TILE_ID.CACTUS)) {
      let curY = ty - 1;
      let felled = 0;
      while (curY > 2 && felled < 14) {
        const upId = world.getTile(tx, curY);
        const upDef = getTileDef(upId);
        if (!upDef.isTree) break;
        world.setTile(tx, curY, TILE_ID.AIR);
        if (upDef.dropItemId) {
          drops.spawn(upDef.dropItemId, 1, tx * TILE_SIZE + 8, curY * TILE_SIZE + 8);
        }
        events.emit('tileBroken', { x: tx, y: curY, tileId: upId, dropItemId: upDef.dropItemId });
        curY--;
        felled++;
      }
      // Collapse attached nearby leaves above the felled top
      const topY = curY;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const lx = tx + dx;
          const ly = topY + dy;
          const lid = world.getTile(lx, ly);
          if (lid === TILE_ID.LEAVES || lid === TILE_ID.PINE_LEAVES || lid === TILE_ID.CACTUS) {
            world.setTile(lx, ly, TILE_ID.AIR);
            const ldef = getTileDef(lid);
            if (ldef.dropItemId && Math.random() < 0.45) {
              drops.spawn(ldef.dropItemId, 1, lx * TILE_SIZE + 8, ly * TILE_SIZE + 8);
            }
          }
        }
      }
    }

    recalculateLightRegion(world, tx, ty, tx, ty);
  }
}
