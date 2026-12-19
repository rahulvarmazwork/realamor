/**
 * Local account, character roster, and world roster storage (localStorage).
 * Supports Gmail/email local profiles or Guest play without requiring a backend.
 */

import { DEFAULT_APPEARANCE, normalizeAppearance, type CharacterAppearance } from '../data/classes';
import type { WorldEvilId, WorldSizeId } from '../world/chunks';

export interface LocalAccount {
  id: string;
  email: string;
  displayName: string;
  isGuest: boolean;
  lastLoginAt: number;
}

export interface SavedCharacter {
  id: string;
  accountId: string;
  appearance: CharacterAppearance;
  lifeCrystalBonus: number;
  lifeFruitBonus: number;
  manaCrystalBonus: number;
  createdAt: number;
}

export interface SavedWorldMeta {
  id: string;
  accountId: string;
  name: string;
  seed: number;
  sizeId: WorldSizeId;
  evilId: WorldEvilId;
  createdAt: number;
  lastPlayedAt: number;
}

const ACCOUNTS_KEY = 'realamora_accounts_v1';
const CHARS_KEY = 'realamora_characters_v1';
const WORLDS_KEY = 'realamora_worlds_v1';
const ACTIVE_ACCOUNT_KEY = 'realamora_active_account_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function listAccounts(): LocalAccount[] {
  return readJson<LocalAccount[]>(ACCOUNTS_KEY, []);
}

export function getActiveAccount(): LocalAccount | null {
  const id = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
  if (!id) return null;
  return listAccounts().find((a) => a.id === id) ?? null;
}

export function signInWithEmail(email: string, displayName?: string): LocalAccount {
  const cleanEmail = email.trim().toLowerCase();
  const accounts = listAccounts();
  let acc = accounts.find((a) => a.email === cleanEmail && !a.isGuest);
  if (acc) {
    acc.lastLoginAt = Date.now();
    if (displayName?.trim()) acc.displayName = displayName.trim();
  } else {
    const derivedName = displayName?.trim() || cleanEmail.split('@')[0] || 'Explorer';
    acc = {
      id: `acc_${Math.random().toString(36).slice(2, 10)}`,
      email: cleanEmail,
      displayName: derivedName.slice(0, 20),
      isGuest: false,
      lastLoginAt: Date.now(),
    };
    accounts.unshift(acc);
  }
  writeJson(ACCOUNTS_KEY, accounts);
  localStorage.setItem(ACTIVE_ACCOUNT_KEY, acc.id);
  return acc;
}

export function signInAsGuest(): LocalAccount {
  const accounts = listAccounts();
  let acc = accounts.find((a) => a.isGuest);
  if (!acc) {
    acc = {
      id: 'acc_guest',
      email: 'guest@local',
      displayName: 'Guest Explorer',
      isGuest: true,
      lastLoginAt: Date.now(),
    };
    accounts.unshift(acc);
  } else {
    acc.lastLoginAt = Date.now();
  }
  writeJson(ACCOUNTS_KEY, accounts);
  localStorage.setItem(ACTIVE_ACCOUNT_KEY, acc.id);
  return acc;
}

export function signOutAccount(): void {
  localStorage.removeItem(ACTIVE_ACCOUNT_KEY);
}

export function listCharacters(accountId: string): SavedCharacter[] {
  const all = readJson<SavedCharacter[]>(CHARS_KEY, []);
  return all
    .filter((c) => c.accountId === accountId)
    .map((c) => ({ ...c, appearance: normalizeAppearance(c.appearance) }));
}

export function saveCharacter(
  accountId: string,
  appearance: CharacterAppearance,
  existingId?: string
): SavedCharacter {
  const all = readJson<SavedCharacter[]>(CHARS_KEY, []);
  const norm = normalizeAppearance(appearance);
  if (existingId) {
    const idx = all.findIndex((c) => c.id === existingId);
    if (idx >= 0) {
      all[idx] = { ...all[idx], appearance: norm };
      writeJson(CHARS_KEY, all);
      return all[idx];
    }
  }
  const created: SavedCharacter = {
    id: `chr_${Math.random().toString(36).slice(2, 10)}`,
    accountId,
    appearance: norm || { ...DEFAULT_APPEARANCE },
    lifeCrystalBonus: 0,
    lifeFruitBonus: 0,
    manaCrystalBonus: 0,
    createdAt: Date.now(),
  };
  all.unshift(created);
  writeJson(CHARS_KEY, all);
  return created;
}

export function deleteCharacter(charId: string): void {
  const all = readJson<SavedCharacter[]>(CHARS_KEY, []);
  writeJson(CHARS_KEY, all.filter((c) => c.id !== charId));
}

export function listWorlds(accountId: string): SavedWorldMeta[] {
  const all = readJson<SavedWorldMeta[]>(WORLDS_KEY, []);
  return all
    .filter((w) => w.accountId === accountId)
    .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
}

export function createWorldMeta(
  accountId: string,
  name: string,
  sizeId: WorldSizeId,
  evilId: WorldEvilId,
  seedInput?: number
): SavedWorldMeta {
  const all = readJson<SavedWorldMeta[]>(WORLDS_KEY, []);
  const seed =
    seedInput !== undefined && Number.isFinite(seedInput) && seedInput > 0
      ? Math.floor(Math.abs(seedInput))
      : Math.floor(10000 + Math.random() * 89999);
  const created: SavedWorldMeta = {
    id: `wld_${Math.random().toString(36).slice(2, 10)}`,
    accountId,
    name: name.trim().slice(0, 24) || `Realm #${seed}`,
    seed,
    sizeId,
    evilId,
    createdAt: Date.now(),
    lastPlayedAt: Date.now(),
  };
  all.unshift(created);
  writeJson(WORLDS_KEY, all);
  return created;
}

export function touchWorldPlayed(worldId: string): void {
  const all = readJson<SavedWorldMeta[]>(WORLDS_KEY, []);
  const found = all.find((w) => w.id === worldId);
  if (found) {
    found.lastPlayedAt = Date.now();
    writeJson(WORLDS_KEY, all);
  }
}

export function deleteWorldMeta(worldId: string): void {
  const all = readJson<SavedWorldMeta[]>(WORLDS_KEY, []);
  writeJson(WORLDS_KEY, all.filter((w) => w.id !== worldId));
}
