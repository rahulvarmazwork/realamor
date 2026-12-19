/**
 * 40-slot inventory system where indices 0..9 form the active 10-slot hotbar,
 * plus 4 equipment slots (head, chest, legs, accessory) affecting real stats.
 */

import type { EventBus } from '../core/events';
import { getItemDef, type EquipSlot } from '../data/items';

export const INVENTORY_SIZE = 40;
export const HOTBAR_SIZE = 10;

export interface ItemStack {
  itemId: string;
  count: number;
}

export class Inventory {
  readonly slots: Array<ItemStack | null>;
  equipment: Record<EquipSlot, string | null> = {
    head: null,
    chest: null,
    legs: null,
    accessory: null,
  };
  selectedSlot = 0;

  constructor(private events: EventBus) {
    this.slots = new Array<ItemStack | null>(INVENTORY_SIZE).fill(null);
  }

  resetStarterLoadout(classStarterWeapon = 'magma_blade'): void {
    this.slots.fill(null);
    this.equipment = { head: null, chest: null, legs: null, accessory: null };
    this.slots[0] = { itemId: 'iron_pickaxe', count: 1 };
    this.slots[1] = { itemId: 'wood_axe', count: 1 };
    this.slots[2] = { itemId: classStarterWeapon, count: 1 };
    this.slots[3] = { itemId: 'bug_net', count: 1 };
    this.slots[4] = { itemId: 'fishing_rod', count: 1 };
    this.slots[5] = { itemId: 'torch', count: 40 };
    this.slots[6] = { itemId: 'wood_plank', count: 60 };
    this.slots[7] = { itemId: 'herb_seeds', count: 8 };
    this.slots[8] = { itemId: 'healing_potion', count: 5 };
    this.slots[9] = { itemId: 'stone_block', count: 40 };

    // Extra starter goodies in backpack so crafting/bosses/classes are immediately fun
    this.slots[10] = { itemId: 'acorn_idol', count: 1 };
    this.slots[11] = { itemId: 'resonant_shard', count: 1 };
    this.slots[12] = { itemId: 'ember_heart', count: 1 };
    this.slots[13] = { itemId: 'bone_bow', count: 1 };
    this.slots[14] = { itemId: 'fire_staff', count: 1 };
    this.slots[15] = { itemId: 'workbench', count: 2 };
    this.slots[16] = { itemId: 'coin', count: 60 };
    this.slots[17] = { itemId: 'obsidian_wings', count: 1 };
    this.slots[18] = { itemId: 'life_crystal', count: 2 };
    this.slots[19] = { itemId: 'mana_crystal', count: 2 };

    this.selectedSlot = 0;
    this.events.emit('inventoryChanged');
    this.events.emit('hotbarChanged', { slot: this.selectedSlot });
  }

  getSelected(): ItemStack | null {
    return this.slots[this.selectedSlot];
  }

  selectSlot(index: number): void {
    const wrapped = ((index % HOTBAR_SIZE) + HOTBAR_SIZE) % HOTBAR_SIZE;
    if (wrapped !== this.selectedSlot) {
      this.selectedSlot = wrapped;
      this.events.emit('hotbarChanged', { slot: wrapped });
    }
  }

  cycleSlot(delta: number): void {
    this.selectSlot(this.selectedSlot + delta);
  }

  countItem(itemId: string): number {
    let total = 0;
    for (let i = 0; i < INVENTORY_SIZE; i++) {
      const s = this.slots[i];
      if (s && s.itemId === itemId) total += s.count;
    }
    return total;
  }

  consumeItem(itemId: string, amount: number): boolean {
    if (this.countItem(itemId) < amount) return false;
    let rem = amount;
    for (let i = INVENTORY_SIZE - 1; i >= 0 && rem > 0; i--) {
      const s = this.slots[i];
      if (s && s.itemId === itemId) {
        const take = Math.min(rem, s.count);
        s.count -= take;
        rem -= take;
        if (s.count <= 0) this.slots[i] = null;
      }
    }
    this.events.emit('inventoryChanged');
    return true;
  }

  canAccept(itemId: string, count: number): boolean {
    const def = getItemDef(itemId);
    if (!def || count <= 0) return false;
    let space = 0;
    for (let i = 0; i < INVENTORY_SIZE; i++) {
      const s = this.slots[i];
      if (!s) space += def.maxStack;
      else if (s.itemId === itemId && s.count < def.maxStack) space += def.maxStack - s.count;
      if (space >= count) return true;
    }
    return false;
  }

  addItem(itemId: string, count: number): number {
    const def = getItemDef(itemId);
    if (!def || count <= 0) return 0;
    let remaining = count;

    for (let i = 0; i < INVENTORY_SIZE && remaining > 0; i++) {
      const s = this.slots[i];
      if (s && s.itemId === itemId && s.count < def.maxStack) {
        const take = Math.min(remaining, def.maxStack - s.count);
        s.count += take;
        remaining -= take;
      }
    }
    for (let i = 0; i < INVENTORY_SIZE && remaining > 0; i++) {
      if (!this.slots[i]) {
        const take = Math.min(remaining, def.maxStack);
        this.slots[i] = { itemId, count: take };
        remaining -= take;
      }
    }

    const added = count - remaining;
    if (added > 0) this.events.emit('inventoryChanged');
    return added;
  }

  consumeFromSlot(slotIndex: number, amount = 1): boolean {
    const s = this.slots[slotIndex];
    if (!s || s.count < amount) return false;
    s.count -= amount;
    if (s.count <= 0) this.slots[slotIndex] = null;
    this.events.emit('inventoryChanged');
    return true;
  }

  swapSlots(a: number, b: number): void {
    if (a < 0 || a >= INVENTORY_SIZE || b < 0 || b >= INVENTORY_SIZE || a === b) return;
    const sa = this.slots[a];
    const sb = this.slots[b];
    if (sa && sb && sa.itemId === sb.itemId) {
      const def = getItemDef(sa.itemId);
      if (def && sb.count < def.maxStack) {
        const transfer = Math.min(sa.count, def.maxStack - sb.count);
        sb.count += transfer;
        sa.count -= transfer;
        if (sa.count <= 0) this.slots[a] = null;
        this.events.emit('inventoryChanged');
        return;
      }
    }
    this.slots[a] = sb;
    this.slots[b] = sa;
    this.events.emit('inventoryChanged');
  }

  splitSlot(slotIndex: number): void {
    const s = this.slots[slotIndex];
    if (!s || s.count < 2) return;
    const emptyIdx = this.slots.findIndex((x) => x === null);
    if (emptyIdx === -1) return;
    const half = Math.ceil(s.count / 2);
    s.count -= half;
    this.slots[emptyIdx] = { itemId: s.itemId, count: half };
    this.events.emit('inventoryChanged');
  }

  equipFromSlot(slotIndex: number): boolean {
    const s = this.slots[slotIndex];
    if (!s) return false;
    const def = getItemDef(s.itemId);
    if (!def?.equipSlot) return false;
    const slotKey = def.equipSlot;
    const prev = this.equipment[slotKey];
    this.equipment[slotKey] = s.itemId;
    this.slots[slotIndex] = prev ? { itemId: prev, count: 1 } : null;
    this.events.emit('inventoryChanged');
    return true;
  }

  unequip(slotKey: EquipSlot): boolean {
    const itemId = this.equipment[slotKey];
    if (!itemId) return false;
    if (!this.canAccept(itemId, 1)) return false;
    this.addItem(itemId, 1);
    this.equipment[slotKey] = null;
    this.events.emit('inventoryChanged');
    return true;
  }

  getEquipmentStats(): { defense: number; speedBonus: number; canGlide: boolean } {
    let defense = 0;
    let speedBonus = 0;
    let canGlide = false;
    for (const id of Object.values(this.equipment)) {
      if (!id) continue;
      const def = getItemDef(id);
      if (!def) continue;
      defense += def.defenseBonus ?? 0;
      speedBonus += def.speedBonus ?? 0;
      if (def.enablesGlide) canGlide = true;
    }
    return { defense, speedBonus, canGlide };
  }

  getHotbarSnapshot(): Array<{ itemId: string; count: number } | null> {
    return this.slots.slice(0, HOTBAR_SIZE).map((s) => (s ? { ...s } : null));
  }

  getUsedSlotCount(): number {
    let n = 0;
    for (let i = 0; i < INVENTORY_SIZE; i++) {
      if (this.slots[i]) n++;
    }
    return n;
  }
}
