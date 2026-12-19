/**
 * Decoupled, strongly-typed event bus used across simulation, rendering, audio, and UI.
 */

import type { BossId } from '../data/bosses';

export interface GameEventMap {
  tileBroken: { x: number; y: number; tileId: number; dropItemId: string | null };
  tilePlaced: { x: number; y: number; tileId: number; itemId: string };
  tileDamaged: { x: number; y: number; tileId: number; progress: number };
  tileTooHard: { x: number; y: number; tileId: number; requiredPower: number };
  itemPickedUp: { itemId: string; count: number };
  inventoryFull: { itemId: string };
  inventoryChanged: void;
  hotbarChanged: { slot: number };
  playerJumped: { x: number; y: number };
  playerLanded: { x: number; y: number; speed: number };
  playerDamaged: { amount: number; source: string };
  playerRespawned: { x: number; y: number };
  worldGenerated: { seed: number; durationMs: number };
  statusNotice: { message: string; tone: 'info' | 'warn' };
  debugToggled: { enabled: boolean };
  itemCrafted: { recipeId: string; itemId: string; count: number };
  enemyKilled: { enemyId: string; x: number; y: number };
  birdCaught: { birdId: string; name: string };
  bossSummoned: { bossId: BossId; name: string };
  bossDefeated: { bossId: BossId; name: string };
  bossRetreated: { bossId: BossId; name: string };
}

type Handler<T> = T extends void ? () => void : (payload: T) => void;

export class EventBus {
  private listeners = new Map<keyof GameEventMap, Set<Handler<unknown>>>();

  on<K extends keyof GameEventMap>(event: K, handler: Handler<GameEventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as Handler<unknown>);
    return () => {
      set?.delete(handler as Handler<unknown>);
    };
  }

  emit<K extends keyof GameEventMap>(
    event: K,
    ...args: GameEventMap[K] extends void ? [] : [payload: GameEventMap[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const handler of set) {
      (handler as (...a: unknown[]) => void)(...args);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
