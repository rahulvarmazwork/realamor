/**
 * Realamor root component.
 * Flow: AuthScreen (Guest / Create Account / Login)
 *    -> MainMenuScreen (Play Solo, Play Online, Friends, Achievements, Missions, Profile, Settings)
 *    -> CharacterSelectScreen / WorldSelectScreen / MultiplayerLobbyModal
 *    -> Live Canvas 2D GameEngine with real-time WebSocket room sync, chat, Settings & HUD Editor.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import type { BossId } from './data/bosses';
import type { CharacterAppearance } from './data/classes';
import type { EquipSlot } from './data/items';
import type { ActionButtonId, VeyloriaSettings } from './data/settings';
import { GameEngine, type HudSnapshot } from './engine/gameEngine';
import type { NpcEntity } from './entities/npcs';
import type { WorldEventKind } from './systems/activities';
import {
  onlineClient,
  type MultiplayerRoomSummary,
  type OnlineNotification,
  type OnlineUser,
  type RoomChatMessage,
} from './systems/onlineClient';
import {
  createWorldMeta,
  deleteCharacter,
  deleteWorldMeta,
  listCharacters,
  listWorlds,
  saveCharacter,
  touchWorldPlayed,
  type SavedCharacter,
  type SavedWorldMeta,
} from './systems/profileStore';
import { applyAccessibilityCss, loadSettings, saveSettings } from './systems/settingsStore';
import { AchievementsModal } from './ui/AchievementsModal';
import { AuthScreen } from './ui/AuthScreen';
import { BossBar } from './ui/BossBar';
import { CharacterModal } from './ui/CharacterModal';
import { CharacterSelectScreen } from './ui/CharacterSelectScreen';
import { DebugOverlay } from './ui/DebugOverlay';
import { FriendsModal } from './ui/FriendsModal';
import { Hotbar } from './ui/Hotbar';
import { HubMenuModal } from './ui/HubMenuModal';
import { Hud } from './ui/Hud';
import { HudEditorOverlay } from './ui/HudEditorOverlay';
import { InventoryModal } from './ui/InventoryModal';
import { MainMenuScreen } from './ui/MainMenuScreen';
import { MissionsModal } from './ui/MissionsModal';
import { MultiplayerLobbyModal } from './ui/MultiplayerLobbyModal';
import { NpcShopModal } from './ui/NpcShopModal';
import { ProfileModal } from './ui/ProfileModal';
import { SettingsModal } from './ui/SettingsModal';
import { TouchControls } from './ui/TouchControls';
import { WorldSelectScreen } from './ui/WorldSelectScreen';
import type { WorldEvilId, WorldSizeId } from './world/chunks';

type AppScreen = 'auth' | 'menu' | 'characters' | 'worlds' | 'playing';
type ActiveModal =
  | 'none'
  | 'inventory'
  | 'character'
  | 'npc'
  | 'menu'
  | 'settings'
  | 'friends'
  | 'profile'
  | 'missions'
  | 'achievements'
  | 'lobby';

export default function App() {
  const [user, setUser] = useState<OnlineUser | null>(null);
  const [screen, setScreen] = useState<AppScreen>('auth');
  const [settings, setSettings] = useState<VeyloriaSettings>(() => loadSettings());
  const [hudEditorOpen, setHudEditorOpen] = useState(false);

  const [characters, setCharacters] = useState<SavedCharacter[]>([]);
  const [worlds, setWorlds] = useState<SavedWorldMeta[]>([]);
  const [activeChar, setActiveChar] = useState<SavedCharacter | null>(null);
  const [activeWorld, setActiveWorld] = useState<SavedWorldMeta | null>(null);
  const [activeRoom, setActiveRoom] = useState<MultiplayerRoomSummary | null>(null);
  const [pendingFlow, setPendingFlow] = useState<'solo' | 'online'>('solo');

  const [chatMessages, setChatMessages] = useState<RoomChatMessage[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const pendingTileDeltasRef = useRef<Array<[number, number, number]>>([]);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [modal, setModal] = useState<ActiveModal>('none');
  const [activeNpc, setActiveNpc] = useState<NpcEntity | null>(null);

  // Persist & apply settings globally
  useEffect(() => {
    saveSettings(settings);
    applyAccessibilityCss(settings);
    engineRef.current?.applySettings(settings);
  }, [settings]);

  // Wire real-time WebSocket event handlers
  useEffect(() => {
    onlineClient.onUserChange = (nextUser) => setUser(nextUser);
    onlineClient.onNotification = (notif: OnlineNotification) => {
      setToast(notif.message);
      window.setTimeout(() => setToast(null), 3500);
    };
    onlineClient.onRoomInit = (payload) => {
      pendingTileDeltasRef.current = payload.tileDeltas;
      setChatMessages(payload.chat);
      engineRef.current?.applyOnlineTileDeltas(payload.tileDeltas);
      for (const peer of payload.peers) {
        engineRef.current?.coop.upsertOnlinePeer(peer);
      }
    };
    onlineClient.onPeerState = (peer) => {
      engineRef.current?.coop.upsertOnlinePeer(peer);
    };
    onlineClient.onPeerLeft = (uid) => {
      engineRef.current?.coop.removeOnlinePeer(uid);
    };
    onlineClient.onPeerJoined = ({ username }) => {
      setToast(`${username} joined the realm!`);
      window.setTimeout(() => setToast(null), 2600);
    };
    onlineClient.onTileUpdate = (tx, ty, tileId) => {
      engineRef.current?.applyRemoteTile(tx, ty, tileId);
    };
    onlineClient.onChatMessage = (msg) => {
      setChatMessages((prev) => [...prev.slice(-49), msg]);
    };
    onlineClient.onPresenceUpdate = () => {
      void onlineClient.refreshMe();
    };
    return () => {
      onlineClient.onRoomInit = undefined;
      onlineClient.onPeerState = undefined;
      onlineClient.onPeerLeft = undefined;
      onlineClient.onPeerJoined = undefined;
      onlineClient.onTileUpdate = undefined;
      onlineClient.onChatMessage = undefined;
      onlineClient.onPresenceUpdate = undefined;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setModalOpen(modal !== 'none' || hudEditorOpen);
  }, [modal, hudEditorOpen]);

  useEffect(() => {
    if (screen !== 'playing' || !activeChar || !activeWorld) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(
      canvas,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onToggleInventory: () => {
          setModal((m) => (m === 'inventory' ? 'none' : 'inventory'));
        },
        onToggleMenu: () => {
          setModal((m) => (m === 'none' ? 'menu' : 'none'));
        },
        onInteractNpc: (npc) => {
          if (npc.id === 'stylist') setModal('character');
          else {
            setActiveNpc(npc);
            setModal('npc');
          }
        },
      },
      {
        appearance: activeChar.appearance,
        worldSize: activeWorld.sizeId,
        evilId: activeWorld.evilId,
        seed: activeWorld.seed,
        lifeCrystalBonus: activeChar.lifeCrystalBonus,
        lifeFruitBonus: activeChar.lifeFruitBonus,
        manaCrystalBonus: activeChar.manaCrystalBonus,
        onlineRoomId: activeRoom?.id,
        initialTileDeltas: pendingTileDeltasRef.current,
        settings,
      }
    );
    engineRef.current = engine;
    if (activeRoom) {
      onlineClient.joinWsRoom(activeRoom.id);
    } else {
      touchWorldPlayed(activeWorld.id);
    }
    return () => {
      if (activeRoom) onlineClient.leaveWsRoom();
      pendingTileDeltasRef.current = [];
      engine.destroy();
      engineRef.current = null;
      setHud(null);
      setModal('none');
      setActiveNpc(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, activeChar, activeWorld, activeRoom]);

  const handleAuthenticated = useCallback((u: OnlineUser) => {
    setUser(u);
    const chars = listCharacters(u.id);
    setCharacters(chars);
    setWorlds(listWorlds(u.id));
    if (chars.length > 0) setActiveChar(chars[0]);
    setScreen('menu');
  }, []);

  const handleSignOut = useCallback(async () => {
    await onlineClient.logout();
    setUser(null);
    setActiveChar(null);
    setActiveWorld(null);
    setActiveRoom(null);
    setScreen('auth');
    setModal('none');
  }, []);

  const handleEnterRoom = useCallback(
    (room: MultiplayerRoomSummary) => {
      if (!user) return;
      let char = activeChar;
      if (!char) {
        const list = listCharacters(user.id);
        char =
          list[0] ??
          saveCharacter(user.id, {
            name: user.username.slice(0, 14),
            classId: 'vanguard',
            hairStyle: 'classic',
            hairColor: '#5c3b24',
            skinColor: '#f0c49b',
            eyeStyle: 'standard',
            eyeColor: '#2563eb',
            shirtColor: '#2563eb',
            undershirtColor: '#e2e8f0',
            pantsColor: '#334155',
            helmetColor: '#94a3b8',
            vanityOutfit: 'explorer',
            tunicColor: '#2563eb',
          });
        setActiveChar(char);
        setCharacters(listCharacters(user.id));
      }
      setActiveRoom(room);
      setActiveWorld({
        id: room.id,
        accountId: user.id,
        name: room.name,
        seed: room.seed,
        sizeId: room.worldSize,
        evilId: room.evilId,
        createdAt: room.createdAt,
        lastPlayedAt: Date.now(),
      });
      setModal('none');
      setScreen('playing');
    },
    [user, activeChar]
  );

  const handleMinimapReady = useCallback((el: HTMLCanvasElement | null) => engineRef.current?.setMinimapCanvas(el), []);
  const handleSelectSlot = useCallback((i: number) => engineRef.current?.selectHotbarSlot(i), []);
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const handleToggleDebug = useCallback(() => engineRef.current?.toggleDebug(), []);
  const handleToggleTime = useCallback(() => engineRef.current?.toggleTimeOfDay(), []);
  const handleToggleMount = useCallback(() => engineRef.current?.toggleMount(), []);
  const handleSummonBoss = useCallback((id: BossId) => engineRef.current?.summonBoss(id), []);
  const handleRespawn = useCallback(() => engineRef.current?.respawnPlayer(), []);
  const handleNewWorld = useCallback((seed?: number) => engineRef.current?.regenerateWorld(seed), []);
  const handleTouchInput = useCallback((p: 'left' | 'right' | 'jump', a: boolean) => engineRef.current?.setTouchInput(p, a), []);
  const handleToggleTouchMode = useCallback(() => engineRef.current?.toggleTouchMode(), []);
  const handleTouchAction = useCallback((act: ActionButtonId) => engineRef.current?.performTouchAction(act), []);
  const handleSwap = useCallback((a: number, b: number) => engineRef.current?.swapInventorySlots(a, b), []);
  const handleSplit = useCallback((i: number) => engineRef.current?.splitInventorySlot(i), []);
  const handleEquip = useCallback((i: number) => engineRef.current?.equipItemFromSlot(i), []);
  const handleUnequip = useCallback((s: EquipSlot) => engineRef.current?.unequipItem(s), []);
  const handleCraft = useCallback((id: string) => engineRef.current?.craft(id), []);
  const handleBuy = useCallback((id: string, p: number) => engineRef.current?.buyNpcItem(id, p), []);
  const handleSell = useCallback((i: number) => engineRef.current?.sellItemFromSlot(i), []);
  const handleTriggerEvent = useCallback((k: WorldEventKind) => engineRef.current?.triggerWorldEvent(k), []);

  const handleInteractNpc = useCallback(() => {
    const npc = engineRef.current?.getNearbyNpc();
    if (!npc) return;
    if (npc.id === 'stylist') setModal('character');
    else {
      setActiveNpc(npc);
      setModal('npc');
    }
  }, []);

  const handleSaveAppearance = useCallback(
    (next: CharacterAppearance) => {
      engineRef.current?.updateAppearance(next);
      if (user && activeChar) {
        const updated = saveCharacter(user.id, next, activeChar.id);
        setActiveChar((prev) => (prev ? { ...prev, appearance: updated.appearance } : prev));
      }
    },
    [user, activeChar]
  );

  const sendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onlineClient.sendChat(chatInput.trim());
    setChatInput('');
  };

  // Global toast + shared modals helper
  const sharedModals = (
    <>
      {toast && (
        <div className="pointer-events-none fixed top-4 left-1/2 z-[80] -translate-x-1/2 rounded-xl border border-[#66D9E8]/60 bg-[#18263A]/95 px-4 py-2 text-xs font-medium text-[#F4F6FA] shadow-2xl">
          {toast}
        </div>
      )}
      {modal === 'settings' && (
        <SettingsModal
          settings={settings}
          onChange={setSettings}
          onOpenHudEditor={() => setHudEditorOpen(true)}
          onClose={() => setModal('none')}
        />
      )}
      {hudEditorOpen && (
        <HudEditorOverlay
          settings={settings}
          onChange={setSettings}
          onClose={() => setHudEditorOpen(false)}
        />
      )}
      {modal === 'friends' && user && (
        <FriendsModal
          user={user}
          activeRoomId={activeRoom?.id ?? null}
          onUserUpdated={setUser}
          onJoinRoom={(rid) => {
            void onlineClient.joinRoomHttp({ roomId: rid }).then(handleEnterRoom).catch(() => {});
          }}
          onClose={() => setModal('none')}
        />
      )}
      {modal === 'profile' && user && (
        <ProfileModal user={user} onUserUpdated={setUser} onClose={() => setModal('none')} />
      )}
      {modal === 'missions' && user && (
        <MissionsModal user={user} onUserUpdated={setUser} onClose={() => setModal('none')} />
      )}
      {modal === 'achievements' && user && (
        <AchievementsModal user={user} onClose={() => setModal('none')} />
      )}
      {modal === 'lobby' && user && (
        <MultiplayerLobbyModal
          user={user}
          onEnterRoom={handleEnterRoom}
          onClose={() => setModal('none')}
        />
      )}
    </>
  );

  if (screen === 'auth' || !user) {
    return (
      <>
        <AuthScreen onAuthenticated={handleAuthenticated} />
        {sharedModals}
      </>
    );
  }

  if (screen === 'menu') {
    return (
      <>
        <MainMenuScreen
          user={user}
          settings={settings}
          onPlaySolo={() => {
            setPendingFlow('solo');
            setScreen('characters');
          }}
          onPlayOnline={() => {
            setPendingFlow('online');
            setModal('lobby');
          }}
          onOpenFriends={() => setModal('friends')}
          onOpenAchievements={() => setModal('achievements')}
          onOpenMissions={() => setModal('missions')}
          onOpenProfile={() => setModal('profile')}
          onOpenSettings={() => setModal('settings')}
          onSignOut={() => void handleSignOut()}
        />
        {sharedModals}
      </>
    );
  }

  if (screen === 'characters') {
    const localAcc = {
      id: user.id,
      email: user.email || 'guest@realamor',
      displayName: user.username,
      isGuest: user.isGuest,
      lastLoginAt: Date.now(),
    };
    return (
      <>
        <CharacterSelectScreen
          account={localAcc}
          characters={characters}
          onCreateCharacter={(appearance) => {
            const created = saveCharacter(user.id, appearance);
            setCharacters(listCharacters(user.id));
            return created;
          }}
          onDeleteCharacter={(charId) => {
            deleteCharacter(charId);
            setCharacters(listCharacters(user.id));
          }}
          onSelectCharacter={(char) => {
            setActiveChar(char);
            if (pendingFlow === 'online') {
              setScreen('menu');
              setModal('lobby');
            } else {
              setWorlds(listWorlds(user.id));
              setScreen('worlds');
            }
          }}
          onSignOut={() => setScreen('menu')}
        />
        {sharedModals}
      </>
    );
  }

  if (screen === 'worlds' || !activeChar) {
    return (
      <>
        <WorldSelectScreen
          character={activeChar!}
          worlds={worlds}
          onCreateWorld={(name: string, sizeId: WorldSizeId, evilId: WorldEvilId, seed?: number) => {
            const created = createWorldMeta(user.id, name, sizeId, evilId, seed);
            setWorlds(listWorlds(user.id));
            return created;
          }}
          onDeleteWorld={(worldId) => {
            deleteWorldMeta(worldId);
            setWorlds(listWorlds(user.id));
          }}
          onSelectWorld={(worldMeta) => {
            setActiveRoom(null);
            setActiveWorld(worldMeta);
            setScreen('playing');
          }}
          onBack={() => setScreen('characters')}
        />
        {sharedModals}
      </>
    );
  }

  return (
    <div className="relative h-[100dvh] w-full max-w-full overflow-hidden bg-[#0b1017]">
      <canvas
        ref={canvasRef}
        className="pixelated block h-full w-full cursor-crosshair touch-none"
        aria-label="Realamor game canvas"
      />

      {hud && (
        <>
          <Hud
            hud={hud}
            settings={settings}
            onMinimapReady={handleMinimapReady}
            onToggleMute={handleToggleMute}
            onToggleDebug={handleToggleDebug}
            onToggleTime={handleToggleTime}
            onToggleMount={handleToggleMount}
            onOpenInventory={() => setModal('inventory')}
            onOpenCharacter={() => setModal('character')}
            onOpenSettings={() => setModal('settings')}
            onOpenMenu={() => setModal('menu')}
            onInteractNpc={handleInteractNpc}
            onSummonBoss={handleSummonBoss}
            onRespawn={handleRespawn}
            onNewWorld={handleNewWorld}
          />

          {activeRoom && (
            <div className="fixed bottom-28 left-2 z-30 flex flex-col gap-1.5 sm:bottom-24 sm:left-3">
              {chatOpen && (
                <div className="flex h-52 w-72 flex-col overflow-hidden rounded-xl border border-[#66D9E8]/40 bg-[#101827]/92 text-xs text-[#F4F6FA] shadow-2xl">
                  <div className="flex items-center justify-between border-b border-[#21334A] bg-[#18263A] px-2.5 py-1.5">
                    <span className="font-mono-num text-[10px] font-bold text-[#66D9E8]">
                      Room {activeRoom.code} · {hud.peerCount + 1}/5
                    </span>
                    <button type="button" onClick={() => setChatOpen(false)} className="text-[#AAB8CA] hover:text-white">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="veyloria-scroll flex-1 overflow-y-auto p-2 text-[11px]">
                    {chatMessages.map((m) => (
                      <div key={m.id} className="mb-1">
                        <span className="font-semibold text-[#66D9E8]">{m.username}: </span>
                        <span>{m.text}</span>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={sendChat} className="flex border-t border-[#21334A]">
                    <input
                      type="text"
                      maxLength={200}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Chat…"
                      className="flex-1 bg-transparent px-2.5 py-1.5 text-[11px] text-white focus:outline-none"
                    />
                    <button type="submit" className="px-2.5 text-[#66D9E8] hover:text-white">
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              )}
              <button
                type="button"
                onClick={() => setChatOpen((v) => !v)}
                className="flex w-fit items-center gap-1.5 rounded-lg border border-[#A78BFA]/50 bg-[#18263A]/90 px-2.5 py-1.5 text-[11px] font-semibold text-[#A78BFA] shadow-lg"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {activeRoom.code} ({hud.peerCount + 1}/5)
              </button>
            </div>
          )}

          {settings.hud.showBossBar && hud.activeBoss && <BossBar boss={hud.activeBoss} />}
          {hud.debugEnabled && hud.debug && <DebugOverlay debug={hud.debug} />}

          {!hudEditorOpen && (
            <TouchControls
              mode={hud.touchMode}
              settings={settings}
              onSetInput={handleTouchInput}
              onToggleMode={handleToggleTouchMode}
              onAction={handleTouchAction}
            />
          )}

          {!settings.hud.hideHudTemporarily && (
            <div style={{ opacity: settings.hud.inventoryOpacity / 100 }}>
              <Hotbar
                slots={hud.hotbar}
                selectedSlot={hud.selectedSlot}
                selectedName={hud.selectedName}
                onSelect={handleSelectSlot}
                hp={hud.hp}
                maxHp={hud.maxHp}
                mana={hud.mana}
                maxMana={hud.maxMana}
                defense={hud.defense}
                coins={hud.coins}
                showHealth={settings.hud.showHealth}
                showMana={settings.hud.showMana}
                healthOpacity={settings.hud.healthOpacity}
                manaOpacity={settings.hud.manaOpacity}
              />
            </div>
          )}

          {modal === 'inventory' && (
            <InventoryModal
              inventory={hud.inventory}
              equipment={hud.equipment}
              nearbyStations={hud.nearbyStations}
              defense={hud.defense}
              canGlide={hud.canGlide}
              coins={hud.coins}
              onSwap={handleSwap}
              onSplit={handleSplit}
              onEquip={handleEquip}
              onUnequip={handleUnequip}
              onCraft={handleCraft}
              onClose={() => setModal('none')}
            />
          )}

          {modal === 'character' && (
            <CharacterModal
              appearance={hud.appearance}
              onSave={handleSaveAppearance}
              onClose={() => setModal('none')}
            />
          )}

          {modal === 'npc' && activeNpc && (
            <NpcShopModal
              npc={activeNpc}
              coins={hud.coins}
              inventory={hud.inventory}
              onBuy={handleBuy}
              onSell={handleSell}
              onClose={() => setModal('none')}
            />
          )}

          {modal === 'menu' && (
            <HubMenuModal
              hud={hud}
              onListSaves={() => engineRef.current?.listSaves() ?? Promise.resolve([])}
              onSaveSlot={(slot) => engineRef.current?.saveToSlot(slot) ?? Promise.resolve(false)}
              onLoadSlot={(slot) => engineRef.current?.loadFromSlot(slot) ?? Promise.resolve(false)}
              onDeleteSlot={(slot) => engineRef.current?.deleteSlot(slot) ?? Promise.resolve(false)}
              onTriggerEvent={handleTriggerEvent}
              onToggleCoop={() => engineRef.current?.toggleCoop()}
              onSetVolume={(v) => engineRef.current?.setVolume(v)}
              onToggleAmbient={() => engineRef.current?.toggleAmbientMusic()}
              onToggleWeather={() => engineRef.current?.toggleWeather()}
              onSetZoom={(z) => engineRef.current?.setZoom(z)}
              onSwitchWorld={() => {
                setActiveRoom(null);
                setScreen('menu');
              }}
              onSwitchCharacter={() => setScreen('characters')}
              onSignOut={() => void handleSignOut()}
              onClose={() => setModal('none')}
            />
          )}
        </>
      )}

      {sharedModals}
    </div>
  );
}
