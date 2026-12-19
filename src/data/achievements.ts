/**
 * Data-driven achievement definitions tracked via the EventBus.
 */

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  category: 'exploration' | 'combat' | 'crafting' | 'life' | 'boss';
  rewardCoins: number;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'first_strike',
    name: 'First Strike',
    description: 'Defeat your first hostile creature.',
    category: 'combat',
    rewardCoins: 15,
  },
  {
    id: 'tree_feller',
    name: 'Timber!',
    description: 'Harvest wood from a surface tree.',
    category: 'exploration',
    rewardCoins: 10,
  },
  {
    id: 'deep_delver',
    name: 'Deep Delver',
    description: 'Mine 100 tiles underground.',
    category: 'exploration',
    rewardCoins: 30,
  },
  {
    id: 'master_crafter',
    name: 'Forgehand',
    description: 'Craft your first item or tool.',
    category: 'crafting',
    rewardCoins: 20,
  },
  {
    id: 'bird_whisperer',
    name: 'Bird Whisperer',
    description: 'Catch a wild bird with the Bird Net.',
    category: 'life',
    rewardCoins: 25,
  },
  {
    id: 'first_catch',
    name: 'Patient Angler',
    description: 'Reel in a fish or treasure while fishing.',
    category: 'life',
    rewardCoins: 25,
  },
  {
    id: 'green_thumb',
    name: 'Green Thumb',
    description: 'Harvest a grown Life Fruit crop.',
    category: 'life',
    rewardCoins: 25,
  },
  {
    id: 'warden_slayer',
    name: 'Warden Slayer',
    description: 'Defeat the Verdant Warden.',
    category: 'boss',
    rewardCoins: 100,
  },
  {
    id: 'colossus_breaker',
    name: 'Colossus Breaker',
    description: 'Defeat the Crystal Colossus.',
    category: 'boss',
    rewardCoins: 150,
  },
  {
    id: 'wyrm_vanquisher',
    name: 'Wyrm Vanquisher',
    description: 'Defeat the Ashen Wyrm.',
    category: 'boss',
    rewardCoins: 250,
  },
];
