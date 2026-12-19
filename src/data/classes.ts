/**
 * Four playable combat classes and full character customization options:
 * hairstyles, hair/skin/eye/shirt/undershirt/pants colours, and vanity outfits.
 */

export type ClassId = 'vanguard' | 'ranger' | 'arcanist' | 'warden';
export type HairStyleId = 'classic' | 'spiky' | 'long' | 'bob' | 'ponytail' | 'mohawk' | 'curly' | 'twintails';
export type EyeStyleId = 'standard' | 'anime' | 'cheerful' | 'glowing';
export type VanityOutfitId = 'explorer' | 'knight' | 'ninja' | 'wizard' | 'futuristic' | 'royal';

export interface ClassDef {
  id: ClassId;
  name: string;
  role: string;
  description: string;
  hpBonus: number;
  defenseBonus: number;
  critBonus: number;
  meleeMult: number;
  rangedMult: number;
  magicMult: number;
  summonAura: boolean;
  starterWeaponId: string;
  accentColor: string;
}

export const CLASSES: Record<ClassId, ClassDef> = {
  vanguard: {
    id: 'vanguard',
    name: 'Melee',
    role: 'Vanguard',
    description: 'Swords & heavy armor. +25% melee damage, +8 DEF, +4% crit.',
    hpBonus: 20,
    defenseBonus: 8,
    critBonus: 4,
    meleeMult: 1.25,
    rangedMult: 1.0,
    magicMult: 1.0,
    summonAura: false,
    starterWeaponId: 'magma_blade',
    accentColor: '#f59e0b',
  },
  ranger: {
    id: 'ranger',
    name: 'Ranger',
    role: 'Marksman',
    description: 'Bows & projectiles. +30% ranged damage, +10% crit chance.',
    hpBonus: 0,
    defenseBonus: 4,
    critBonus: 10,
    meleeMult: 1.0,
    rangedMult: 1.3,
    magicMult: 1.0,
    summonAura: false,
    starterWeaponId: 'bone_bow',
    accentColor: '#10b981',
  },
  arcanist: {
    id: 'arcanist',
    name: 'Mage',
    role: 'Arcanist',
    description: 'Staffs & spells. +30% magic damage, rapid mana regeneration.',
    hpBonus: 0,
    defenseBonus: 2,
    critBonus: 8,
    meleeMult: 1.0,
    rangedMult: 1.0,
    magicMult: 1.3,
    summonAura: false,
    starterWeaponId: 'fire_staff',
    accentColor: '#38bdf8',
  },
  warden: {
    id: 'warden',
    name: 'Summoner',
    role: 'Warden',
    description: 'Companions & spirit wisp that auto-attacks nearby foes.',
    hpBonus: 0,
    defenseBonus: 4,
    critBonus: 5,
    meleeMult: 1.05,
    rangedMult: 1.05,
    magicMult: 1.15,
    summonAura: true,
    starterWeaponId: 'living_staff',
    accentColor: '#a78bfa',
  },
};

export const CLASS_LIST: readonly ClassDef[] = Object.values(CLASSES);

export const HAIR_STYLES: ReadonlyArray<{ id: HairStyleId; label: string }> = [
  { id: 'classic', label: 'Classic' },
  { id: 'spiky', label: 'Spiky' },
  { id: 'long', label: 'Long' },
  { id: 'bob', label: 'Bob' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'mohawk', label: 'Mohawk' },
  { id: 'curly', label: 'Curly' },
  { id: 'twintails', label: 'Twin Tails' },
];

export const EYE_STYLES: ReadonlyArray<{ id: EyeStyleId; label: string }> = [
  { id: 'standard', label: 'Classic' },
  { id: 'anime', label: 'Sharp' },
  { id: 'cheerful', label: 'Bright' },
  { id: 'glowing', label: 'Mystic' },
];

export const VANITY_OUTFITS: ReadonlyArray<{ id: VanityOutfitId; label: string; desc: string }> = [
  { id: 'explorer', label: 'Explorer', desc: 'Miner helm with warm headlamp' },
  { id: 'knight', label: 'Knight Armour', desc: 'Steel visor & plume' },
  { id: 'ninja', label: 'Ninja Garb', desc: 'Masked hood & crimson headband' },
  { id: 'wizard', label: 'Wizard Robes', desc: 'Pointed hat & starry trim' },
  { id: 'futuristic', label: 'Futuristic Suit', desc: 'Neon visor & cyber armor' },
  { id: 'royal', label: 'Royal Costume', desc: 'Gold crown & flowing cape' },
];

export interface CharacterAppearance {
  name: string;
  classId: ClassId;
  hairStyle: HairStyleId;
  skinColor: string;
  hairColor: string;
  eyeStyle: EyeStyleId;
  eyeColor: string;
  shirtColor: string;
  undershirtColor: string;
  pantsColor: string;
  helmetColor: string;
  vanityOutfit: VanityOutfitId;
  /** Legacy compatibility alias mirroring shirtColor. */
  tunicColor: string;
}

export const DEFAULT_APPEARANCE: CharacterAppearance = {
  name: 'Explorer',
  classId: 'vanguard',
  hairStyle: 'classic',
  skinColor: '#f0c49b',
  hairColor: '#4f321a',
  eyeStyle: 'standard',
  eyeColor: '#1e293b',
  shirtColor: '#2f5270',
  undershirtColor: '#cbd5e1',
  pantsColor: '#3b4a61',
  helmetColor: '#b8762c',
  vanityOutfit: 'explorer',
  tunicColor: '#2f5270',
};

export function normalizeAppearance(partial: Partial<CharacterAppearance> | undefined): CharacterAppearance {
  const shirt = partial?.shirtColor ?? partial?.tunicColor ?? DEFAULT_APPEARANCE.shirtColor;
  return {
    ...DEFAULT_APPEARANCE,
    ...partial,
    shirtColor: shirt,
    tunicColor: shirt,
    name: (partial?.name ?? 'Explorer').trim() || 'Explorer',
  };
}

export const SKIN_SWATCHES = ['#fde2c8', '#f0c49b', '#d9a072', '#b0784a', '#7c4d2e', '#4f2f1d'];
export const HAIR_SWATCHES = ['#1f1916', '#4f321a', '#9c622b', '#e0b85a', '#c93c37', '#38bdf8', '#a855f7', '#e2e8f0'];
export const EYE_SWATCHES = ['#1e293b', '#2563eb', '#16a34a', '#b45309', '#9333ea', '#e11d48'];
export const SHIRT_SWATCHES = ['#2f5270', '#2e6e4e', '#7f1d1d', '#5b21b6', '#b45309', '#0f766e', '#be123c', '#334155'];
export const UNDERSHIRT_SWATCHES = ['#f1f5f9', '#cbd5e1', '#fde68a', '#bae6fd', '#fecdd3', '#1e293b'];
export const PANTS_SWATCHES = ['#3b4a61', '#27272a', '#44403c', '#1e3a5f', '#3f6212', '#581c87'];
export const HELMET_SWATCHES = ['#b8762c', '#64748b', '#eab308', '#0ea5e9', '#be123c', '#10b981', '#8b5cf6'];
