/**
 * Achievement progress tracker subscribed directly to the game EventBus.
 */

import type { EventBus } from '../core/events';
import { ACHIEVEMENTS } from '../data/achievements';
import type { Inventory } from './inventory';

export class AchievementTracker {
  unlocked = new Set<string>();
  bossKills = new Set<string>();
  tilesMinedCount = 0;

  unlock(id: string, inventory: Inventory, events: EventBus): boolean {
    if (this.unlocked.has(id)) return false;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return false;
    this.unlocked.add(id);
    if (def.rewardCoins > 0) {
      inventory.addItem('coin', def.rewardCoins);
    }
    events.emit('statusNotice', {
      message: `Achievement: ${def.name} (+${def.rewardCoins} coins)`,
      tone: 'info',
    });
    return true;
  }

  load(ids: string[], bossIds: string[], tilesMined: number): void {
    this.unlocked = new Set(ids);
    this.bossKills = new Set(bossIds);
    this.tilesMinedCount = tilesMined;
  }
}
