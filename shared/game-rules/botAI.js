import { BOT_DIFFICULTIES, FINAL_SQUARE, MAX_HEALTH, POWER_UPS } from '../constants/gameConfig.js';

/**
 * Calculates circular forward distance from a player's square to the treasure chest.
 */
function distanceToChest(playerPos, chestSquare) {
  if (chestSquare >= playerPos) {
    return chestSquare - playerPos;
  }
  return FINAL_SQUARE - playerPos + chestSquare;
}

/**
 * Chooses which opponent a bot targets when activating CANNON, GUN, or TAR_BARREL.
 */
export function chooseBotTarget(botPlayer, players, powerUpType, chestSquare, difficulty = BOT_DIFFICULTIES.MEDIUM, rng = Math.random) {
  const opponents = players.filter((p) => p.id !== botPlayer.id);
  if (opponents.length === 0) {
    return null;
  }
  if (opponents.length === 1) {
    return opponents[0];
  }

  // Easy: mostly random target selection
  if (difficulty === BOT_DIFFICULTIES.EASY) {
    const idx = Math.min(opponents.length - 1, Math.floor(rng() * opponents.length));
    return opponents[idx];
  }

  const damage = POWER_UPS[powerUpType]?.damage || 1;

  // Medium: considers health (prefers eliminating low HP) or leading player
  if (difficulty === BOT_DIFFICULTIES.MEDIUM) {
    const killable = opponents.filter((op) => op.health <= damage);
    if (killable.length > 0 && rng() < 0.75) {
      killable.sort((a, b) => distanceToChest(a.position, chestSquare) - distanceToChest(b.position, chestSquare));
      return killable[0];
    }
    const sorted = [...opponents].sort((a, b) => {
      const distDiff = distanceToChest(a.position, chestSquare) - distanceToChest(b.position, chestSquare);
      if (distDiff !== 0) return distDiff;
      return a.health - b.health;
    });
    return rng() < 0.8 ? sorted[0] : opponents[Math.floor(rng() * opponents.length)];
  }

  // Hard: optimal tactical evaluation
  const scored = opponents.map((op) => {
    const dist = distanceToChest(op.position, chestSquare);
    const isLethal = op.health <= damage;
    let score = (FINAL_SQUARE - dist) * 3;
    if (isLethal) {
      score += 120 + op.position * 2;
    } else {
      score += (5 - op.health) * 10;
    }
    if (dist <= 6) {
      score += 50;
    }
    return { opponent: op, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].opponent;
}

/**
 * Decides whether a bot should use a stacked Medicine or Weapon from its inventory before rolling.
 */
export function chooseBotInventoryAction(
  botPlayer,
  players,
  chestSquare,
  difficulty = BOT_DIFFICULTIES.MEDIUM,
  rng = Math.random
) {
  const inv = botPlayer.inventory || {};
  const opponents = players.filter((p) => p.id !== botPlayer.id);

  // 1. Heal with Medicine if wounded
  if ((inv.MEDICINE || 0) > 0 && botPlayer.health < MAX_HEALTH) {
    if (difficulty === BOT_DIFFICULTIES.HARD && botPlayer.health <= 3) {
      return { itemType: 'MEDICINE' };
    }
    if (difficulty === BOT_DIFFICULTIES.MEDIUM && botPlayer.health <= 2) {
      return { itemType: 'MEDICINE' };
    }
    if (difficulty === BOT_DIFFICULTIES.EASY && botPlayer.health <= 2 && rng() < 0.65) {
      return { itemType: 'MEDICINE' };
    }
  }

  // 2. Use stacked offensive weapon
  if (opponents.length === 0) return null;
  const availableWeapons = ['CANNON', 'GUN', 'TAR_BARREL'].filter((w) => (inv[w] || 0) > 0);
  if (availableWeapons.length === 0) return null;

  if (difficulty === BOT_DIFFICULTIES.EASY) {
    if (rng() < 0.4) {
      return { itemType: availableWeapons[Math.floor(rng() * availableWeapons.length)] };
    }
    return null;
  }

  if (difficulty === BOT_DIFFICULTIES.MEDIUM) {
    if (rng() < 0.65) {
      return { itemType: availableWeapons[0] }; // prioritizes CANNON if held
    }
    return null;
  }

  // Hard: always fire if lethal or an opponent is within 10 squares of the chest
  for (const weapon of availableWeapons) {
    const dmg = POWER_UPS[weapon].damage;
    const hasLethal = opponents.some((op) => op.health <= dmg);
    const urgentLeader = opponents.some((op) => distanceToChest(op.position, chestSquare) <= 10);
    if (hasLethal || urgentLeader || rng() < 0.75) {
      return { itemType: weapon };
    }
  }

  return null;
}
