import { useState } from 'react';
import {
  Backpack,
  Bug,
  Compass,
  HelpCircle,
  Menu,
  Moon,
  MoreHorizontal,
  RefreshCw,
  RotateCcw,
  Settings,
  Skull,
  Sun,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BOSS_LIST, type BossId } from '../data/bosses';
import type { VeyloriaSettings } from '../data/settings';
import type { HudSnapshot } from '../engine/gameEngine';
import { formatClockLocale } from '../systems/i18n';
import { Minimap } from './Minimap';

interface HudProps {
  hud: HudSnapshot;
  settings: VeyloriaSettings;
  onMinimapReady: (canvas: HTMLCanvasElement | null) => void;
  onToggleMute: () => void;
  onToggleDebug: () => void;
  onToggleTime: () => void;
  onToggleMount: () => void;
  onOpenInventory: () => void;
  onOpenCharacter: () => void;
  onOpenSettings: () => void;
  onOpenMenu: () => void;
  onInteractNpc: () => void;
  onSummonBoss: (bossId: BossId) => void;
  onRespawn: () => void;
  onNewWorld: (seed?: number) => void;
}

const EVENT_LABELS: Record<string, string> = {
  meteor_shower: 'Meteor Shower',
  ember_night: 'Ember Night',
  treasure_breeze: 'Treasure Breeze',
};

export function Hud({
  hud,
  settings,
  onMinimapReady,
  onToggleMute,
  onToggleDebug,
  onToggleTime,
  onToggleMount,
  onOpenInventory,
  onOpenCharacter,
  onOpenSettings,
  onOpenMenu,
  onInteractNpc,
  onSummonBoss,
  onRespawn,
  onNewWorld,
}: HudProps) {
  const [showControls, setShowControls] = useState(false);
  const [showBossMenu, setShowBossMenu] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showWorldModal, setShowWorldModal] = useState(false);
  const [seedInput, setSeedInput] = useState('');

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const manaPct = Math.max(0, Math.min(100, (hud.mana / hud.maxMana) * 100));

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = seedInput.trim() === '' ? undefined : Number(seedInput.trim());
    onNewWorld(Number.isFinite(parsed) ? parsed : undefined);
    setShowWorldModal(false);
    setSeedInput('');
  };

  if (settings.hud.hideHudTemporarily) {
    return (
      <button
        type="button"
        onClick={onOpenSettings}
        className="fixed top-3 right-3 z-40 rounded-lg border border-[#66D9E8]/50 bg-[#101827]/80 px-3 py-1.5 text-xs font-semibold text-[#66D9E8]"
      >
        Show HUD / Settings
      </button>
    );
  }

  return (
    <>
      <div
        className="landscape-hud-top pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2 sm:p-3"
        style={{
          paddingTop: 'max(0.5rem, env(safe-area-inset-top, 0px))',
          paddingLeft: 'max(0.5rem, env(safe-area-inset-left, 0px))',
          paddingRight: 'max(0.5rem, env(safe-area-inset-right, 0px))',
          transformOrigin: 'top center',
        }}
      >
        {/* Top-left: Compact clay game badge + quiet metadata (hearts & mana live above hotbar) */}
        <div
          className="landscape-hud-badge pointer-events-auto clay-hud-dock flex min-w-0 max-w-[54vw] flex-col gap-0.5 px-2.5 py-1.5 sm:max-w-none sm:gap-1 sm:px-3.5 sm:py-2"
          style={{ opacity: settings.hud.uiTransparency / 100 }}
        >
          <div className="flex flex-wrap items-baseline gap-1.5 sm:gap-2">
            <h1 className="font-display text-sm font-bold tracking-wide text-amber-100 sm:text-base">
              REALAMOR
            </h1>
            <span className="font-mono-num text-[10px] text-slate-300 sm:text-[11px] sm:text-slate-400">
              {hud.isNight ? 'Night' : 'Day'}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="font-mono-num text-[10px] text-amber-300 sm:text-[11px]">{hud.coins}g</span>
            <span aria-hidden="true" className="hidden text-slate-600 md:inline">·</span>
            <span className="font-mono-num hidden text-[11px] text-slate-400 md:inline">{hud.defense} DEF</span>
            <span aria-hidden="true" className="hidden text-slate-600 md:inline">·</span>
            <span className="font-mono-num hidden text-[11px] text-amber-200 md:inline">{hud.critChance}% CRIT</span>
            {settings.hud.showFps && (
              <>
                <span aria-hidden="true" className="hidden text-slate-600 sm:inline">·</span>
                <span className="font-mono-num hidden text-[11px] text-[#57C995] sm:inline">{hud.fps} FPS</span>
              </>
            )}
            {settings.hud.showPing && hud.pingMs > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono-num text-[11px] text-[#66D9E8]">{hud.pingMs}ms</span>
              </>
            )}
            {settings.hud.showClock && (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono-num text-[10px] text-slate-300">
                  {formatClockLocale(new Date(), settings.language.clock24h, settings.language.numberFormat)}
                </span>
              </>
            )}
            {settings.hud.showCoordinates && (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="font-mono-num text-[10px] text-slate-400">
                  {hud.playerTileX},{hud.playerTileY}
                </span>
              </>
            )}
            {hud.petName && (
              <>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-[11px] text-emerald-300">{hud.petName}</span>
              </>
            )}
          </div>

          {settings.hud.showHealth && (
            <div className="flex items-center gap-2" style={{ opacity: settings.hud.healthOpacity / 100 }}>
              <div
                className="h-2.5 w-32 overflow-hidden rounded-sm bg-slate-800 sm:w-40"
                role="progressbar"
                aria-valuenow={hud.hp}
                aria-valuemin={0}
                aria-valuemax={hud.maxHp}
                aria-label="Player health"
              >
                <div
                  className="h-full bg-rose-500 transition-[width] duration-150"
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <span className="font-mono-num text-xs font-semibold text-slate-100">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
          )}

          {settings.hud.showMana && (
            <div className="flex items-center gap-2" style={{ opacity: settings.hud.manaOpacity / 100 }}>
              <div
                className="h-1.5 w-32 overflow-hidden rounded-sm bg-slate-800 sm:w-40"
                role="progressbar"
                aria-valuenow={hud.mana}
                aria-valuemin={0}
                aria-valuemax={hud.maxMana}
                aria-label="Player mana"
              >
                <div
                  className="h-full bg-sky-400 transition-[width] duration-150"
                  style={{ width: `${manaPct}%` }}
                />
              </div>
              <span className="font-mono-num text-[10px] text-sky-300">
                {hud.mana}/{hud.maxMana} MP
              </span>
            </div>
          )}

          {hud.activeEvent !== 'none' && (
            <div className="font-mono-num text-[10px] font-medium text-amber-300">
              {EVENT_LABELS[hud.activeEvent]} · {hud.eventTimeLeft}s
            </div>
          )}
        </div>

        {/* Top-right: Utility controls (compact 4-button bar on mobile, full 12-button bar on desktop) */}
        <div className="flex shrink-0 flex-col items-end gap-2">
          <div className="pointer-events-auto clay-hud-dock flex items-center gap-0.5 p-1">
            {/* Compact Mobile Controls (< lg) */}
            <div className="flex items-center gap-0.5 lg:hidden">
              <button
                type="button"
                onClick={onOpenInventory}
                title="Backpack & Crafting"
                aria-label="Open backpack and crafting"
                className="landscape-toolbar-btn flex h-9 w-9 items-center justify-center rounded-xl text-amber-300 hover:bg-slate-700/80"
              >
                <Backpack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu((v) => !v);
                  setShowBossMenu(false);
                  setShowControls(false);
                }}
                title="More actions"
                aria-label="More actions"
                className={`landscape-toolbar-btn flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                  showMoreMenu ? 'bg-slate-700 text-white' : 'text-slate-200 hover:bg-slate-700/80'
                }`}
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                title="Settings & HUD Editor"
                aria-label="Open settings"
                className="landscape-toolbar-btn flex h-9 w-9 items-center justify-center rounded-xl text-sky-300 hover:bg-slate-700/80"
              >
                <Settings className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenMenu}
                title="World Menu"
                aria-label="Open world menu"
                className="landscape-toolbar-btn flex h-9 w-9 items-center justify-center rounded-xl text-slate-200 hover:bg-slate-700/80"
              >
                <Menu className="h-4 w-4" />
              </button>
            </div>

            {/* Full Desktop Toolbar (lg+) */}
            <div className="hidden items-center gap-0.5 lg:flex">
            <button
              type="button"
              onClick={onOpenInventory}
              title="Backpack & Crafting (E)"
              aria-label="Open backpack and crafting"
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-slate-700/80"
            >
              <Backpack className="h-4 w-4 text-amber-300" />
            </button>
            <button
              type="button"
              onClick={onToggleMount}
              title="Toggle Ember Strider Mount (M)"
              aria-label="Toggle mount"
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                hud.mounted
                  ? 'bg-amber-500/25 text-amber-300'
                  : 'text-slate-200 hover:bg-slate-700/80'
              }`}
            >
              <Compass className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenCharacter}
              title="Character & Combat Class"
              aria-label="Open character customization"
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-slate-700/80"
            >
              <User className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleTime}
              title={hud.isNight ? 'Switch to Day' : 'Switch to Night'}
              aria-label="Toggle day and night"
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-slate-700/80"
            >
              {hud.isNight ? (
                <Moon className="h-4 w-4 text-sky-300" />
              ) : (
                <Sun className="h-4 w-4 text-amber-300" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowBossMenu((v) => !v);
                setShowControls(false);
              }}
              title="Boss encounters"
              aria-label="Open boss summon panel"
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                showBossMenu || hud.activeBoss
                  ? 'bg-rose-500/25 text-rose-300'
                  : 'text-slate-200 hover:bg-slate-700/80'
              }`}
            >
              <Skull className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onRespawn}
              title="Respawn at surface (R)"
              aria-label="Respawn at surface"
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-slate-700/80"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowWorldModal(true)}
              title="Generate new world"
              aria-label="Generate new world"
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-slate-700/80"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleDebug}
              title="Toggle debug overlay (F3)"
              aria-label="Toggle debug overlay"
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                hud.debugEnabled
                  ? 'bg-amber-500/25 text-amber-300'
                  : 'text-slate-200 hover:bg-slate-700/80'
              }`}
            >
              <Bug className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowControls((v) => !v);
                setShowBossMenu(false);
              }}
              title="Show controls"
              aria-label="Show controls"
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                showControls
                  ? 'bg-slate-700 text-white'
                  : 'text-slate-200 hover:bg-slate-700/80'
              }`}
            >
              <HelpCircle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              title={hud.muted ? 'Unmute audio' : 'Mute audio'}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-slate-700/80"
            >
              {hud.muted ? (
                <VolumeX className="h-4 w-4 text-slate-400" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings & HUD Editor"
              aria-label="Open settings"
              className="flex h-8 w-8 items-center justify-center rounded-md text-[#66D9E8] transition-colors hover:bg-slate-700/80"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenMenu}
              title="World Menu: Saves, Achievements, Events, Co-op (Esc)"
              aria-label="Open world menu"
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-200 transition-colors hover:bg-slate-700/80"
            >
              <Menu className="h-4 w-4" />
            </button>
            </div>
          </div>

          {settings.hud.showMinimap && (
            <div style={{ opacity: settings.hud.minimapOpacity / 100 }}>
              <Minimap
                onCanvasReady={onMinimapReady}
                biomeName={hud.biomeName}
                layerName={hud.layerName}
                depthMeters={hud.depthMeters}
              />
            </div>
          )}
        </div>
      </div>

      {/* Contextual NPC interact prompt */}
      {hud.nearbyNpcName && (
        <button
          type="button"
          onClick={onInteractNpc}
          className="fixed bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-md border border-amber-400/70 bg-[#0d131c]/95 px-3.5 py-1.5 text-xs font-medium text-amber-200 shadow-lg transition-colors hover:bg-slate-800"
        >
          Press <span className="font-mono-num font-bold text-white">F</span> to talk to{' '}
          {hud.nearbyNpcName}
        </button>
      )}

      {/* Transient status notice */}
      {hud.notice && (
        <div
          key={hud.notice.id}
          className={`pointer-events-none fixed left-1/2 z-30 -translate-x-1/2 rounded-md border px-3 py-1.5 text-xs font-medium shadow-lg backdrop-blur-sm ${
            hud.activeBoss ? 'top-20' : 'top-16'
          } ${
            hud.notice.tone === 'warn'
              ? 'border-amber-500/60 bg-[#1f160a]/90 text-amber-200'
              : 'border-slate-700/80 bg-[#0d131c]/90 text-slate-100'
          }`}
        >
          {hud.notice.message}
        </div>
      )}

      {/* Mobile More Actions dropdown */}
      {showMoreMenu && (
        <div className="clay-panel-dark mobile-scroll fixed top-16 right-2 z-40 grid max-h-[76dvh] w-56 grid-cols-3 gap-2 p-3 text-[11px] font-bold text-slate-100 lg:hidden">
          <button
            type="button"
            onClick={() => { onToggleMount(); setShowMoreMenu(false); }}
            className={`clay-btn flex flex-col items-center gap-1 rounded-xl p-2 ${hud.mounted ? 'bg-amber-500/25 text-amber-300' : 'bg-slate-800/80'}`}
          >
            <Compass className="h-4 w-4" /> Mount
          </button>
          <button
            type="button"
            onClick={() => { onOpenCharacter(); setShowMoreMenu(false); }}
            className="clay-btn flex flex-col items-center gap-1 rounded-xl bg-slate-800/80 p-2"
          >
            <User className="h-4 w-4" /> Hero
          </button>
          <button
            type="button"
            onClick={() => { onToggleTime(); setShowMoreMenu(false); }}
            className="clay-btn flex flex-col items-center gap-1 rounded-xl bg-slate-800/80 p-2"
          >
            {hud.isNight ? <Moon className="h-4 w-4 text-sky-300" /> : <Sun className="h-4 w-4 text-amber-300" />}
            {hud.isNight ? 'Day' : 'Night'}
          </button>
          <button
            type="button"
            onClick={() => { setShowBossMenu(true); setShowMoreMenu(false); }}
            className="clay-btn flex flex-col items-center gap-1 rounded-xl bg-slate-800/80 p-2 text-rose-300"
          >
            <Skull className="h-4 w-4" /> Boss
          </button>
          <button
            type="button"
            onClick={() => { onRespawn(); setShowMoreMenu(false); }}
            className="clay-btn flex flex-col items-center gap-1 rounded-xl bg-slate-800/80 p-2"
          >
            <RotateCcw className="h-4 w-4" /> Spawn
          </button>
          <button
            type="button"
            onClick={() => { setShowWorldModal(true); setShowMoreMenu(false); }}
            className="clay-btn flex flex-col items-center gap-1 rounded-xl bg-slate-800/80 p-2"
          >
            <RefreshCw className="h-4 w-4" /> World
          </button>
          <button
            type="button"
            onClick={() => { onToggleMute(); setShowMoreMenu(false); }}
            className="clay-btn flex flex-col items-center gap-1 rounded-xl bg-slate-800/80 p-2"
          >
            {hud.muted ? <VolumeX className="h-4 w-4 text-slate-400" /> : <Volume2 className="h-4 w-4" />}
            {hud.muted ? 'Unmute' : 'Mute'}
          </button>
          <button
            type="button"
            onClick={() => { onToggleDebug(); setShowMoreMenu(false); }}
            className={`clay-btn flex flex-col items-center gap-1 rounded-xl p-2 ${hud.debugEnabled ? 'bg-amber-500/25 text-amber-300' : 'bg-slate-800/80'}`}
          >
            <Bug className="h-4 w-4" /> Debug
          </button>
          <button
            type="button"
            onClick={() => { setShowControls(true); setShowMoreMenu(false); }}
            className="clay-btn flex flex-col items-center gap-1 rounded-xl bg-slate-800/80 p-2"
          >
            <HelpCircle className="h-4 w-4" /> Help
          </button>
        </div>
      )}

      {/* Boss Summon drawer */}
      {showBossMenu && (
        <div className="clay-panel-dark mobile-scroll fixed top-16 right-3 z-40 max-h-[76dvh] w-[min(320px,92vw)] p-4 text-xs text-slate-200">
          <div className="mb-3 flex items-center justify-between border-b border-slate-700/70 pb-2">
            <h2 className="font-display text-sm font-semibold text-white">Boss Encounters</h2>
            <button
              type="button"
              onClick={() => setShowBossMenu(false)}
              aria-label="Close boss panel"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex flex-col gap-2.5">
            {BOSS_LIST.map((boss) => (
              <div
                key={boss.id}
                className="flex items-center justify-between gap-3 rounded-md border border-slate-700/70 bg-slate-900/75 p-2.5"
              >
                <div className="min-w-0">
                  <div className="font-display text-xs font-semibold text-slate-100">
                    {boss.name}
                  </div>
                  <div className="font-mono-num text-[10px] text-slate-400">
                    {boss.hp} HP · {boss.defense} DEF · {boss.habitatText}
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-slate-500">
                    {boss.summonRecipeText}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(hud.activeBoss)}
                  onClick={() => {
                    onSummonBoss(boss.id);
                    setShowBossMenu(false);
                  }}
                  className="shrink-0 rounded-md bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Summon
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Controls popover */}
      {showControls && (
        <div className="clay-panel-dark mobile-scroll fixed top-16 right-3 z-40 max-h-[76dvh] w-[min(320px,92vw)] p-4 text-xs text-slate-200">
          <div className="mb-2.5 flex items-center justify-between border-b border-slate-700/70 pb-2">
            <h2 className="font-display text-sm font-semibold text-white">Controls</h2>
            <button
              type="button"
              onClick={() => setShowControls(false)}
              aria-label="Close controls"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
            <span className="font-mono-num text-amber-300">A / D</span>
            <span>Move left & right</span>
            <span className="font-mono-num text-amber-300">Shift</span>
            <span>Sprint faster</span>
            <span className="font-mono-num text-amber-300">Space / W</span>
            <span>Double jump & hold to glide with Wings</span>
            <span className="font-mono-num text-amber-300">G</span>
            <span>Fire grappling hook at cursor</span>
            <span className="font-mono-num text-amber-300">Left Click</span>
            <span>Mine, attack, bow, staff, fish, harvest</span>
            <span className="font-mono-num text-amber-300">Right Click</span>
            <span>Place blocks, plant seeds, use crystals/heal</span>
            <span className="font-mono-num text-amber-300">E / Tab</span>
            <span>Backpack, Equipment & Crafting</span>
            <span className="font-mono-num text-amber-300">M</span>
            <span>Toggle Ember Strider mount</span>
            <span className="font-mono-num text-amber-300">F</span>
            <span>Talk to Bram, Mira, or Lyra (Stylist)</span>
            <span className="font-mono-num text-amber-300">Esc</span>
            <span>World Menu (Saves, Achievements, Co-op)</span>
            <span className="font-mono-num text-amber-300">1–9, 0 / Wheel</span>
            <span>Select hotbar slot</span>
            <span className="font-mono-num text-amber-300">+ / -</span>
            <span>Zoom camera in / out</span>
            <span className="font-mono-num text-amber-300">R / F3</span>
            <span>Surface respawn / debug overlay</span>
          </div>
        </div>
      )}

      {/* New World Seed modal */}
      {showWorldModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleGenerate}
            className="w-full max-w-sm rounded-lg border border-slate-700 bg-[#0e1520] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">Generate New World</h2>
              <button
                type="button"
                onClick={() => setShowWorldModal(false)}
                aria-label="Close modal"
                className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs text-slate-400">
              Enter a numeric seed for reproducible terrain, or leave blank for a random world.
            </p>
            <input
              type="text"
              inputMode="numeric"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value.replace(/[^\d]/g, '').slice(0, 10))}
              placeholder={`Random (current: ${hud.seed})`}
              className="font-mono-num mb-4 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              autoFocus
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowWorldModal(false)}
                className="rounded-md px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                Create World
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
