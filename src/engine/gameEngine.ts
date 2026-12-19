/**
 * Realamora GameEngine orchestrator.
 * Owns world, loop, camera, player, input, audio, inventory, crafting, mining, drops,
 * particles, enemies, passive birds/animals, friendly NPCs, bosses, combat FX,
 * activities (fishing/farming/events/weather), achievements, IndexedDB saves, and co-op sync.
 */

import { AudioEngine } from '../core/audio';
import { Camera } from '../core/camera';
import { EventBus } from '../core/events';
import { InputManager } from '../core/input';
import { GameLoop } from '../core/loop';
import { BIOMES, getWorldLayer, type WorldLayerName } from '../data/biomes';
import type { BossId } from '../data/bosses';
import { CLASSES, type CharacterAppearance } from '../data/classes';
import { BIRDS } from '../data/fauna';
import { getItemDef, type EquipSlot } from '../data/items';
import type { ActionButtonId, VeyloriaSettings } from '../data/settings';
import type { CraftingStation } from '../data/recipes';
import { getTileDef, TILE_ID } from '../data/tiles';
import { BossManager } from '../entities/bosses';
import { EnemyManager } from '../entities/enemies';
import { FaunaManager } from '../entities/fauna';
import { ItemDropManager } from '../entities/itemDrop';
import { NpcManager, type NpcEntity } from '../entities/npcs';
import { ParticleSystem } from '../entities/particles';
import { Player } from '../entities/player';
import { CombatEffectsManager } from '../entities/projectiles';
import { GameRenderer } from '../render/renderer';
import { TextureAtlas } from '../render/textures';
import { AchievementTracker } from '../systems/achievements';
import { ActivitiesManager, type WorldEventKind } from '../systems/activities';
import { craftRecipe, getNearbyStations } from '../systems/crafting';
import { INVENTORY_SIZE, Inventory } from '../systems/inventory';
import { MiningSystem, type TargetInfo } from '../systems/mining';
import { CoopSync } from '../systems/multiplayer';
import { onlineClient } from '../systems/onlineClient';
import { triggerHaptic } from '../systems/settingsStore';
import {
  deleteWorldSlot,
  listSaveSlots,
  loadWorldFromSlot,
  saveWorldToSlot,
  type SaveSlotMeta,
} from '../systems/save';
import type { ActiveBossView } from '../ui/BossBar';
import { TILE_SIZE, type World, type WorldEvilId, type WorldSizeId } from '../world/chunks';
import { generateWorld } from '../world/generator';
import { calculateFullWorldLight, recalculateLightRegion } from '../world/lighting';

export interface HotbarSlotView {
  itemId: string;
  name: string;
  count: number;
  iconUrl: string;
  category: string;
  equipSlot?: EquipSlot;
}

export interface DebugSnapshot {
  fps: number;
  frameMs: number;
  visibleChunks: number;
  rebuiltChunks: number;
  totalChunks: number;
  entities: number;
  enemiesCount: number;
  faunaCount: number;
  playerX: number;
  playerY: number;
  biome: string;
  isNight: boolean;
  cursorTileX: number;
  cursorTileY: number;
  cursorTileName: string;
  cursorTileId: number;
  cursorHardness: string;
  cursorLight: number;
  seed: number;
  genMs: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  defense: number;
  critChance: number;
  mounted: boolean;
  canGlide: boolean;
  depthMeters: number;
  layerName: WorldLayerName;
  biomeName: string;
  worldSize: WorldSizeId;
  evilId: WorldEvilId;
  seed: number;
  genMs: number;
  selectedSlot: number;
  selectedName: string;
  hotbar: Array<HotbarSlotView | null>;
  inventory: Array<HotbarSlotView | null>;
  equipment: Record<EquipSlot, HotbarSlotView | null>;
  nearbyStations: CraftingStation[];
  usedInventorySlots: number;
  coins: number;
  muted: boolean;
  volume: number;
  ambientEnabled: boolean;
  weatherEnabled: boolean;
  zoom: number;
  isNight: boolean;
  petName: string | null;
  appearance: CharacterAppearance;
  activeBoss: ActiveBossView | null;
  activeEvent: WorldEventKind;
  eventTimeLeft: number;
  nearbyNpcName: string | null;
  nearbyNpcId: string | null;
  coopEnabled: boolean;
  peerCount: number;
  unlockedAchievements: string[];
  bossKills: string[];
  tilesMined: number;
  currentSaveSlot: number;
  enemyCount: number;
  faunaCount: number;
  touchMode: 'mine' | 'place';
  notice: { message: string; tone: 'info' | 'warn'; id: number } | null;
  debugEnabled: boolean;
  debug: DebugSnapshot | null;
  fps: number;
  playerTileX: number;
  playerTileY: number;
  pingMs: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onToggleInventory?: () => void;
  onToggleMenu?: () => void;
  onInteractNpc?: (npc: NpcEntity) => void;
}

export interface EngineInitialConfig {
  appearance?: CharacterAppearance;
  worldSize?: WorldSizeId;
  evilId?: WorldEvilId;
  seed?: number;
  lifeCrystalBonus?: number;
  lifeFruitBonus?: number;
  manaCrystalBonus?: number;
  onlineRoomId?: string;
  initialTileDeltas?: Array<[number, number, number]>;
  settings?: VeyloriaSettings;
}

const DAY_CYCLE_SEC = 720; // 8 min day (0..480), 4 min night (480..720)
const AUTOSAVE_INTERVAL = 60;

export class GameEngine {
  readonly events = new EventBus();
  readonly audio = new AudioEngine();
  readonly camera = new Camera();
  readonly input = new InputManager();
  readonly atlas = new TextureAtlas();
  readonly inventory: Inventory;
  readonly player = new Player();
  readonly drops = new ItemDropManager();
  readonly particles = new ParticleSystem();
  readonly mining = new MiningSystem();
  readonly enemies = new EnemyManager();
  readonly fauna = new FaunaManager();
  readonly npcs = new NpcManager();
  readonly bosses = new BossManager();
  readonly fx = new CombatEffectsManager();
  readonly activities = new ActivitiesManager();
  readonly achievements = new AchievementTracker();
  readonly coop = new CoopSync();

  world: World;
  private renderer: GameRenderer;
  private loop: GameLoop;
  private minimapCanvas: HTMLCanvasElement | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private callbacks: EngineCallbacks;
  private hudEmitTimer = 0;
  private minimapTimer = 0;
  private autosaveTimer = 0;
  private wispAttackTimer = 0;
  private genMs = 0;
  private timeSec = 90;
  private attackCooldown = 0;
  private summonCooldown = 0;
  private useItemCooldown = 0;
  private debugEnabled = false;
  private modalOpen = false;
  private currentSaveSlot = 1;
  private currentTarget: TargetInfo | null = null;
  private notice: { message: string; tone: 'info' | 'warn'; id: number; timer: number } | null = null;
  private noticeSeq = 1;
  private modifiedTiles = new Map<string, [number, number, number]>();
  private unsubs: Array<() => void> = [];
  private activeSettings: VeyloriaSettings | null = null;
  private progressSyncTimer = 0;
  private pendingProgress = {
    tilesMined: 0,
    enemiesKilled: 0,
    bossesDefeated: 0,
    itemsCrafted: 0,
    fishCaught: 0,
    cropsHarvested: 0,
  };

  constructor(
    private canvas: HTMLCanvasElement,
    callbacks: EngineCallbacks,
    initialConfig?: EngineInitialConfig
  ) {
    this.callbacks = callbacks;
    this.inventory = new Inventory(this.events);
    this.renderer = new GameRenderer(canvas, this.atlas);

    if (initialConfig?.appearance) {
      this.player.setAppearance(initialConfig.appearance);
    }
    if (typeof initialConfig?.lifeCrystalBonus === 'number') {
      this.player.lifeCrystalBonus = Math.max(0, Math.min(300, initialConfig.lifeCrystalBonus));
    }
    if (typeof initialConfig?.lifeFruitBonus === 'number') {
      this.player.lifeFruitBonus = Math.max(0, Math.min(100, initialConfig.lifeFruitBonus));
    }
    if (typeof initialConfig?.manaCrystalBonus === 'number') {
      this.player.manaCrystalBonus = Math.max(0, Math.min(180, initialConfig.manaCrystalBonus));
    }

    const initialSeed =
      initialConfig?.seed !== undefined && Number.isFinite(initialConfig.seed)
        ? Math.floor(Math.abs(initialConfig.seed))
        : Math.floor(10000 + Math.random() * 89999);
    const gen = generateWorld(initialSeed, {
      size: initialConfig?.worldSize ?? 'small',
      evil: initialConfig?.evilId ?? 'corruption',
    });
    this.world = gen.world;
    this.genMs = gen.durationMs;
    this.camera.setWorldSize(this.world.width, this.world.height);

    if (initialConfig?.initialTileDeltas?.length) {
      this.applyOnlineTileDeltas(initialConfig.initialTileDeltas);
    }
    if (initialConfig?.onlineRoomId) {
      this.coop.setOnlineRoom(initialConfig.onlineRoomId);
    }
    if (initialConfig?.settings) {
      this.applySettings(initialConfig.settings, false);
    }

    this.inventory.resetStarterLoadout(CLASSES[this.player.appearance.classId].starterWeaponId);
    this.syncPlayerStats();
    this.player.spawnAtTile(this.world.spawnTileX, this.world.spawnTileY);
    this.camera.snapTo(this.player.centerX, this.player.centerY);
    this.fauna.seedInitialFauna(this.world, this.player);
    this.npcs.spawnCampNpcs(this.world);

    // Seed one distant Gloop so combat is immediately discoverable
    const gx = this.world.spawnTileX + 18;
    const gy = this.world.surfaceY[gx] * TILE_SIZE - 14;
    this.enemies.spawnEnemy('gloop', gx * TILE_SIZE, gy);

    this.coop.setTileHandler((tx, ty, tileId) => {
      if (!this.world.inBounds(tx, ty)) return;
      if (this.world.setTile(tx, ty, tileId, true)) {
        this.modifiedTiles.set(`${tx},${ty}`, [tx, ty, tileId]);
        recalculateLightRegion(this.world, tx - 1, ty - 1, tx + 1, ty + 1);
      }
    });

    this.bindEvents();
    this.input.attach(canvas);
    this.attachResize();

    this.loop = new GameLoop({
      update: (dt) => this.update(dt),
      render: (alpha, elapsedSec) => this.render(alpha, elapsedSec),
    });

    this.pushNotice(`World generated in ${this.genMs}ms`, 'info', 2.4);
    this.emitHud();
    this.loop.start();
  }

  get isNight(): boolean {
    return this.timeSec % DAY_CYCLE_SEC >= 480;
  }

  setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      this.input.touch.left = false;
      this.input.touch.right = false;
      this.input.touch.jump = false;
    }
  }

  private syncPlayerStats(): void {
    const eq = this.inventory.getEquipmentStats();
    this.player.applyEquipmentAndClass(eq.defense, eq.speedBonus, eq.canGlide);
  }

  private bindEvents(): void {
    const unlock = (): void => {
      this.audio.unlock();
      if (this.audio.ambientEnabled) {
        this.audio.setAmbientMusicEnabled(true);
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    this.unsubs.push(() => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    });

    this.unsubs.push(
      this.events.on('tileDamaged', ({ x, y, tileId }) => {
        const def = getTileDef(tileId);
        this.audio.playDigTick(def.preferredTool === 'pickaxe');
        this.particles.spawnBurst(x * TILE_SIZE + 8, y * TILE_SIZE + 8, 3, [def.color, def.accentColor], 65);
      }),
      this.events.on('tileBroken', ({ x, y, tileId }) => {
        const def = getTileDef(tileId);
        this.audio.playBlockBreak(def.preferredTool === 'pickaxe');
        this.particles.spawnBurst(
          x * TILE_SIZE + 8,
          y * TILE_SIZE + 8,
          9,
          [def.color, def.accentColor, def.darkColor],
          110
        );
        this.fauna.scareBirdsNear(x * TILE_SIZE + 8, y * TILE_SIZE + 8, 92);
        this.modifiedTiles.set(`${x},${y}`, [x, y, TILE_ID.AIR]);
        this.coop.broadcastTile(x, y, TILE_ID.AIR);
        this.pendingProgress.tilesMined += 1;
        if (this.activeSettings) triggerHaptic(this.activeSettings, 'mining', 14);

        this.achievements.tilesMinedCount++;
        if (tileId === TILE_ID.WOOD_LOG) {
          this.achievements.unlock('tree_feller', this.inventory, this.events);
        }
        if (this.achievements.tilesMinedCount >= 100) {
          this.achievements.unlock('deep_delver', this.inventory, this.events);
        }
      }),
      this.events.on('tilePlaced', ({ x, y, tileId }) => {
        const def = getTileDef(tileId);
        this.audio.playPlace();
        this.particles.spawnDust(x * TILE_SIZE + 8, y * TILE_SIZE + 12, def.accentColor, 4);
        this.modifiedTiles.set(`${x},${y}`, [x, y, tileId]);
        this.coop.broadcastTile(x, y, tileId);
      }),
      this.events.on('tileTooHard', () => {
        this.audio.playTooHard();
        this.camera.addShake(1.6, 0.08);
      }),
      this.events.on('playerJumped', ({ x, y }) => {
        this.audio.playJump();
        this.particles.spawnDust(x, y, '#d9d4c7', 4);
      }),
      this.events.on('playerLanded', ({ x, y, speed }) => {
        this.audio.playLand(speed);
        this.particles.spawnDust(x, y, '#d9d4c7', 5);
        if (speed > 410) {
          this.camera.addShake(2.2, 0.1);
        }
      }),
      this.events.on('playerDamaged', ({ amount }) => {
        this.audio.playHit(true);
        this.camera.addShake(3.0, 0.14);
        if (this.activeSettings) triggerHaptic(this.activeSettings, 'playerDamage', 32);
        this.fx.spawnDamageText(this.player.centerX, this.player.y - 4, amount, '#fb7185');
        this.emitHud();
      }),
      this.events.on('enemyKilled', () => {
        this.audio.playCreatureDeath();
        this.pendingProgress.enemiesKilled += 1;
        if (this.activeSettings) triggerHaptic(this.activeSettings, 'enemyHit', 22);
        this.achievements.unlock('first_strike', this.inventory, this.events);
      }),
      this.events.on('birdCaught', () => {
        this.achievements.unlock('bird_whisperer', this.inventory, this.events);
      }),
      this.events.on('itemCrafted', () => {
        this.audio.playCraftChime();
        this.pendingProgress.itemsCrafted += 1;
        this.achievements.unlock('master_crafter', this.inventory, this.events);
      }),
      this.events.on('bossDefeated', ({ bossId }) => {
        this.achievements.bossKills.add(bossId);
        this.pendingProgress.bossesDefeated += 1;
        if (this.activeSettings) triggerHaptic(this.activeSettings, 'bossAttack', 45);
        if (bossId === 'verdant_warden') {
          this.achievements.unlock('warden_slayer', this.inventory, this.events);
        } else if (bossId === 'crystal_colossus') {
          this.achievements.unlock('colossus_breaker', this.inventory, this.events);
        } else if (bossId === 'ashen_wyrm') {
          this.achievements.unlock('wyrm_vanquisher', this.inventory, this.events);
        }
        this.emitHud();
      }),
      this.events.on('itemPickedUp', () => {
        this.audio.playPickup();
        this.emitHud();
      }),
      this.events.on('inventoryChanged', () => {
        this.syncPlayerStats();
        this.emitHud();
      }),
      this.events.on('hotbarChanged', () => this.emitHud()),
      this.events.on('statusNotice', ({ message, tone }) => {
        this.pushNotice(message, tone, 2.4);
      })
    );
  }

  private attachResize(): void {
    let rafId = 0;
    const updateSize = (): void => {
      const parent = this.canvas.parentElement;
      const vv = window.visualViewport;
      const w = parent ? parent.clientWidth : (vv ? vv.width : window.innerWidth);
      const h = parent ? parent.clientHeight : (vv ? vv.height : window.innerHeight);
      if (w < 1 || h < 1) return;
      const rawDpr = window.devicePixelRatio || 1;
      const dprCap = w < 900 ? 1.75 : 2;
      const dpr = Math.min(dprCap, Math.max(1, rawDpr));
      this.canvas.width = Math.max(1, Math.floor(w * dpr));
      this.canvas.height = Math.max(1, Math.floor(h * dpr));
      const ctx = this.canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.imageSmoothingEnabled = false;
      }
      this.camera.setViewport(w, h);
    };

    const scheduleResize = (): void => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateSize);
    };

    updateSize();
    this.resizeObserver = new ResizeObserver(scheduleResize);
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }
    window.addEventListener('resize', scheduleResize);
    window.addEventListener('orientationchange', scheduleResize);
    const vv = window.visualViewport;
    vv?.addEventListener('resize', scheduleResize);
    this.unsubs.push(() => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleResize);
      window.removeEventListener('orientationchange', scheduleResize);
      vv?.removeEventListener('resize', scheduleResize);
    });
  }

  setMinimapCanvas(canvas: HTMLCanvasElement | null): void {
    this.minimapCanvas = canvas;
    if (canvas) {
      this.renderer.renderMinimap(canvas, this.world, this.player);
    }
  }

  regenerateWorld(
    seedInput?: number,
    options?: { size?: WorldSizeId; evil?: WorldEvilId }
  ): void {
    const nextSeed =
      seedInput !== undefined && Number.isFinite(seedInput)
        ? Math.floor(Math.abs(seedInput))
        : Math.floor(10000 + Math.random() * 89999);
    const gen = generateWorld(nextSeed, {
      size: options?.size ?? this.world.sizeId,
      evil: options?.evil ?? this.world.evilId,
    });
    this.world = gen.world;
    this.genMs = gen.durationMs;
    this.modifiedTiles.clear();
    this.drops.clear();
    this.particles.clear();
    this.enemies.clear();
    this.fauna.clear();
    this.fx.clear();
    this.activities.crops.length = 0;
    this.activities.fishing.active = false;
    this.bosses.retreat(this.audio, this.events);
    this.mining.reset();
    this.inventory.resetStarterLoadout(CLASSES[this.player.appearance.classId].starterWeaponId);
    this.syncPlayerStats();
    this.player.spawnAtTile(this.world.spawnTileX, this.world.spawnTileY);
    this.camera.snapTo(this.player.centerX, this.player.centerY);
    this.fauna.seedInitialFauna(this.world, this.player);
    this.npcs.spawnCampNpcs(this.world);
    const gx = this.world.spawnTileX + 18;
    this.enemies.spawnEnemy('gloop', gx * TILE_SIZE, this.world.surfaceY[gx] * TILE_SIZE - 14);
    if (this.minimapCanvas) {
      this.renderer.renderMinimap(this.minimapCanvas, this.world, this.player);
    }
    this.events.emit('worldGenerated', { seed: nextSeed, durationMs: this.genMs });
    this.pushNotice(`New world #${nextSeed} (${this.genMs}ms)`, 'info', 2.4);
    this.emitHud();
  }

  selectHotbarSlot(index: number): void {
    this.inventory.selectSlot(index);
  }

  swapInventorySlots(a: number, b: number): void {
    this.inventory.swapSlots(a, b);
  }

  splitInventorySlot(index: number): void {
    this.inventory.splitSlot(index);
  }

  equipItemFromSlot(index: number): void {
    const ok = this.inventory.equipFromSlot(index);
    if (ok) {
      this.audio.playPickup();
      this.syncPlayerStats();
      this.emitHud();
    }
  }

  unequipItem(slot: EquipSlot): void {
    if (this.inventory.unequip(slot)) {
      this.syncPlayerStats();
      this.emitHud();
    }
  }

  craft(recipeId: string): boolean {
    const stations = getNearbyStations(this.world, this.player);
    const ok = craftRecipe(recipeId, this.inventory, stations, this.events);
    if (ok) {
      this.pushNotice('Crafted item!', 'info', 1.4);
    }
    return ok;
  }

  getNearbyNpc(): NpcEntity | null {
    return this.npcs.getNearestNpc(this.player.centerX, this.player.centerY, 56);
  }

  getNpcById(id: string | null): NpcEntity | null {
    if (!id) return null;
    return this.npcs.npcs.find((n) => n.id === id) ?? null;
  }

  buyNpcItem(itemId: string, price: number): boolean {
    if (this.inventory.countItem('coin') < price) {
      this.pushNotice('Not enough coins!', 'warn', 1.6);
      return false;
    }
    if (!this.inventory.canAccept(itemId, 1)) {
      this.pushNotice('Inventory is full!', 'warn', 1.6);
      return false;
    }
    this.inventory.consumeItem('coin', price);
    this.inventory.addItem(itemId, 1);
    this.audio.playCraftChime();
    const def = getItemDef(itemId);
    this.pushNotice(`Bought ${def?.name ?? itemId}`, 'info', 1.5);
    return true;
  }

  sellItemFromSlot(slotIndex: number): boolean {
    const stack = this.inventory.slots[slotIndex];
    if (!stack || stack.itemId === 'coin') return false;
    const def = getItemDef(stack.itemId);
    const unitPrice = def?.sellPrice ?? 2;
    const gained = unitPrice * stack.count;
    this.inventory.consumeFromSlot(slotIndex, stack.count);
    this.inventory.addItem('coin', gained);
    this.audio.playPickup();
    this.pushNotice(`Sold ${stack.count}x ${def?.name ?? stack.itemId} for ${gained}g`, 'info', 1.6);
    return true;
  }

  updateAppearance(next: CharacterAppearance): void {
    const prevClass = this.player.appearance.classId;
    this.player.setAppearance(next);
    this.syncPlayerStats();
    if (prevClass !== next.classId) {
      const weaponId = CLASSES[next.classId].starterWeaponId;
      if (this.inventory.countItem(weaponId) === 0 && this.inventory.canAccept(weaponId, 1)) {
        this.inventory.addItem(weaponId, 1);
      }
      this.pushNotice(`Class switched to ${CLASSES[next.classId].name}!`, 'info', 2.0);
    }
    this.emitHud();
  }

  toggleMount(): void {
    this.player.mounted = !this.player.mounted;
    this.audio.playJump();
    this.particles.spawnDust(this.player.centerX, this.player.y + this.player.h, '#f59e0b', 6);
    this.pushNotice(this.player.mounted ? 'Mounted Ember Strider' : 'Dismounted', 'info', 1.4);
    this.emitHud();
  }

  triggerWorldEvent(kind: WorldEventKind): void {
    this.activities.triggerEvent(kind, 35);
    const labels: Record<WorldEventKind, string> = {
      none: 'Skies cleared',
      meteor_shower: 'Meteor Shower — collect fallen ore!',
      ember_night: 'Ember Night — creatures stir!',
      treasure_breeze: 'Treasure Breeze — golden gusts!',
    };
    this.pushNotice(labels[kind], kind === 'ember_night' ? 'warn' : 'info', 3.0);
    this.emitHud();
  }

  toggleCoop(): void {
    this.coop.setEnabled(!this.coop.enabled);
    this.pushNotice(
      this.coop.enabled
        ? 'Co-op enabled — open another tab to join!'
        : 'Co-op disconnected',
      'info',
      2.4
    );
    this.emitHud();
  }

  setVolume(val: number): void {
    this.audio.volume = Math.max(0, Math.min(1, val));
    this.emitHud();
  }

  toggleAmbientMusic(): void {
    this.audio.unlock();
    this.audio.setAmbientMusicEnabled(!this.audio.ambientEnabled);
    this.emitHud();
  }

  toggleWeather(): void {
    this.activities.weatherEnabled = !this.activities.weatherEnabled;
    this.emitHud();
  }

  async saveToSlot(slot = this.currentSaveSlot, silent = false): Promise<boolean> {
    this.currentSaveSlot = slot;
    const ok = await saveWorldToSlot({
      version: 1,
      slot,
      worldName: `${this.player.appearance.name}'s Realm`,
      seed: this.world.seed,
      worldSize: this.world.sizeId,
      evilId: this.world.evilId,
      savedAt: Date.now(),
      timeSec: this.timeSec,
      appearance: { ...this.player.appearance },
      playerX: this.player.x,
      playerY: this.player.y,
      hp: this.player.hp,
      mana: this.player.mana,
      lifeCrystalBonus: this.player.lifeCrystalBonus,
      lifeFruitBonus: this.player.lifeFruitBonus,
      manaCrystalBonus: this.player.manaCrystalBonus,
      petBirdId: this.player.petBirdId,
      mounted: this.player.mounted,
      inventory: this.inventory.slots.map((s) => (s ? { ...s } : null)),
      equipment: { ...this.inventory.equipment },
      tileDeltas: Array.from(this.modifiedTiles.values()),
      achievements: Array.from(this.achievements.unlocked),
      bossKills: Array.from(this.achievements.bossKills),
      tilesMinedCount: this.achievements.tilesMinedCount,
    });
    if (!silent) {
      this.pushNotice(ok ? `Saved to Slot ${slot}` : 'Could not save world', ok ? 'info' : 'warn', 2.0);
    }
    this.emitHud();
    return ok;
  }

  async loadFromSlot(slot: number): Promise<boolean> {
    const data = await loadWorldFromSlot(slot);
    if (!data) {
      this.pushNotice(`Slot ${slot} is empty`, 'warn', 1.8);
      return false;
    }
    this.currentSaveSlot = slot;
    const gen = generateWorld(data.seed, {
      size: data.worldSize ?? 'small',
      evil: data.evilId ?? 'corruption',
    });
    this.world = gen.world;
    this.genMs = gen.durationMs;
    this.modifiedTiles.clear();
    if (Array.isArray(data.tileDeltas)) {
      for (const [tx, ty, tileId] of data.tileDeltas) {
        if (this.world.inBounds(tx, ty)) {
          this.world.setTile(tx, ty, tileId, true);
          this.modifiedTiles.set(`${tx},${ty}`, [tx, ty, tileId]);
        }
      }
    }
    calculateFullWorldLight(this.world);

    this.timeSec = data.timeSec ?? 90;
    this.player.setAppearance({ ...this.player.appearance, ...(data.appearance ?? {}) });
    this.player.lifeCrystalBonus = data.lifeCrystalBonus ?? 0;
    this.player.lifeFruitBonus = data.lifeFruitBonus ?? 0;
    this.player.manaCrystalBonus = data.manaCrystalBonus ?? 0;
    this.inventory.slots.fill(null);
    for (let i = 0; i < Math.min(INVENTORY_SIZE, data.inventory.length); i++) {
      this.inventory.slots[i] = data.inventory[i] ? { ...data.inventory[i]! } : null;
    }
    if (data.equipment) {
      this.inventory.equipment = { ...this.inventory.equipment, ...data.equipment };
    }
    this.achievements.load(data.achievements ?? [], data.bossKills ?? [], data.tilesMinedCount ?? 0);
    this.syncPlayerStats();

    this.player.x = data.playerX;
    this.player.y = data.playerY;
    this.player.prevX = data.playerX;
    this.player.prevY = data.playerY;
    this.player.hp = Math.min(this.player.maxHp, data.hp ?? this.player.maxHp);
    this.player.mana = Math.min(this.player.maxMana, data.mana ?? this.player.maxMana);
    this.player.petBirdId = data.petBirdId ?? null;
    this.player.mounted = Boolean(data.mounted);

    this.drops.clear();
    this.particles.clear();
    this.enemies.clear();
    this.fauna.clear();
    this.fx.clear();
    this.bosses.retreat(this.audio, this.events);
    this.mining.reset();
    this.camera.snapTo(this.player.centerX, this.player.centerY);
    this.fauna.seedInitialFauna(this.world, this.player);
    this.npcs.spawnCampNpcs(this.world);
    if (this.minimapCanvas) {
      this.renderer.renderMinimap(this.minimapCanvas, this.world, this.player);
    }
    this.pushNotice(`Loaded Slot ${slot} (#${data.seed})`, 'info', 2.2);
    this.emitHud();
    return true;
  }

  async deleteSlot(slot: number): Promise<boolean> {
    const ok = await deleteWorldSlot(slot);
    this.pushNotice(ok ? `Deleted Slot ${slot}` : 'Could not delete slot', ok ? 'info' : 'warn', 1.8);
    return ok;
  }

  async listSaves(): Promise<SaveSlotMeta[]> {
    return listSaveSlots();
  }

  toggleMute(): void {
    this.audio.muted = !this.audio.muted;
    this.emitHud();
  }

  toggleTimeOfDay(): void {
    this.timeSec = this.isNight ? 90 : 540;
    this.pushNotice(
      this.isNight ? 'Nightfall — nocturnal creatures emerge' : 'Daybreak — meadow awakens',
      'info',
      2.2
    );
    this.emitHud();
  }

  summonBoss(bossId: BossId): void {
    this.audio.unlock();
    this.bosses.summon(bossId, this.player, this.world, this.audio, this.camera, this.events);
    this.emitHud();
  }

  toggleDebug(): void {
    this.debugEnabled = !this.debugEnabled;
    this.events.emit('debugToggled', { enabled: this.debugEnabled });
    this.emitHud();
  }

  setTouchInput(part: 'left' | 'right' | 'jump', active: boolean): void {
    this.audio.unlock();
    this.input.touch[part] = active;
  }

  toggleTouchMode(): void {
    this.input.touch.mode = this.input.touch.mode === 'mine' ? 'place' : 'mine';
    this.emitHud();
  }

  respawnPlayer(): void {
    this.player.respawn(this.world, this.events);
    this.camera.snapTo(this.player.centerX, this.player.centerY);
    if (this.bosses.active) {
      this.bosses.retreat(this.audio, this.events);
    }
    this.pushNotice('Returned to surface spawn', 'info', 1.8);
    this.emitHud();
  }

  adjustZoom(delta: number): void {
    this.camera.setZoom(this.camera.zoom + delta);
    this.emitHud();
  }

  setZoom(zoom: number): void {
    this.camera.setZoom(zoom);
    this.emitHud();
  }

  private pushNotice(message: string, tone: 'info' | 'warn', duration: number): void {
    this.notice = { message, tone, id: this.noticeSeq++, timer: duration };
    this.emitHud();
  }

  private handlePlayerDamage = (rawDamage: number, source: string, knockX: number, knockY: number): void => {
    const taken = this.player.takeDamage(rawDamage, source, knockX, knockY, this.events);
    if (taken > 0 && this.player.hp <= 0) {
      this.respawnPlayer();
      this.pushNotice(`Defeated by ${source} — respawned at surface`, 'warn', 2.6);
    }
  };

  private handleFriendlyHit = (x: number, y: number, r: number, damage: number, dir: number): boolean => {
    const bx = x - r;
    const by = y - r;
    const bw = r * 2;
    const bh = r * 2;
    const hitE = this.enemies.damageInBox(
      bx, by, bw, bh, damage, dir,
      this.world, this.drops, this.particles, this.fx, this.events
    );
    const hitB = this.bosses.damageInBox(
      bx, by, bw, bh, damage,
      this.drops, this.particles, this.fx, this.audio, this.camera, this.events
    );
    const hitA = this.fauna.damageAnimalsInBox(
      bx, by, bw, bh, damage, dir,
      this.drops, this.particles, this.fx
    );
    if (hitE || hitB || hitA) {
      this.audio.playHit(false);
      return true;
    }
    return false;
  };

  private handleHotkeys(): void {
    if (this.input.wasPressed('Escape')) {
      this.callbacks.onToggleMenu?.();
      return;
    }
    if (this.input.wasPressed('KeyE') || this.input.wasPressed('Tab')) {
      this.callbacks.onToggleInventory?.();
      return;
    }
    if (this.modalOpen) return;

    if (this.input.wasPressed('F3')) this.toggleDebug();
    if (this.input.wasPressed('KeyR')) this.respawnPlayer();
    if (this.input.wasPressed('KeyM')) this.toggleMount();
    if (this.input.wasPressed('KeyG')) {
      if (this.player.grappleActive) {
        this.player.releaseGrapple();
      } else {
        const aimPt = this.camera.screenToWorld(this.input.mouseX, this.input.mouseY, 1);
        if (this.player.fireGrapple(this.world, aimPt.x, aimPt.y)) {
          this.audio.playJump();
        }
      }
    }
    if (this.input.wasPressed('KeyF')) {
      const npc = this.getNearbyNpc();
      if (npc) this.callbacks.onInteractNpc?.(npc);
    }
    if (this.input.wasPressed('Equal') || this.input.wasPressed('NumpadAdd')) this.adjustZoom(0.25);
    if (this.input.wasPressed('Minus') || this.input.wasPressed('NumpadSubtract')) this.adjustZoom(-0.25);

    for (let i = 1; i <= 9; i++) {
      if (this.input.wasPressed(`Digit${i}`)) this.inventory.selectSlot(i - 1);
    }
    if (this.input.wasPressed('Digit0')) this.inventory.selectSlot(9);

    const wheel = this.input.consumeWheel();
    if (wheel !== 0) this.inventory.cycleSlot(wheel > 0 ? 1 : -1);
  }

  private getAimAngle(): number {
    if (this.input.mouseInside || this.input.touch.pointerActive) {
      const worldPt = this.camera.screenToWorld(this.input.mouseX, this.input.mouseY, 1);
      return Math.atan2(worldPt.y - this.player.centerY, worldPt.x - this.player.centerX);
    }
    return this.player.facing > 0 ? 0 : Math.PI;
  }

  private handleActiveCombatAndItems(dt: number): void {
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.summonCooldown > 0) this.summonCooldown -= dt;
    if (this.useItemCooldown > 0) this.useItemCooldown -= dt;

    const held = this.inventory.getSelected();
    const heldDef = held ? getItemDef(held.itemId) : undefined;
    const cls = CLASSES[this.player.appearance.classId];

    // Right-click actions: boss summon relic, healing potion/fruit, plant seed
    if (this.input.isPlacingHeld() && held && heldDef && this.useItemCooldown <= 0) {
      if (heldDef.summonBossId && this.summonCooldown <= 0) {
        this.summonCooldown = 0.8;
        this.useItemCooldown = 0.4;
        this.bosses.summon(heldDef.summonBossId, this.player, this.world, this.audio, this.camera, this.events);
        return;
      }
      if (held.itemId === 'life_crystal') {
        if (this.player.consumeLifeCrystal()) {
          this.useItemCooldown = 0.4;
          this.inventory.consumeFromSlot(this.inventory.selectedSlot, 1);
          this.audio.playCraftChime();
          this.fx.spawnDamageText(this.player.centerX, this.player.y - 8, 20, '#fb7185', '+HP ');
          this.pushNotice(`Max HP increased to ${this.player.maxHp}!`, 'info', 2.0);
          this.emitHud();
        } else {
          this.useItemCooldown = 0.5;
          this.pushNotice('Life Crystal limit reached (400 HP base) — use Life Fruits!', 'warn', 2.0);
        }
        return;
      }
      if (held.itemId === 'mana_crystal') {
        if (this.player.consumeManaCrystal()) {
          this.useItemCooldown = 0.4;
          this.inventory.consumeFromSlot(this.inventory.selectedSlot, 1);
          this.audio.playCraftChime();
          this.fx.spawnDamageText(this.player.centerX, this.player.y - 8, 20, '#38bdf8', '+MP ');
          this.pushNotice(`Max Mana increased to ${this.player.maxMana}!`, 'info', 2.0);
          this.emitHud();
        } else {
          this.useItemCooldown = 0.5;
          this.pushNotice('Max Mana reached (200 MP)!', 'warn', 1.8);
        }
        return;
      }
      if (held.itemId === 'life_fruit' && (this.player.lifeFruitBonus < 100 || this.player.hp < this.player.maxHp)) {
        this.useItemCooldown = 0.35;
        const upgraded = this.player.consumeLifeFruit();
        this.inventory.consumeFromSlot(this.inventory.selectedSlot, 1);
        if (!upgraded) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + (heldDef.healAmount ?? 55));
        }
        this.audio.playCraftChime();
        this.fx.spawnDamageText(
          this.player.centerX,
          this.player.y - 6,
          upgraded ? 5 : (heldDef.healAmount ?? 55),
          upgraded ? '#facc15' : '#4ade80',
          upgraded ? '+MAX HP ' : '+'
        );
        this.pushNotice(
          upgraded ? `Life Fruit! Max HP is now ${this.player.maxHp}!` : 'Healed with Life Fruit',
          'info',
          1.9
        );
        this.emitHud();
        return;
      }
      if (heldDef.healAmount && this.player.hp < this.player.maxHp) {
        this.useItemCooldown = 0.35;
        this.inventory.consumeFromSlot(this.inventory.selectedSlot, 1);
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + heldDef.healAmount);
        this.audio.playPickup();
        this.fx.spawnDamageText(this.player.centerX, this.player.y - 6, heldDef.healAmount, '#4ade80', '+');
        this.emitHud();
        return;
      }
      if (heldDef.toolKind === 'seed' && this.currentTarget) {
        if (this.activities.plantSeed(this.world, this.currentTarget.tx, this.currentTarget.ty)) {
          this.useItemCooldown = 0.25;
          this.inventory.consumeFromSlot(this.inventory.selectedSlot, 1);
          this.audio.playPlace();
          this.pushNotice('Planted Life Seed', 'info', 1.4);
          return;
        }
      }
    }

    // Left-click: harvest mature crop if clicking right on one
    if (this.input.isMiningHeld() && this.currentTarget && this.useItemCooldown <= 0) {
      if (this.activities.harvestCropNear(this.currentTarget.tx, this.currentTarget.ty, this.drops)) {
        this.useItemCooldown = 0.3;
        this.audio.playPickup();
        this.achievements.unlock('green_thumb', this.inventory, this.events);
        this.pushNotice('Harvested Life Fruit!', 'info', 1.6);
        return;
      }
    }

    // Left-click active weapons/tools
    if (this.input.isMiningHeld() && this.attackCooldown <= 0 && heldDef) {
      // Fishing Rod
      if (heldDef.toolKind === 'rod') {
        this.attackCooldown = 0.35;
        const result = this.activities.toggleFishingCast(this.world, this.player, this.drops, (msg) => {
          this.pushNotice(msg, 'info', 2.0);
        });
        if (result === 'caught') {
          this.audio.playCraftChime();
          this.achievements.unlock('first_catch', this.inventory, this.events);
        } else if (result === 'cast') {
          this.audio.playJump();
        }
        return;
      }

      // Bow (ranged)
      if (heldDef.toolKind === 'bow') {
        this.attackCooldown = 0.28;
        const ang = this.getAimAngle();
        this.player.facing = Math.cos(ang) >= 0 ? 1 : -1;
        this.player.triggerSwing();
        this.audio.playSwordSwing();
        const dmg = this.rollDamage(Math.round((heldDef.damage ?? 28) * cls.rangedMult));
        this.fx.spawnProjectile({
          kind: 'arrow',
          x: this.player.centerX,
          y: this.player.centerY - 4,
          vx: Math.cos(ang) * 410,
          vy: Math.sin(ang) * 410,
          damage: dmg,
          radius: 4,
          gravity: 110,
          life: 1.5,
          color: '#fde68a',
          accent: '#f59e0b',
          friendly: true,
        });
        return;
      }

      // Magic Staff
      if (heldDef.toolKind === 'staff') {
        const cost = heldDef.manaCost ?? 10;
        if (this.player.mana < cost) {
          this.attackCooldown = 0.35;
          this.pushNotice('Low mana — wait to recharge', 'warn', 1.2);
          return;
        }
        this.player.mana -= cost;
        this.attackCooldown = 0.24;
        const ang = this.getAimAngle();
        this.player.facing = Math.cos(ang) >= 0 ? 1 : -1;
        this.player.triggerSwing();
        this.audio.playCraftChime();
        const dmg = this.rollDamage(Math.round((heldDef.damage ?? 34) * cls.magicMult));
        const isFire = heldDef.id === 'fire_staff';
        this.fx.spawnProjectile({
          kind: isFire ? 'fireball' : 'leaf_blade',
          x: this.player.centerX,
          y: this.player.centerY - 4,
          vx: Math.cos(ang) * 330,
          vy: Math.sin(ang) * 330,
          damage: dmg,
          radius: 6,
          gravity: 0,
          life: 1.6,
          color: isFire ? '#ff6a1a' : '#4ade80',
          accent: isFire ? '#fef08a' : '#dcfce7',
          friendly: true,
        });
        return;
      }

      // Melee swing / Bird Net / Pickaxe / Axe
      const isSword = heldDef.toolKind === 'sword';
      const isNet = heldDef.toolKind === 'net';
      const isTool = heldDef.toolKind === 'pickaxe' || heldDef.toolKind === 'axe';

      if (isSword || isNet || isTool) {
        if (isSword || isNet) {
          this.attackCooldown = isSword ? 0.19 : 0.3;
          this.player.triggerSwing();
          this.audio.playSwordSwing();
        }

        const reach = isSword ? 58 : isNet ? 42 : 34;
        const boxX = this.player.facing > 0 ? this.player.centerX - 4 : this.player.centerX - reach;
        const boxY = this.player.y - 6;
        const boxW = reach + 6;
        const boxH = this.player.h + 14;

        if (isNet) {
          this.fauna.tryCatchBird(
            boxX, boxY, boxW, boxH,
            this.player, this.drops, this.particles, this.audio, this.events
          );
          return;
        }

        const baseDmg = Math.round((heldDef.damage ?? 6) * (isSword ? cls.meleeMult : 1));
        const dmg = isSword ? this.rollDamage(baseDmg) : baseDmg;
        const hitEnemy = this.enemies.damageInBox(
          boxX, boxY, boxW, boxH, dmg, this.player.facing,
          this.world, this.drops, this.particles, this.fx, this.events
        );
        const hitBoss = this.bosses.damageInBox(
          boxX, boxY, boxW, boxH, dmg,
          this.drops, this.particles, this.fx, this.audio, this.camera, this.events
        );
        const hitAnimal = this.fauna.damageAnimalsInBox(
          boxX, boxY, boxW, boxH, dmg, this.player.facing,
          this.drops, this.particles, this.fx
        );

        if (hitEnemy || hitBoss || hitAnimal) {
          this.audio.playHit(false);
          this.attackCooldown = Math.max(this.attackCooldown, 0.22);
        }
      }
    }
  }

  private updateWardenWisp(dt: number): void {
    if (this.player.appearance.classId !== 'warden') return;
    this.wispAttackTimer -= dt;
    if (this.wispAttackTimer > 0) return;

    // Locate closest enemy or boss within 180px
    let tx: number | null = null;
    let ty: number | null = null;
    let bestD = 180;

    for (const e of this.enemies.enemies) {
      const cx = e.x + e.def.width * 0.5;
      const cy = e.y + e.def.height * 0.5;
      const d = Math.hypot(cx - this.player.centerX, cy - this.player.centerY);
      if (d < bestD) {
        bestD = d;
        tx = cx;
        ty = cy;
      }
    }
    if (this.bosses.active) {
      const b = this.bosses.active;
      const cx = b.x + b.def.width * 0.5;
      const cy = b.y + b.def.height * 0.5;
      const d = Math.hypot(cx - this.player.centerX, cy - this.player.centerY);
      if (d < bestD) {
        tx = cx;
        ty = cy;
      }
    }

    if (tx !== null && ty !== null) {
      this.wispAttackTimer = 1.15;
      const ang = Math.atan2(ty - (this.player.centerY - 20), tx - this.player.centerX);
      this.fx.spawnProjectile({
        kind: 'crystal_shard',
        x: this.player.centerX,
        y: this.player.centerY - 20,
        vx: Math.cos(ang) * 290,
        vy: Math.sin(ang) * 290,
        damage: this.rollDamage(20),
        radius: 4,
        gravity: 0,
        life: 1.2,
        color: '#a78bfa',
        accent: '#ede9fe',
        friendly: true,
      });
    }
  }

  private rollDamage(base: number): number {
    if (Math.random() * 100 < this.player.critChance) {
      return Math.round(base * 1.75);
    }
    return base;
  }

  private update(dt: number): void {
    this.handleHotkeys();
    if (this.modalOpen) {
      this.input.endFrame();
      return;
    }

    this.timeSec += dt;

    const emitDust = this.player.update(dt, this.world, this.input, this.events);
    if (emitDust) {
      this.particles.spawnDust(this.player.centerX, this.player.y + this.player.h, '#c4b8a5', 2);
    }

    this.camera.update(this.player.centerX, this.player.centerY - 10, dt);

    if (this.input.mouseInside || this.input.touch.pointerActive) {
      const worldPt = this.camera.screenToWorld(this.input.mouseX, this.input.mouseY, 1);
      const tx = Math.floor(worldPt.x / TILE_SIZE);
      const ty = Math.floor(worldPt.y / TILE_SIZE);
      this.currentTarget = this.mining.evaluateTarget(this.world, this.player, this.inventory, tx, ty);
    } else {
      this.currentTarget = null;
    }

    this.handleActiveCombatAndItems(dt);
    this.updateWardenWisp(dt);

    const heldDef = this.inventory.getSelected() ? getItemDef(this.inventory.getSelected()!.itemId) : undefined;
    const noMineTools = new Set(['sword', 'net', 'bow', 'staff', 'rod', 'seed']);
    const allowMining = !(heldDef?.toolKind && noMineTools.has(heldDef.toolKind));
    if (this.currentTarget && allowMining) {
      this.mining.update(
        dt,
        this.world,
        this.player,
        this.inventory,
        this.drops,
        this.events,
        this.currentTarget,
        this.input.isMiningHeld(),
        this.input.isPlacingHeld()
      );
    }

    const night = this.isNight;
    this.enemies.eventSpawnMultiplier = this.activities.activeEvent === 'ember_night' ? 1.5 : 1.0;
    this.enemies.update(dt, this.world, this.player, night, this.fx, this.particles, this.handlePlayerDamage);
    this.fauna.update(dt, this.world, this.player, night, this.audio);
    this.npcs.update(dt, this.world);
    this.bosses.update(
      dt,
      this.world,
      this.player,
      this.enemies,
      this.fx,
      this.particles,
      this.audio,
      this.camera,
      this.events,
      this.handlePlayerDamage
    );
    this.fx.update(dt, this.world, this.player, this.handlePlayerDamage, this.handleFriendlyHit);

    const ptx = Math.max(0, Math.min(this.world.width - 1, Math.floor(this.player.centerX / TILE_SIZE)));
    this.activities.update(
      dt,
      this.player,
      this.world.getBiomeAt(ptx),
      this.camera.viewportW,
      this.camera.viewportH,
      this.drops
    );

    this.coop.update(dt, this.player.x, this.player.y, this.player.facing, this.player.appearance);

    this.drops.update(dt, this.world, this.player, this.inventory, this.events);
    this.particles.update(dt);

    if (this.notice) {
      this.notice.timer -= dt;
      if (this.notice.timer <= 0) {
        this.notice = null;
        this.emitHud();
      }
    }

    this.autosaveTimer += dt;
    if (this.autosaveTimer >= AUTOSAVE_INTERVAL) {
      this.autosaveTimer = 0;
      if (!this.activeSettings || this.activeSettings.gameplay.autosave) {
        void this.saveToSlot(this.currentSaveSlot, true);
      }
    }

    // Periodically sync real gameplay stats & achievements to server
    this.progressSyncTimer += dt;
    if (this.progressSyncTimer >= 10) {
      this.progressSyncTimer = 0;
      const p = this.pendingProgress;
      const hasAny =
        p.tilesMined > 0 ||
        p.enemiesKilled > 0 ||
        p.bossesDefeated > 0 ||
        p.itemsCrafted > 0 ||
        p.fishCaught > 0 ||
        p.cropsHarvested > 0;
      if (hasAny || this.achievements.unlocked.size > 0) {
        void onlineClient.reportProgress({
          ...p,
          playtimeSec: 10,
          achievements: Array.from(this.achievements.unlocked),
        });
        p.tilesMined = 0;
        p.enemiesKilled = 0;
        p.bossesDefeated = 0;
        p.itemsCrafted = 0;
        p.fishCaught = 0;
        p.cropsHarvested = 0;
      }
    }

    this.minimapTimer += dt;
    if (this.minimapCanvas && this.minimapTimer >= 0.16) {
      this.minimapTimer = 0;
      this.renderer.renderMinimap(this.minimapCanvas, this.world, this.player);
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= (this.debugEnabled ? 0.1 : 0.25)) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }

    this.input.endFrame();
  }

  private render(alpha: number, elapsedSec: number): void {
    this.renderer.render(
      this.world,
      this.camera,
      this.player,
      this.inventory,
      this.drops,
      this.particles,
      this.mining.state,
      this.currentTarget,
      this.enemies.enemies,
      this.fauna.birds,
      this.fauna.animals,
      this.bosses.active,
      this.fx,
      this.isNight,
      alpha,
      elapsedSec,
      this.npcs.npcs,
      this.coop.getPeerList(),
      this.activities
    );
  }

  private toSlotView(slot: { itemId: string; count: number } | null): HotbarSlotView | null {
    if (!slot) return null;
    const def = getItemDef(slot.itemId);
    if (!def) return null;
    return {
      itemId: slot.itemId,
      name: def.name,
      count: slot.count,
      iconUrl: this.atlas.getItemIconDataUrl(slot.itemId),
      category: def.category,
      equipSlot: def.equipSlot,
    };
  }

  private emitHud(): void {
    const ptx = Math.floor(this.player.centerX / TILE_SIZE);
    const pty = Math.floor(this.player.centerY / TILE_SIZE);
    const surface = this.world.surfaceY[Math.max(0, Math.min(this.world.width - 1, ptx))];
    const biome = BIOMES[this.world.getBiomeAt(ptx)];
    const depthMeters = Math.round((pty - surface) * 2);
    const layerName = getWorldLayer(pty, surface, this.world.height);

    const inventoryView = this.inventory.slots.map((s) => this.toSlotView(s));
    const hotbar = inventoryView.slice(0, 10);
    const equipment: Record<EquipSlot, HotbarSlotView | null> = {
      head: this.inventory.equipment.head ? this.toSlotView({ itemId: this.inventory.equipment.head, count: 1 }) : null,
      chest: this.inventory.equipment.chest ? this.toSlotView({ itemId: this.inventory.equipment.chest, count: 1 }) : null,
      legs: this.inventory.equipment.legs ? this.toSlotView({ itemId: this.inventory.equipment.legs, count: 1 }) : null,
      accessory: this.inventory.equipment.accessory
        ? this.toSlotView({ itemId: this.inventory.equipment.accessory, count: 1 })
        : null,
    };

    const selected = hotbar[this.inventory.selectedSlot];
    const b = this.bosses.active;
    const activeBoss: ActiveBossView | null = b
      ? {
          id: b.def.id,
          name: b.def.name,
          title: b.def.title,
          hp: Math.max(0, Math.round(b.hp)),
          maxHp: b.maxHp,
          phase: b.phase,
          accentColor: b.def.palette.accent,
        }
      : null;

    const nearbyNpc = this.getNearbyNpc();
    const nearbyStations = Array.from(getNearbyStations(this.world, this.player));

    let debug: DebugSnapshot | null = null;
    if (this.debugEnabled) {
      const ctx = this.currentTarget?.tx ?? -1;
      const cty = this.currentTarget?.ty ?? -1;
      const cTileId = this.world.inBounds(ctx, cty) ? this.world.getTile(ctx, cty) : TILE_ID.AIR;
      const cDef = getTileDef(cTileId);
      debug = {
        fps: this.loop?.fps ?? 60,
        frameMs: Number((this.loop?.frameMs ?? 0).toFixed(1)),
        visibleChunks: this.renderer.stats.visibleChunks,
        rebuiltChunks: this.renderer.stats.rebuiltChunks,
        totalChunks: this.renderer.stats.totalChunks,
        entities:
          1 +
          this.drops.drops.length +
          this.particles.getActiveCount() +
          this.enemies.enemies.length +
          this.fauna.birds.length +
          this.fauna.animals.length +
          this.npcs.npcs.length +
          this.coop.peers.size +
          (b ? 1 : 0),
        enemiesCount: this.enemies.enemies.length,
        faunaCount: this.fauna.birds.length + this.fauna.animals.length,
        playerX: ptx,
        playerY: pty,
        biome: biome.name,
        isNight: this.isNight,
        cursorTileX: ctx,
        cursorTileY: cty,
        cursorTileName: cDef.name,
        cursorTileId: cTileId,
        cursorHardness: Number.isFinite(cDef.hardness) ? String(cDef.hardness) : '∞',
        cursorLight: this.world.inBounds(ctx, cty) ? this.world.getLight(ctx, cty) : 0,
        seed: this.world.seed,
        genMs: this.genMs,
      };
    }

    this.callbacks.onHudUpdate({
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      mana: Math.round(this.player.mana),
      maxMana: this.player.maxMana,
      defense: this.player.defense,
      critChance: this.player.critChance,
      mounted: this.player.mounted,
      canGlide: this.player.canGlide,
      depthMeters,
      layerName,
      biomeName: biome.name,
      worldSize: this.world.sizeId,
      evilId: this.world.evilId,
      seed: this.world.seed,
      genMs: this.genMs,
      selectedSlot: this.inventory.selectedSlot,
      selectedName: selected?.name ?? 'Empty',
      hotbar,
      inventory: inventoryView,
      equipment,
      nearbyStations,
      usedInventorySlots: this.inventory.getUsedSlotCount(),
      coins: this.inventory.countItem('coin'),
      muted: this.audio.muted,
      volume: this.audio.volume,
      ambientEnabled: this.audio.ambientEnabled,
      weatherEnabled: this.activities.weatherEnabled,
      zoom: this.camera.zoom,
      isNight: this.isNight,
      petName: this.player.petBirdId ? (BIRDS[this.player.petBirdId]?.name ?? null) : null,
      appearance: { ...this.player.appearance },
      activeBoss,
      activeEvent: this.activities.activeEvent,
      eventTimeLeft: Math.max(0, Math.ceil(this.activities.eventTimer)),
      nearbyNpcName: nearbyNpc?.name ?? null,
      nearbyNpcId: nearbyNpc?.id ?? null,
      coopEnabled: this.coop.enabled,
      peerCount: this.coop.onlinePeers.size + this.coop.peers.size,
      unlockedAchievements: Array.from(this.achievements.unlocked),
      bossKills: Array.from(this.achievements.bossKills),
      tilesMined: this.achievements.tilesMinedCount,
      currentSaveSlot: this.currentSaveSlot,
      enemyCount: this.enemies.enemies.length,
      faunaCount: this.fauna.birds.length + this.fauna.animals.length,
      touchMode: this.input.touch.mode,
      notice: this.notice
        ? { message: this.notice.message, tone: this.notice.tone, id: this.notice.id }
        : null,
      debugEnabled: this.debugEnabled,
      debug,
      fps: this.loop?.fps ?? 60,
      playerTileX: ptx,
      playerTileY: pty,
      pingMs: onlineClient.pingMs,
    });
  }

  applySettings(settings: VeyloriaSettings, shouldEmit = true): void {
    this.activeSettings = settings;
    this.audio.setAudioSettings(settings.audio);
    this.camera.follow = settings.camera.follow;
    this.camera.smoothing = settings.camera.smoothing;
    this.camera.offsetX = settings.camera.offsetX;
    this.camera.offsetY = settings.camera.offsetY;
    this.camera.useBoundaries = settings.camera.boundaries;
    const shakeOff = !settings.graphics.screenShake || settings.accessibility.reducedShake;
    this.camera.shakeScale = shakeOff ? 0 : settings.camera.shakeIntensity / 100;
    this.camera.setUserZoom(
      Math.max(1.0, Math.min(4.0, (settings.camera.zoomPct / 100) * 2.0)),
      settings.camera.autoZoom
    );
    this.drops.autoPickup = settings.inventory.autoPickup;
    this.drops.magnetRadius = settings.inventory.pickupRadius;
    this.activities.weatherEnabled = settings.graphics.weatherEffects;
    if (shouldEmit && this.loop) {
      this.emitHud();
    }
  }

  applyOnlineTileDeltas(deltas: Array<[number, number, number]>): void {
    for (const [tx, ty, tileId] of deltas) {
      if (this.world.inBounds(tx, ty)) {
        this.world.setTile(tx, ty, tileId, true);
        this.modifiedTiles.set(`${tx},${ty}`, [tx, ty, tileId]);
      }
    }
    calculateFullWorldLight(this.world);
  }

  applyRemoteTile(tx: number, ty: number, tileId: number): void {
    if (!this.world.inBounds(tx, ty)) return;
    if (this.world.setTile(tx, ty, tileId, true)) {
      this.modifiedTiles.set(`${tx},${ty}`, [tx, ty, tileId]);
      recalculateLightRegion(this.world, tx - 1, ty - 1, tx + 1, ty + 1);
    }
  }

  performTouchAction(action: ActionButtonId): void {
    this.audio.unlock();
    if (action === 'attack') {
      this.input.mouseLeft = true;
      window.setTimeout(() => { this.input.mouseLeft = false; }, 140);
    } else if (action === 'grapple') {
      if (this.player.grappleActive) {
        this.player.releaseGrapple();
      } else {
        const tx = this.player.centerX + this.player.facing * 96;
        const ty = this.player.centerY - 72;
        if (this.player.fireGrapple(this.world, tx, ty)) {
          this.audio.playJump();
        }
      }
    } else if (action === 'dash') {
      this.player.vx = this.player.facing * 360;
      this.particles.spawnDust(this.player.centerX, this.player.centerY, '#66D9E8', 6);
      this.audio.playJump();
    } else if (action === 'interact') {
      const npc = this.getNearbyNpc();
      if (npc) this.callbacks.onInteractNpc?.(npc);
    } else if (action === 'inventory') {
      this.callbacks.onToggleInventory?.();
    } else if (action === 'mount') {
      this.toggleMount();
    } else if (action === 'heal') {
      const idx = this.inventory.slots.findIndex((s) => s && (getItemDef(s.itemId)?.healAmount ?? 0) > 0);
      if (idx >= 0) {
        const stack = this.inventory.slots[idx]!;
        const def = getItemDef(stack.itemId);
        if (def?.healAmount && this.player.hp < this.player.maxHp) {
          this.inventory.consumeFromSlot(idx, 1);
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + def.healAmount);
          this.audio.playPickup();
          this.fx.spawnDamageText(this.player.centerX, this.player.y - 6, def.healAmount, '#4ade80', '+');
          this.emitHud();
        }
      } else {
        this.pushNotice('No healing items in backpack', 'warn', 1.4);
      }
    } else if (action === 'mana') {
      this.player.mana = Math.min(this.player.maxMana, this.player.mana + 40);
      this.audio.playCraftChime();
      this.emitHud();
    }
  }

  destroy(): void {
    this.coop.dispose();
    this.audio.dispose();
    this.loop.stop();
    this.input.detach();
    this.resizeObserver?.disconnect();
    for (const unsub of this.unsubs) unsub();
    this.unsubs = [];
    this.events.clear();
  }
}
