import { FINAL_SQUARE, START_SQUARE } from '../constants/gameConfig.js';
import { getPowerUpForSquare } from '../constants/board.js';

/**
 * Computes step-by-step path along the 50-square board.
 * Stops immediately if the player collects the treasure chest on chestSquare.
 * If a player passes square 50 without collecting the chest (e.g. chest relocated behind),
 * they loop back through square 1 so gameplay never deadlocks.
 */
export function calculateMovementPath(currentPosition, diceRoll, chestSquare) {
  const steps = [];
  let pos = currentPosition;
  let collectedChest = false;

  for (let i = 0; i < diceRoll; i++) {
    pos = pos >= FINAL_SQUARE ? START_SQUARE : pos + 1;
    steps.push(pos);
    if (chestSquare && pos === chestSquare) {
      collectedChest = true;
      break;
    }
  }

  const finalSquare = steps.length > 0 ? steps[steps.length - 1] : currentPosition;
  const landedPowerUp = collectedChest ? null : getPowerUpForSquare(finalSquare);

  return {
    startSquare: currentPosition,
    finalSquare,
    steps,
    collectedChest,
    landedPowerUp,
  };
}
