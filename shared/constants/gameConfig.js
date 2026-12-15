export const MAX_HEALTH = 5;
export const MIN_HEALTH = 0;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const START_SQUARE = 1;
export const FINAL_SQUARE = 50;
export const DEFAULT_CHEST_RELOCATE_ROUNDS = 3;
export const DEFAULT_CHEST_RELOCATE_ROLLS = 8;
export const TURN_TIMEOUT_MS = 5000;

export const GAME_MODES = {
  FRIENDS: 'friends',
  BOTS: 'bots',
};

export const BOT_DIFFICULTIES = {
  EASY: 'easy',
  MEDIUM: 'medium',
  HARD: 'hard',
};

export const POWER_UPS = {
  CANNON: {
    id: 'CANNON',
    name: 'Cannon Shot',
    shortName: 'Cannon',
    description: 'Fire a heavy cannonball at an opponent to remove 2 hearts.',
    damage: 2,
    heal: 0,
    requiresTarget: true,
    color: '#ff3b5c',
    accent: '#ff9e00',
    icon: 'cannon',
  },
  MEDICINE: {
    id: 'MEDICINE',
    name: 'Medicine',
    shortName: 'Medicine',
    description: 'Restore 3 health hearts (up to max 5 hearts).',
    damage: 0,
    heal: 3,
    requiresTarget: false,
    color: '#00e676',
    accent: '#b9f6ca',
    icon: 'medicine',
  },
  GUN: {
    id: 'GUN',
    name: 'Blaster Gun',
    shortName: 'Gun',
    description: 'Shoot a selected opponent to remove 1 health heart.',
    damage: 1,
    heal: 0,
    requiresTarget: true,
    color: '#00e5ff',
    accent: '#84ffff',
    icon: 'gun',
  },
  TAR_BARREL: {
    id: 'TAR_BARREL',
    name: 'Tar Barrel',
    shortName: 'Tar Barrel',
    description: 'Drop a heavy tar barrel on an opponent to remove 1 health heart.',
    damage: 1,
    heal: 0,
    requiresTarget: true,
    color: '#aa00ff',
    accent: '#ea80fc',
    icon: 'barrel',
  },
};

export const POWER_UP_CYCLE = ['CANNON', 'MEDICINE', 'GUN', 'TAR_BARREL'];

export const AVATARS = [
  {
    id: 'cyber-knight',
    name: 'Cyber Knight',
    color: '#00e5ff',
    secondaryColor: '#0077ff',
    visorColor: '#ffea00',
    badge: '🛡️',
    shape: 'knight',
  },
  {
    id: 'crimson-commando',
    name: 'Crimson Commando',
    color: '#ff2e63',
    secondaryColor: '#9b002c',
    visorColor: '#00ffcc',
    badge: '🔥',
    shape: 'commando',
  },
  {
    id: 'neon-bandit',
    name: 'Neon Bandit',
    color: '#b8ff00',
    secondaryColor: '#00b84d',
    visorColor: '#ff00aa',
    badge: '⚡',
    shape: 'bandit',
  },
  {
    id: 'gold-bot',
    name: 'Solar Raider',
    color: '#ffb703',
    secondaryColor: '#fb5607',
    visorColor: '#ffffff',
    badge: '👑',
    shape: 'raider',
  },
];

export const PLAYER_COLORS = ['#00e5ff', '#ff2e63', '#b8ff00', '#ffb703'];

export const TURN_PHASES = {
  ROLL: 'ROLL',
  SELECT_TARGET: 'SELECT_TARGET',
  GAME_OVER: 'GAME_OVER',
};

export function createEmptyInventory() {
  return {
    CANNON: 0,
    MEDICINE: 0,
    GUN: 0,
    TAR_BARREL: 0,
  };
}
