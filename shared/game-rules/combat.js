import { MAX_HEALTH, MIN_HEALTH, POWER_UPS, START_SQUARE } from '../constants/gameConfig.js';

export function clampHealth(value) {
  return Math.min(MAX_HEALTH, Math.max(MIN_HEALTH, value));
}

/**
 * Applies Medicine power-up (+3 HP, capped at MAX_HEALTH = 5).
 */
export function applyMedicine(player) {
  const healAmount = POWER_UPS.MEDICINE.heal;
  const previousHealth = player.health;
  const newHealth = clampHealth(previousHealth + healAmount);

  return {
    updatedPlayer: {
      ...player,
      health: newHealth,
    },
    healedAmount: newHealth - previousHealth,
    previousHealth,
    newHealth,
  };
}

/**
 * Applies an offensive power-up (CANNON, GUN, TAR_BARREL) from attacker to target.
 * Rejects self-targeting or invalid power-ups.
 * Eliminates and immediately respawns target at Square 1 with 5 hearts if HP reaches 0.
 */
export function applyAttack(attacker, target, powerUpType) {
  const powerUp = POWER_UPS[powerUpType];
  if (!powerUp || !powerUp.requiresTarget) {
    throw new Error(`Invalid offensive power-up: ${powerUpType}`);
  }
  if (!attacker || !target) {
    throw new Error('Both attacker and target are required.');
  }
  if (attacker.id === target.id) {
    throw new Error('Players cannot target themselves.');
  }

  const damage = powerUp.damage;
  const previousHealth = target.health;
  const reducedHealth = clampHealth(previousHealth - damage);
  const eliminated = reducedHealth <= MIN_HEALTH;

  const updatedTarget = eliminated
    ? {
        ...target,
        health: MAX_HEALTH,
        position: START_SQUARE,
        eliminations: (target.eliminations || 0) + 1,
      }
    : {
        ...target,
        health: reducedHealth,
      };

  return {
    updatedTarget,
    damageDealt: previousHealth - reducedHealth,
    previousHealth,
    healthAfterHit: reducedHealth,
    eliminated,
    respawnedSquare: eliminated ? START_SQUARE : null,
    respawnedHealth: eliminated ? MAX_HEALTH : null,
  };
}
