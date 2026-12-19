/**
 * Complete data schema & defaults for the VEYLORIA In-Game Settings System.
 * Every field maps to real game, audio, camera, graphics, touch HUD, or accessibility behavior.
 */

export type ActionButtonId =
  | 'attack'
  | 'jump'
  | 'interact'
  | 'build'
  | 'mine'
  | 'grapple'
  | 'dash'
  | 'inventory'
  | 'map'
  | 'heal'
  | 'mana'
  | 'mount';

export type ButtonShape = 'circle' | 'square' | 'rounded';
export type ButtonIconSize = 'sm' | 'md' | 'lg';
export type ButtonBgStyle = 'transparent' | 'solid';
export type LayoutPresetId = 'default' | 'leftHanded' | 'rightHanded' | 'custom1' | 'custom2' | 'custom3';
export type LanguageCode = 'en' | 'hi' | 'es' | 'fr' | 'de' | 'ja' | 'ko' | 'pt' | 'zh';
export type ColorblindMode = 'none' | 'deuteranopia' | 'protanopia' | 'tritanopia';
export type QualityPreset = 'low' | 'medium' | 'high' | 'ultra';
export type FpsLimit = 30 | 60 | 90 | 120 | 0; // 0 = Unlocked
export type VibrationPreset = 'off' | 'light' | 'medium' | 'strong' | 'custom';

export interface ActionButtonConfig {
  id: ActionButtonId;
  label: string;
  xPct: number; // 0..100 horizontal viewport %
  yPct: number; // 0..100 vertical viewport %
  size: number; // 50..200 (%)
  opacity: number; // 10..100 (%)
  shape: ButtonShape;
  iconSize: ButtonIconSize;
  bgStyle: ButtonBgStyle;
  hidden: boolean;
  holdDurationMs: number;
  doubleTapAction: 'none' | 'dash' | 'heal' | 'mount' | 'grapple';
}

export interface ControlLayoutProfile {
  movementType: 'joystick' | 'dpad';
  joystickPosition: 'left' | 'right' | 'custom';
  joystickXPct: number;
  joystickYPct: number;
  joystickSize: number; // 60..160 (%)
  joystickOpacity: number; // 10..100 (%)
  joystickDeadZone: number; // 0..50 (%)
  buttonSpacing: number; // 0..24 px
  touchResponse: number; // 1..100
  buttons: Record<ActionButtonId, ActionButtonConfig>;
}

export interface VeyloriaSettings {
  version: 1;
  controls: {
    activePreset: LayoutPresetId;
    movementSensitivity: number; // 1..100
    sprintMode: 'hold' | 'toggle';
    jumpMode: 'tap' | 'hold';
    doubleJumpMode: 'auto' | 'manual';
    autoJump: boolean;
    autoClimb: boolean;
    showTouchControls: 'auto' | 'always' | 'never';
    leftHanded: boolean;
    simplifiedControls: boolean;
    touchSensitivity: number; // 1..100
    joystickSensitivity: number; // 1..100
    cameraSensitivity: number; // 1..100
    aimSensitivity: number; // 1..100
    miningSensitivity: number; // 1..100
    buildingSensitivity: number; // 1..100
    dragSensitivity: number; // 1..100
    scrollSensitivity: number; // 1..100
    uiTouchResponse: number; // 1..100
    presets: Record<LayoutPresetId, ControlLayoutProfile>;
  };
  vibration: {
    enabled: boolean;
    preset: VibrationPreset;
    intensity: number; // 0..100
    buttonPress: boolean;
    mining: boolean;
    weaponAttack: boolean;
    enemyHit: boolean;
    playerDamage: boolean;
    bossAttack: boolean;
    explosion: boolean;
    environment: boolean;
    notification: boolean;
    controllerVibration: boolean;
  };
  graphics: {
    quality: QualityPreset;
    fpsLimit: FpsLimit;
    resolutionScale: number; // 50..100
    fullscreen: boolean;
    vsync: boolean;
    dynamicLighting: 'off' | 'low' | 'high';
    shadows: 'off' | 'low' | 'high';
    particles: 'low' | 'medium' | 'high';
    waterEffects: 'low' | 'high';
    backgroundQuality: 'low' | 'high';
    weatherEffects: boolean;
    screenShake: boolean;
    motionBlur: boolean;
    bloom: boolean;
    ambientOcclusion: boolean;
    batterySaver: boolean;
    performanceMode: boolean;
    lowEndMode: boolean;
    backgroundFpsLimit: number;
  };
  audio: {
    master: number; // 0..100
    music: number;
    sfx: number;
    environment: number;
    weapons: number;
    enemies: number;
    npcs: number;
    ui: number;
    bossMusic: number;
    muteWhenMinimized: boolean;
    muteDuringCalls: boolean;
    reduceLoudEffects: boolean;
    randomizeMusic: boolean;
    voiceChatVolume: number;
  };
  hud: {
    showHealth: boolean;
    showMana: boolean;
    showMinimap: boolean;
    showCompass: boolean;
    showClock: boolean;
    showCoordinates: boolean;
    showFps: boolean;
    showPing: boolean;
    showQuestTracker: boolean;
    showBossBar: boolean;
    showDamageNumbers: boolean;
    showFloatingItemNames: boolean;
    showEnemyHealthBars: boolean;
    showBuffIcons: boolean;
    showNotifications: boolean;
    showNetworkUsage: boolean;
    hudScale: number; // 50..200
    textSize: 'sm' | 'md' | 'lg';
    uiTransparency: number; // 20..100
    healthOpacity: number; // 10..100
    manaOpacity: number;
    inventoryOpacity: number;
    minimapOpacity: number;
    joystickOpacity: number;
    actionButtonOpacity: number;
    questOpacity: number;
    hideHudTemporarily: boolean;
    autoHideIdle: boolean;
    iconTheme: 'classic' | 'crystal' | 'ember';
  };
  camera: {
    follow: boolean;
    smoothing: number; // 0..100
    sensitivity: number; // 1..100
    zoomPct: number; // 50..200 (100% == 2.0x engine zoom)
    autoZoom: boolean;
    shakeIntensity: number; // 0..100
    offsetX: number; // -120..120 px
    offsetY: number; // -120..120 px
    bossCameraMode: boolean;
    boundaries: boolean;
  };
  inventory: {
    autoSort: boolean;
    autoStack: boolean;
    quickPickup: boolean;
    autoPickup: boolean;
    pickupRadius: number; // 32..160 px
    quickHeal: boolean;
    quickMana: boolean;
    favouriteItems: boolean;
    itemTooltips: boolean;
    quantityDisplay: boolean;
    chestSorting: boolean;
    gridColumns: 8 | 10;
    hotbarPosition: 'bottom' | 'top';
    protectedItemIds: string[];
  };
  gameplay: {
    autoPause: boolean;
    autosave: boolean;
    autoEquip: boolean;
    autoSelectTool: boolean;
    smartMining: boolean;
    smartBuilding: boolean;
    autoTargeting: boolean;
    showItemDrops: boolean;
    showInteractionPrompts: boolean;
    questNotifications: boolean;
    tutorialHints: boolean;
    friendlyFire: boolean;
    difficulty: 'relaxed' | 'standard' | 'heroic';
  };
  accessibility: {
    colorblindMode: ColorblindMode;
    highContrast: boolean;
    largerText: boolean;
    largerTouchTargets: boolean;
    reducedFlashing: boolean;
    reducedShake: boolean;
    reducedMotion: boolean;
    subtitles: boolean;
    dialogueSpeed: number; // 1..100
    holdToToggle: boolean;
    chatTextSize: 'sm' | 'md' | 'lg';
    chatNotifications: boolean;
  };
  language: {
    locale: LanguageCode;
    numberFormat: 'system' | 'en-US' | 'en-IN' | 'de-DE' | 'ja-JP';
    clock24h: boolean;
    subtitleLanguage: LanguageCode;
  };
  privacy: {
    cloudSyncEnabled: boolean;
    allowFriendInvites: boolean;
    allowPublicRoomJoins: boolean;
    showOnlineStatus: boolean;
    sharePlayStats: boolean;
    gamepadPreset: 'standard' | 'southpaw' | 'custom';
  };
}

export const ACTION_BUTTON_ORDER: ActionButtonId[] = [
  'attack',
  'jump',
  'mine',
  'build',
  'interact',
  'grapple',
  'dash',
  'heal',
  'mana',
  'mount',
  'inventory',
  'map',
];

function createDefaultButtons(mirrored = false): Record<ActionButtonId, ActionButtonConfig> {
  const mx = (pct: number) => (mirrored ? 100 - pct : pct);
  return {
    attack: { id: 'attack', label: 'Attack', xPct: mx(88), yPct: 72, size: 112, opacity: 88, shape: 'circle', iconSize: 'lg', bgStyle: 'solid', hidden: false, holdDurationMs: 180, doubleTapAction: 'none' },
    jump: { id: 'jump', label: 'Jump', xPct: mx(88), yPct: 54, size: 100, opacity: 85, shape: 'circle', iconSize: 'md', bgStyle: 'solid', hidden: false, holdDurationMs: 160, doubleTapAction: 'none' },
    mine: { id: 'mine', label: 'Mine', xPct: mx(76), yPct: 74, size: 92, opacity: 82, shape: 'rounded', iconSize: 'md', bgStyle: 'solid', hidden: false, holdDurationMs: 160, doubleTapAction: 'none' },
    build: { id: 'build', label: 'Build', xPct: mx(76), yPct: 57, size: 88, opacity: 82, shape: 'rounded', iconSize: 'md', bgStyle: 'solid', hidden: false, holdDurationMs: 160, doubleTapAction: 'none' },
    interact: { id: 'interact', label: 'Talk', xPct: mx(65), yPct: 68, size: 84, opacity: 82, shape: 'rounded', iconSize: 'sm', bgStyle: 'transparent', hidden: false, holdDurationMs: 180, doubleTapAction: 'none' },
    grapple: { id: 'grapple', label: 'Grapple', xPct: mx(65), yPct: 52, size: 82, opacity: 80, shape: 'circle', iconSize: 'sm', bgStyle: 'transparent', hidden: false, holdDurationMs: 160, doubleTapAction: 'none' },
    dash: { id: 'dash', label: 'Dash', xPct: mx(77), yPct: 41, size: 80, opacity: 80, shape: 'circle', iconSize: 'sm', bgStyle: 'transparent', hidden: false, holdDurationMs: 140, doubleTapAction: 'none' },
    heal: { id: 'heal', label: 'Heal', xPct: mx(15), yPct: 38, size: 78, opacity: 82, shape: 'rounded', iconSize: 'sm', bgStyle: 'solid', hidden: false, holdDurationMs: 180, doubleTapAction: 'none' },
    mana: { id: 'mana', label: 'Mana', xPct: mx(25), yPct: 38, size: 78, opacity: 82, shape: 'rounded', iconSize: 'sm', bgStyle: 'solid', hidden: false, holdDurationMs: 180, doubleTapAction: 'none' },
    mount: { id: 'mount', label: 'Mount', xPct: mx(89), yPct: 37, size: 78, opacity: 80, shape: 'rounded', iconSize: 'sm', bgStyle: 'transparent', hidden: false, holdDurationMs: 180, doubleTapAction: 'none' },
    inventory: { id: 'inventory', label: 'Bag', xPct: mx(92), yPct: 86, size: 76, opacity: 80, shape: 'square', iconSize: 'sm', bgStyle: 'solid', hidden: true, holdDurationMs: 180, doubleTapAction: 'none' },
    map: { id: 'map', label: 'Map', xPct: mx(81), yPct: 86, size: 76, opacity: 80, shape: 'square', iconSize: 'sm', bgStyle: 'solid', hidden: true, holdDurationMs: 180, doubleTapAction: 'none' },
  };
}

export function createLayoutPreset(preset: LayoutPresetId): ControlLayoutProfile {
  if (preset === 'leftHanded') {
    return {
      movementType: 'joystick',
      joystickPosition: 'right',
      joystickXPct: 84,
      joystickYPct: 68,
      joystickSize: 105,
      joystickOpacity: 78,
      joystickDeadZone: 12,
      buttonSpacing: 8,
      touchResponse: 70,
      buttons: createDefaultButtons(true),
    };
  }
  return {
    movementType: preset === 'rightHanded' ? 'dpad' : 'joystick',
    joystickPosition: 'left',
    joystickXPct: 14,
    joystickYPct: 68,
    joystickSize: 105,
    joystickOpacity: 78,
    joystickDeadZone: 12,
    buttonSpacing: 8,
    touchResponse: 70,
    buttons: createDefaultButtons(false),
  };
}

export function createDefaultSettings(): VeyloriaSettings {
  return {
    version: 1,
    controls: {
      activePreset: 'default',
      movementSensitivity: 65,
      sprintMode: 'hold',
      jumpMode: 'hold',
      doubleJumpMode: 'manual',
      autoJump: false,
      autoClimb: true,
      showTouchControls: 'auto',
      leftHanded: false,
      simplifiedControls: false,
      touchSensitivity: 60,
      joystickSensitivity: 65,
      cameraSensitivity: 55,
      aimSensitivity: 60,
      miningSensitivity: 65,
      buildingSensitivity: 60,
      dragSensitivity: 55,
      scrollSensitivity: 50,
      uiTouchResponse: 75,
      presets: {
        default: createLayoutPreset('default'),
        leftHanded: createLayoutPreset('leftHanded'),
        rightHanded: createLayoutPreset('rightHanded'),
        custom1: createLayoutPreset('custom1'),
        custom2: createLayoutPreset('custom2'),
        custom3: createLayoutPreset('custom3'),
      },
    },
    vibration: {
      enabled: true,
      preset: 'medium',
      intensity: 65,
      buttonPress: true,
      mining: true,
      weaponAttack: true,
      enemyHit: true,
      playerDamage: true,
      bossAttack: true,
      explosion: true,
      environment: false,
      notification: true,
      controllerVibration: true,
    },
    graphics: {
      quality: 'high',
      fpsLimit: 60,
      resolutionScale: 100,
      fullscreen: false,
      vsync: true,
      dynamicLighting: 'high',
      shadows: 'high',
      particles: 'high',
      waterEffects: 'high',
      backgroundQuality: 'high',
      weatherEffects: true,
      screenShake: true,
      motionBlur: false,
      bloom: true,
      ambientOcclusion: true,
      batterySaver: false,
      performanceMode: false,
      lowEndMode: false,
      backgroundFpsLimit: 15,
    },
    audio: {
      master: 70,
      music: 55,
      sfx: 80,
      environment: 65,
      weapons: 80,
      enemies: 75,
      npcs: 70,
      ui: 65,
      bossMusic: 80,
      muteWhenMinimized: true,
      muteDuringCalls: true,
      reduceLoudEffects: false,
      randomizeMusic: true,
      voiceChatVolume: 75,
    },
    hud: {
      showHealth: true,
      showMana: true,
      showMinimap: true,
      showCompass: true,
      showClock: true,
      showCoordinates: false,
      showFps: false,
      showPing: true,
      showQuestTracker: true,
      showBossBar: true,
      showDamageNumbers: true,
      showFloatingItemNames: true,
      showEnemyHealthBars: true,
      showBuffIcons: true,
      showNotifications: true,
      showNetworkUsage: false,
      hudScale: 100,
      textSize: 'md',
      uiTransparency: 92,
      healthOpacity: 100,
      manaOpacity: 100,
      inventoryOpacity: 96,
      minimapOpacity: 92,
      joystickOpacity: 78,
      actionButtonOpacity: 85,
      questOpacity: 90,
      hideHudTemporarily: false,
      autoHideIdle: false,
      iconTheme: 'classic',
    },
    camera: {
      follow: true,
      smoothing: 68,
      sensitivity: 55,
      zoomPct: 100,
      autoZoom: false,
      shakeIntensity: 75,
      offsetX: 0,
      offsetY: -10,
      bossCameraMode: true,
      boundaries: true,
    },
    inventory: {
      autoSort: false,
      autoStack: true,
      quickPickup: true,
      autoPickup: true,
      pickupRadius: 68,
      quickHeal: true,
      quickMana: true,
      favouriteItems: true,
      itemTooltips: true,
      quantityDisplay: true,
      chestSorting: true,
      gridColumns: 10,
      hotbarPosition: 'bottom',
      protectedItemIds: ['copper_pickaxe', 'wood_axe', 'iron_sword', 'obsidian_wings'],
    },
    gameplay: {
      autoPause: false,
      autosave: true,
      autoEquip: false,
      autoSelectTool: true,
      smartMining: true,
      smartBuilding: false,
      autoTargeting: true,
      showItemDrops: true,
      showInteractionPrompts: true,
      questNotifications: true,
      tutorialHints: true,
      friendlyFire: false,
      difficulty: 'standard',
    },
    accessibility: {
      colorblindMode: 'none',
      highContrast: false,
      largerText: false,
      largerTouchTargets: false,
      reducedFlashing: false,
      reducedShake: false,
      reducedMotion: false,
      subtitles: true,
      dialogueSpeed: 60,
      holdToToggle: false,
      chatTextSize: 'md',
      chatNotifications: true,
    },
    language: {
      locale: 'en',
      numberFormat: 'system',
      clock24h: false,
      subtitleLanguage: 'en',
    },
    privacy: {
      cloudSyncEnabled: true,
      allowFriendInvites: true,
      allowPublicRoomJoins: true,
      showOnlineStatus: true,
      sharePlayStats: true,
      gamepadPreset: 'standard',
    },
  };
}
