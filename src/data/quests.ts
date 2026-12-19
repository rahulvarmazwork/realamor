/**
 * Shared quest, mission, badge, and avatar definitions used by both client UI and server authority.
 */

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  kind: 'solo' | 'coop';
  metric:
    | 'tilesMined'
    | 'enemiesKilled'
    | 'bossesDefeated'
    | 'itemsCrafted'
    | 'fishCaught'
    | 'cropsHarvested'
    | 'worldsExplored'
    | 'friendsCount';
  target: number;
  rewardXp: number;
  rewardCoins: number;
}

export interface BadgeDef {
  id: string;
  name: string;
  description: string;
  color: string;
  metric: 'tilesMined' | 'enemiesKilled' | 'bossesDefeated' | 'worldsExplored' | 'achievements' | 'level' | 'coopRooms';
  target: number;
}

export const QUEST_DEFS: readonly QuestDef[] = [
  {
    id: 'q_first_dig',
    title: 'Stone & Soil',
    description: 'Mine 25 tiles anywhere in the world.',
    kind: 'solo',
    metric: 'tilesMined',
    target: 25,
    rewardXp: 80,
    rewardCoins: 25,
  },
  {
    id: 'q_monster_hunter',
    title: 'Frontier Watch',
    description: 'Defeat 5 hostile creatures.',
    kind: 'solo',
    metric: 'enemiesKilled',
    target: 5,
    rewardXp: 120,
    rewardCoins: 40,
  },
  {
    id: 'q_master_artisan',
    title: 'Artisan Spark',
    description: 'Craft 3 tools, blocks, or gear items.',
    kind: 'solo',
    metric: 'itemsCrafted',
    target: 3,
    rewardXp: 90,
    rewardCoins: 30,
  },
  {
    id: 'q_deep_angler',
    title: 'Tidekeeper',
    description: 'Catch 2 fish or sunken treasures.',
    kind: 'solo',
    metric: 'fishCaught',
    target: 2,
    rewardXp: 100,
    rewardCoins: 35,
  },
  {
    id: 'q_harvest_bloom',
    title: 'Radiant Harvest',
    description: 'Harvest a grown Life Fruit crop.',
    kind: 'solo',
    metric: 'cropsHarvested',
    target: 1,
    rewardXp: 110,
    rewardCoins: 40,
  },
  {
    id: 'q_boss_trial',
    title: 'Titan Trial',
    description: 'Defeat any realm boss.',
    kind: 'solo',
    metric: 'bossesDefeated',
    target: 1,
    rewardXp: 300,
    rewardCoins: 150,
  },
  {
    id: 'q_coop_ally',
    title: 'Bound by Realm',
    description: 'Add a friend to your Realamor circle.',
    kind: 'coop',
    metric: 'friendsCount',
    target: 1,
    rewardXp: 100,
    rewardCoins: 50,
  },
  {
    id: 'q_coop_excavate',
    title: 'Guild Excavation',
    description: 'Mine 150 tiles across solo or co-op worlds.',
    kind: 'coop',
    metric: 'tilesMined',
    target: 150,
    rewardXp: 240,
    rewardCoins: 110,
  },
  {
    id: 'q_coop_vanquish',
    title: 'Legion Breaker',
    description: 'Defeat 25 enemies with your hero or party.',
    kind: 'coop',
    metric: 'enemiesKilled',
    target: 25,
    rewardXp: 280,
    rewardCoins: 130,
  },
  {
    id: 'q_coop_explorer',
    title: 'Realm Cartographer',
    description: 'Explore 3 different worlds or rooms.',
    kind: 'coop',
    metric: 'worldsExplored',
    target: 3,
    rewardXp: 200,
    rewardCoins: 90,
  },
];

export const BADGE_DEFS: readonly BadgeDef[] = [
  { id: 'explorer', name: 'Explorer', description: 'Explore 2 realms.', color: '#66D9E8', metric: 'worldsExplored', target: 2 },
  { id: 'warrior', name: 'Warrior', description: 'Defeat 10 enemies.', color: '#EF777E', metric: 'enemiesKilled', target: 10 },
  { id: 'master_builder', name: 'Master Builder', description: 'Mine 100 tiles.', color: '#57C995', metric: 'tilesMined', target: 100 },
  { id: 'boss_slayer', name: 'Boss Slayer', description: 'Defeat 1 boss.', color: '#F0A65A', metric: 'bossesDefeated', target: 1 },
  { id: 'treasure_hunter', name: 'Treasure Hunter', description: 'Unlock 4 achievements.', color: '#F4C76B', metric: 'achievements', target: 4 },
  { id: 'legendary', name: 'Legendary Adventurer', description: 'Reach player level 5.', color: '#A78BFA', metric: 'level', target: 5 },
  { id: 'team_champion', name: 'Team Champion', description: 'Join 2 multiplayer rooms.', color: '#66D9E8', metric: 'coopRooms', target: 2 },
];

export const PROFILE_AVATARS = [
  { id: 'knight', label: 'Aegis Knight', bg: '#1e3a5f', accent: '#66D9E8', symbol: '⚔' },
  { id: 'mage', label: 'Star Mage', bg: '#312e81', accent: '#A78BFA', symbol: '✦' },
  { id: 'ranger', label: 'Sylvan Ranger', bg: '#14532d', accent: '#57C995', symbol: '➶' },
  { id: 'summoner', label: 'Spirit Caller', bg: '#4c1d95', accent: '#F4C76B', symbol: '◈' },
  { id: 'nomad', label: 'Dune Nomad', bg: '#78350f', accent: '#F0A65A', symbol: '☾' },
  { id: 'phoenix', label: 'Ashen Warden', bg: '#7f1d1d', accent: '#EF777E', symbol: '❖' },
] as const;

export const PROFILE_BACKGROUNDS = [
  { id: 'midnight', label: 'Midnight Citadel', css: 'linear-gradient(135deg, #101827 0%, #1e3a5f 60%, #312e81 100%)' },
  { id: 'aurora', label: 'Aurora Peaks', css: 'linear-gradient(135deg, #0f172a 0%, #0e7490 55%, #4c1d95 100%)' },
  { id: 'ember', label: 'Ember Hollow', css: 'linear-gradient(135deg, #1f1014 0%, #7f1d1d 55%, #92400e 100%)' },
  { id: 'emerald', label: 'Enchanted Canopy', css: 'linear-gradient(135deg, #0b1f18 0%, #14532d 55%, #1e3a5f 100%)' },
] as const;

export const PROFILE_TITLES = [
  'Wanderer',
  'Realm Seeker',
  'Crystal Delver',
  'Dawnblade',
  'Starforger',
  'Boss Vanquisher',
  'Guild Captain',
] as const;
