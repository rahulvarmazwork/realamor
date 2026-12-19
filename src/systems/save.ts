/**
 * IndexedDB save/load system with 3 world slots and graceful localStorage fallback.
 * Stores the world seed plus ONLY modified tile deltas so saves stay tiny and instant.
 */

import type { CharacterAppearance } from '../data/classes';
import type { EquipSlot } from '../data/items';
import type { ItemStack } from './inventory';

export interface SaveSlotMeta {
  slot: number;
  exists: boolean;
  worldName: string;
  seed: number;
  savedAt: number;
  playerName: string;
  classId: string;
  bossesDefeated: number;
}

export interface SavePayload {
  version: number;
  slot: number;
  worldName: string;
  seed: number;
  worldSize?: 'small' | 'medium' | 'large';
  evilId?: 'corruption' | 'crimson';
  savedAt: number;
  timeSec: number;
  appearance: CharacterAppearance;
  playerX: number;
  playerY: number;
  hp: number;
  mana: number;
  lifeCrystalBonus?: number;
  lifeFruitBonus?: number;
  manaCrystalBonus?: number;
  petBirdId: string | null;
  mounted: boolean;
  inventory: Array<ItemStack | null>;
  equipment: Record<EquipSlot, string | null>;
  /** Encoded as [tx, ty, tileId] triples for compact storage. */
  tileDeltas: Array<[number, number, number]>;
  achievements: string[];
  bossKills: string[];
  tilesMinedCount: number;
}

const DB_NAME = 'deepforge_saves_v1';
const STORE_NAME = 'worlds';
const DB_VERSION = 1;
const FALLBACK_PREFIX = 'deepforge_slot_';

function openDB(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'slot' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveWorldToSlot(payload: SavePayload): Promise<boolean> {
  const db = await openDB();
  if (db) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(payload);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }
  try {
    localStorage.setItem(`${FALLBACK_PREFIX}${payload.slot}`, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export async function loadWorldFromSlot(slot: number): Promise<SavePayload | null> {
  const db = await openDB();
  if (db) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(slot);
        req.onsuccess = () => {
          const val = req.result as SavePayload | undefined;
          if (!val || typeof val.seed !== 'number' || !Array.isArray(val.inventory)) {
            resolve(null);
            return;
          }
          resolve(val);
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  try {
    const raw = localStorage.getItem(`${FALLBACK_PREFIX}${slot}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavePayload;
    if (!parsed || typeof parsed.seed !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function deleteWorldSlot(slot: number): Promise<boolean> {
  const db = await openDB();
  if (db) {
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(slot);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }
  try {
    localStorage.removeItem(`${FALLBACK_PREFIX}${slot}`);
    return true;
  } catch {
    return false;
  }
}

export async function listSaveSlots(): Promise<SaveSlotMeta[]> {
  const results: SaveSlotMeta[] = [];
  for (let slot = 1; slot <= 3; slot++) {
    const data = await loadWorldFromSlot(slot);
    if (data) {
      results.push({
        slot,
        exists: true,
        worldName: data.worldName || `World ${slot}`,
        seed: data.seed,
        savedAt: data.savedAt,
        playerName: data.appearance?.name || 'Explorer',
        classId: data.appearance?.classId || 'vanguard',
        bossesDefeated: data.bossKills?.length ?? 0,
      });
    } else {
      results.push({
        slot,
        exists: false,
        worldName: `Empty Slot ${slot}`,
        seed: 0,
        savedAt: 0,
        playerName: '',
        classId: '',
        bossesDefeated: 0,
      });
    }
  }
  return results;
}
