import { FINAL_SQUARE, START_SQUARE } from '../constants/gameConfig.js';

/**
 * Selects an eligible square for the treasure chest.
 * - Never spawns on square 1 (START)
 * - Avoids squares currently occupied by players and the previous chest square
 * - On relocation, prefers squares at least 6 tiles away from the previous chest
 * - Prioritizes squares ahead of players (toward square 50)
 */
export function spawnChestSquare(players = [], previousChestSquare = null, rng = Math.random) {
  const occupied = new Set(players.map((p) => p.position));
  const highestPlayerPos = players.reduce(
    (max, p) => Math.max(max, p.position || START_SQUARE),
    START_SQUARE
  );

  const farEnough = (sq) =>
    previousChestSquare == null || Math.abs(sq - previousChestSquare) >= 6;

  // Prefer squares ahead of the pack (at least square 16, or 3+ ahead of leader, up to 50)
  const minPreferred = Math.min(44, Math.max(16, highestPlayerPos + 3));
  let candidates = [];
  for (let sq = minPreferred; sq <= FINAL_SQUARE; sq++) {
    if (!occupied.has(sq) && sq !== previousChestSquare && farEnough(sq)) {
      candidates.push(sq);
    }
  }

  // Fallback: any square in 10..50 that is unoccupied and >= 6 away from previous
  if (candidates.length === 0) {
    for (let sq = 10; sq <= FINAL_SQUARE; sq++) {
      if (!occupied.has(sq) && sq !== previousChestSquare && farEnough(sq)) {
        candidates.push(sq);
      }
    }
  }

  // Fallback: any unoccupied square 10..50 different from previous
  if (candidates.length === 0) {
    for (let sq = 10; sq <= FINAL_SQUARE; sq++) {
      if (!occupied.has(sq) && sq !== previousChestSquare) {
        candidates.push(sq);
      }
    }
  }

  // Final fallback: any unoccupied square 2..50
  if (candidates.length === 0) {
    for (let sq = 2; sq <= FINAL_SQUARE; sq++) {
      if (!occupied.has(sq) && sq !== previousChestSquare) {
        candidates.push(sq);
      }
    }
  }

  if (candidates.length === 0) {
    return FINAL_SQUARE;
  }

  const index = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
  return candidates[index];
}
