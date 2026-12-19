/**
 * Persistent settings manager with deep-merge defaults, JSON import/export,
 * section resets, real device vibration haptics, and colourblind/contrast CSS hooks.
 */

import {
  createDefaultSettings,
  createLayoutPreset,
  type VeyloriaSettings,
  type VibrationPreset,
} from '../data/settings';

const SETTINGS_KEY = 'veyloria_settings_v1';

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function deepMerge<T>(base: T, patch: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(patch)) return base;
  const out = { ...base } as Record<string, unknown>;
  for (const key of Object.keys(base)) {
    const bVal = (base as Record<string, unknown>)[key];
    const pVal = patch[key];
    if (pVal === undefined) continue;
    if (isPlainObject(bVal) && isPlainObject(pVal)) {
      out[key] = deepMerge(bVal, pVal);
    } else if (typeof bVal === typeof pVal || Array.isArray(bVal) === Array.isArray(pVal)) {
      out[key] = pVal;
    }
  }
  return out as T;
}

export function loadSettings(): VeyloriaSettings {
  const defaults = createDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return deepMerge(defaults, parsed);
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: VeyloriaSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function exportSettingsJson(settings: VeyloriaSettings): string {
  return JSON.stringify(settings, null, 2);
}

export function importSettingsJson(jsonText: string): VeyloriaSettings | null {
  try {
    const parsed = JSON.parse(jsonText);
    if (!isPlainObject(parsed)) return null;
    return deepMerge(createDefaultSettings(), parsed);
  } catch {
    return null;
  }
}

export function getVibrationPresetIntensity(preset: VibrationPreset): number {
  switch (preset) {
    case 'off':
      return 0;
    case 'light':
      return 30;
    case 'medium':
      return 65;
    case 'strong':
      return 100;
    default:
      return 65;
  }
}

export type HapticEvent =
  | 'buttonPress'
  | 'mining'
  | 'weaponAttack'
  | 'enemyHit'
  | 'playerDamage'
  | 'bossAttack'
  | 'explosion'
  | 'environment'
  | 'notification';

export function triggerHaptic(settings: VeyloriaSettings, event: HapticEvent, baseMs = 18): void {
  const v = settings.vibration;
  if (!v.enabled || v.intensity <= 0) return;
  if (!v[event]) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  const ms = Math.max(6, Math.round(baseMs * (v.intensity / 100)));
  try {
    navigator.vibrate(ms);
  } catch {
    // Device blocked vibration or battery saver active
  }
}

export function detectMaxFpsHint(): number {
  if (typeof window === 'undefined') return 60;
  // Conservative cross-browser capability hint; still allows 60/90/120 on capable screens
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  return isTouch ? 90 : 120;
}

export function resetControlPreset(settings: VeyloriaSettings): VeyloriaSettings {
  const active = settings.controls.activePreset;
  return {
    ...settings,
    controls: {
      ...settings.controls,
      presets: {
        ...settings.controls.presets,
        [active]: createLayoutPreset(active),
      },
    },
  };
}

export function applyAccessibilityCss(settings: VeyloriaSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.contrast = settings.accessibility.highContrast ? 'high' : 'normal';
  root.dataset.motion = settings.accessibility.reducedMotion ? 'reduced' : 'full';
  root.dataset.textSize = settings.accessibility.largerText
    ? 'lg'
    : settings.hud.textSize;
  root.dataset.colorblind = settings.accessibility.colorblindMode;
}
