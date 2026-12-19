import { useEffect, useState } from 'react';
import {
  CloudRain,
  Flame,
  Music,
  Save,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import type { HudSnapshot } from '../engine/gameEngine';
import type { WorldEventKind } from '../systems/activities';
import type { SaveSlotMeta } from '../systems/save';

type HubTab = 'saves' | 'achievements' | 'events' | 'coop' | 'settings';

interface HubMenuModalProps {
  hud: HudSnapshot;
  onListSaves: () => Promise<SaveSlotMeta[]>;
  onSaveSlot: (slot: number) => Promise<boolean>;
  onLoadSlot: (slot: number) => Promise<boolean>;
  onDeleteSlot: (slot: number) => Promise<boolean>;
  onTriggerEvent: (kind: WorldEventKind) => void;
  onToggleCoop: () => void;
  onSetVolume: (v: number) => void;
  onToggleAmbient: () => void;
  onToggleWeather: () => void;
  onSetZoom: (z: number) => void;
  onSwitchWorld?: () => void;
  onSwitchCharacter?: () => void;
  onSignOut?: () => void;
  onClose: () => void;
}

const TABS: Array<{ id: HubTab; label: string }> = [
  { id: 'saves', label: 'Saves' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'events', label: 'Events' },
  { id: 'coop', label: 'Co-op' },
  { id: 'settings', label: 'Settings' },
];

export function HubMenuModal({
  hud,
  onListSaves,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onTriggerEvent,
  onToggleCoop,
  onSetVolume,
  onToggleAmbient,
  onToggleWeather,
  onSetZoom,
  onSwitchWorld,
  onSwitchCharacter,
  onSignOut,
  onClose,
}: HubMenuModalProps) {
  const [tab, setTab] = useState<HubTab>('saves');
  const [slots, setSlots] = useState<SaveSlotMeta[]>([]);
  const [busySlot, setBusySlot] = useState<number | null>(null);

  const refreshSlots = async () => {
    const list = await onListSaves();
    setSlots(list);
  };

  useEffect(() => {
    void refreshSlots();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="safe-top safe-bottom safe-x fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-slate-700 bg-[#0d131c]/98 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700/80 px-4 py-3">
          <h2 className="font-display text-base font-bold text-white">World Menu</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab strip */}
        <div className="flex gap-1 border-b border-slate-800 bg-slate-950/50 px-3 py-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === t.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="mobile-scroll min-h-0 flex-1 p-3.5 pb-6 sm:p-4">
          {tab === 'saves' && (
            <div className="flex flex-col gap-2.5">
              <p className="text-xs text-slate-400">
                Worlds autosave to Slot {hud.currentSaveSlot} every 60 seconds using IndexedDB.
              </p>
              {slots.map((s) => (
                <div
                  key={s.slot}
                  className="flex items-center justify-between gap-3 rounded-md border border-slate-700/75 bg-slate-900/75 p-3"
                >
                  <div className="min-w-0">
                    <div className="font-display text-xs font-semibold text-white">
                      Slot {s.slot} — {s.exists ? s.worldName : 'Empty'}
                    </div>
                    {s.exists && (
                      <div className="font-mono-num text-[10px] text-slate-400">
                        Seed #{s.seed} · {s.playerName} · {s.bossesDefeated} bosses ·{' '}
                        {new Date(s.savedAt).toLocaleTimeString()}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busySlot === s.slot}
                      onClick={async () => {
                        setBusySlot(s.slot);
                        await onSaveSlot(s.slot);
                        await refreshSlots();
                        setBusySlot(null);
                      }}
                      className="flex items-center gap-1 rounded bg-amber-500 px-2.5 py-1.5 text-[11px] font-semibold text-slate-950 hover:bg-amber-400"
                    >
                      <Save className="h-3 w-3" />
                      Save
                    </button>
                    <button
                      type="button"
                      disabled={!s.exists || busySlot === s.slot}
                      onClick={async () => {
                        setBusySlot(s.slot);
                        await onLoadSlot(s.slot);
                        setBusySlot(null);
                        onClose();
                      }}
                      className="rounded bg-slate-700 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Load
                    </button>
                    {s.exists && (
                      <button
                        type="button"
                        aria-label={`Delete slot ${s.slot}`}
                        onClick={async () => {
                          await onDeleteSlot(s.slot);
                          await refreshSlots();
                        }}
                        className="rounded p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'achievements' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5 font-display font-semibold text-white">
                  <Trophy className="h-4 w-4 text-amber-400" />
                  {hud.unlockedAchievements.length} / {ACHIEVEMENTS.length} Unlocked
                </span>
                <span className="font-mono-num text-[11px] text-slate-400">
                  {hud.tilesMined} tiles mined · {hud.bossKills.length} bosses felled
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {ACHIEVEMENTS.map((ach) => {
                  const done = hud.unlockedAchievements.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`rounded-md border p-2.5 ${
                        done
                          ? 'border-amber-500/60 bg-amber-500/10'
                          : 'border-slate-800 bg-slate-900/60 opacity-65'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-xs font-semibold text-white">
                          {ach.name}
                        </span>
                        <span className="font-mono-num text-[10px] text-amber-300">
                          {done ? 'Unlocked' : `+${ach.rewardCoins}g`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-400">{ach.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'events' && (
            <div className="flex flex-col gap-2.5">
              <p className="text-xs text-slate-400">
                Trigger a dynamic 35-second world event across the realm.
              </p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => {
                    onTriggerEvent('meteor_shower');
                    onClose();
                  }}
                  className="flex flex-col items-start gap-1.5 rounded-md border border-slate-700 bg-slate-900/80 p-3 text-left hover:border-amber-400"
                >
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  <span className="font-display text-xs font-semibold text-white">
                    Meteor Shower
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Iron, gold, and crystal shards rain from the sky.
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerEvent('ember_night');
                    onClose();
                  }}
                  className="flex flex-col items-start gap-1.5 rounded-md border border-slate-700 bg-slate-900/80 p-3 text-left hover:border-rose-400"
                >
                  <Flame className="h-4 w-4 text-rose-400" />
                  <span className="font-display text-xs font-semibold text-white">
                    Ember Night
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Crimson dusk boosts creature activity by 50%.
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTriggerEvent('treasure_breeze');
                    onClose();
                  }}
                  className="flex flex-col items-start gap-1.5 rounded-md border border-slate-700 bg-slate-900/80 p-3 text-left hover:border-yellow-300"
                >
                  <CloudRain className="h-4 w-4 text-yellow-300" />
                  <span className="font-display text-xs font-semibold text-white">
                    Treasure Breeze
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Golden gusts scatter coins around your explorer.
                  </span>
                </button>
              </div>
            </div>
          )}

          {tab === 'coop' && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between rounded-md border border-slate-700/80 bg-slate-900/80 p-4">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-sky-400" />
                  <div>
                    <div className="font-display text-sm font-semibold text-white">
                      Cross-Tab Co-op Sync
                    </div>
                    <div className="text-xs text-slate-400">
                      Open this game in a second browser tab with Co-op enabled to build and explore
                      together in real time.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleCoop}
                  className={`shrink-0 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                    hud.coopEnabled
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'bg-slate-700 text-white hover:bg-slate-600'
                  }`}
                >
                  {hud.coopEnabled ? 'Connected' : 'Enable Co-op'}
                </button>
              </div>
              <div className="font-mono-num text-xs text-slate-300">
                Active nearby tabs: <span className="text-sky-300">{hud.peerCount}</span>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="flex flex-col gap-4">
              <label className="flex items-center justify-between gap-4 text-xs">
                <span className="text-slate-200">Audio Volume</span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={hud.volume}
                    onChange={(e) => onSetVolume(Number(e.target.value))}
                    className="w-36 accent-amber-500"
                  />
                  <span className="font-mono-num w-9 text-right text-slate-300">
                    {Math.round(hud.volume * 100)}%
                  </span>
                </div>
              </label>

              <label className="flex items-center justify-between gap-4 text-xs">
                <span className="text-slate-200">Camera Zoom</span>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={1}
                    max={3.5}
                    step={0.25}
                    value={hud.zoom}
                    onChange={(e) => onSetZoom(Number(e.target.value))}
                    className="w-36 accent-amber-500"
                  />
                  <span className="font-mono-num w-9 text-right text-slate-300">
                    {hud.zoom.toFixed(2)}×
                  </span>
                </div>
              </label>

              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-200">
                  <Music className="h-4 w-4 text-amber-300" />
                  Ambient Exploration Music
                </span>
                <button
                  type="button"
                  onClick={onToggleAmbient}
                  className={`rounded-md px-3 py-1.5 text-[11px] font-semibold ${
                    hud.ambientEnabled
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {hud.ambientEnabled ? 'On' : 'Off'}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-200">
                  <CloudRain className="h-4 w-4 text-sky-300" />
                  Biome Weather (Rain & Snow)
                </span>
                <button
                  type="button"
                  onClick={onToggleWeather}
                  className={`rounded-md px-3 py-1.5 text-[11px] font-semibold ${
                    hud.weatherEnabled
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {hud.weatherEnabled ? 'On' : 'Off'}
                </button>
              </div>

              {(onSwitchWorld || onSwitchCharacter || onSignOut) && (
                <div className="mt-2 flex flex-wrap gap-2 border-t border-slate-800 pt-4">
                  {onSwitchWorld && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSwitchWorld();
                      }}
                      className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400 hover:text-white"
                    >
                      Switch World
                    </button>
                  )}
                  {onSwitchCharacter && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSwitchCharacter();
                      }}
                      className="rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400 hover:text-white"
                    >
                      Switch Character
                    </button>
                  )}
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSignOut();
                      }}
                      className="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                    >
                      Sign Out
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
