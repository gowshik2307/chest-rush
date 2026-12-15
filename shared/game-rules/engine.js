import {
  AVATARS,
  BOT_DIFFICULTIES,
  DEFAULT_CHEST_RELOCATE_ROLLS,
  MAX_HEALTH,
  MAX_PLAYERS,
  MIN_PLAYERS,
  PLAYER_COLORS,
  POWER_UPS,
  START_SQUARE,
  TURN_PHASES,
  TURN_TIMEOUT_MS,
  createEmptyInventory,
} from '../constants/gameConfig.js';
import { DEFAULT_MAP_ID, getMapMeta } from '../constants/board.js';
import { rollDiceValue } from './dice.js';
import { calculateMovementPath } from './movement.js';
import { applyAttack, applyMedicine } from './combat.js';
import { spawnChestSquare } from './chest.js';

/**
 * Creates a fresh, authoritative game state for 2-4 players.
 */
export function createGameState({
  players = [],
  chestRelocateRolls = null,
  chestRelocateRounds = null,
  botDifficulty = BOT_DIFFICULTIES.MEDIUM,
  gameMode = 'offline',
  mapId = DEFAULT_MAP_ID,
  rng = Math.random,
} = {}) {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new Error(`CHEST RUSH requires between ${MIN_PLAYERS} and ${MAX_PLAYERS} players.`);
  }

  const normalizedPlayers = players.map((p, index) => {
    const avatarObj = AVATARS.find((a) => a.id === p.avatar) || AVATARS[index % AVATARS.length];
    return {
      id: p.id,
      userId: p.userId || p.id,
      username: (p.username || `Player ${index + 1}`).trim(),
      avatar: avatarObj.id,
      color: p.color || avatarObj.color || PLAYER_COLORS[index % PLAYER_COLORS.length],
      isBot: Boolean(p.isBot),
      botDifficulty: p.botDifficulty || botDifficulty,
      position: START_SQUARE,
      health: MAX_HEALTH,
      inventory: { ...createEmptyInventory(), ...(p.inventory || {}) },
      eliminations: 0,
      damageDealt: 0,
      powerUpsUsed: 0,
      connected: p.isBot ? true : p.connected !== false,
    };
  });

  const chestSquare = spawnChestSquare(normalizedPlayers, null, rng);
  const now = Date.now();
  const resolvedMap = getMapMeta(mapId);

  return {
    gameMode,
    mapId: resolvedMap.id,
    players: normalizedPlayers,
    currentTurnIndex: 0,
    turnPhase: TURN_PHASES.ROLL,
    turnDeadline: now + TURN_TIMEOUT_MS,
    round: 1,
    rollCount: 0,
    chestSquare,
    chestRelocateRolls: Math.max(
      1,
      Number(chestRelocateRolls ?? chestRelocateRounds) || DEFAULT_CHEST_RELOCATE_ROLLS
    ),
    lastDiceRoll: null,
    lastMovement: null,
    movementLockUntil: null,
    pendingPowerUp: null,
    winnerId: null,
    startedAt: now,
    endedAt: null,
    actionLog: [
      {
        id: `init-${now}`,
        type: 'GAME_STARTED',
        message: `Match started! Treasure chest spawned at square ${chestSquare}.`,
        timestamp: now,
      },
    ],
  };
}

export function getCurrentPlayer(state) {
  return state.players[state.currentTurnIndex] || null;
}

function appendLog(actionLog, entry) {
  const next = [
    ...actionLog,
    {
      id: `${entry.type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
      ...entry,
    },
  ];
  return next.slice(-30);
}

/**
 * Advances turn to next player, increments round when wrapping, and relocates chest if configured.
 */
export function advanceTurn(state, rng = Math.random) {
  if (state.turnPhase === TURN_PHASES.GAME_OVER) {
    return { state, events: [] };
  }

  const nextIndex = (state.currentTurnIndex + 1) % state.players.length;
  const wrappedRound = nextIndex === 0;
  const nextRound = wrappedRound ? state.round + 1 : state.round;
  let nextChestSquare = state.chestSquare;
  let actionLog = state.actionLog;
  const events = [];

  if (state.rollCount > 0 && state.rollCount % state.chestRelocateRolls === 0) {
    nextChestSquare = spawnChestSquare(state.players, state.chestSquare, rng);
    const msg = `After ${state.chestRelocateRolls} rolls, the treasure chest relocated to square ${nextChestSquare}!`;
    actionLog = appendLog(actionLog, { type: 'CHEST_RELOCATED', message: msg, chestSquare: nextChestSquare });
    events.push({ type: 'CHEST_RELOCATED', chestSquare: nextChestSquare, rollCount: state.rollCount, message: msg });
  }

  const nextPlayer = state.players[nextIndex];
  events.push({
    type: 'TURN_CHANGED',
    currentTurnIndex: nextIndex,
    playerId: nextPlayer.id,
    round: nextRound,
  });

  const lockEnd = Math.max(Date.now(), state.movementLockUntil || 0);

  return {
    state: {
      ...state,
      currentTurnIndex: nextIndex,
      turnPhase: TURN_PHASES.ROLL,
      turnDeadline: lockEnd + TURN_TIMEOUT_MS,
      round: nextRound,
      chestSquare: nextChestSquare,
      pendingPowerUp: null,
      actionLog,
    },
    events,
  };
}

/**
 * Authoritative dice roll + movement + stacking Power-Up items + Chest Victory check.
 */
export function executeDiceRoll(state, playerId, rng = null) {
  if (state.turnPhase === TURN_PHASES.GAME_OVER) {
    throw new Error('The match has already ended.');
  }
  if (state.turnPhase !== TURN_PHASES.ROLL) {
    throw new Error('Cannot roll dice right now. Finish the current action first.');
  }

  const activePlayer = getCurrentPlayer(state);
  if (!activePlayer || activePlayer.id !== playerId) {
    throw new Error('It is not your turn to roll the dice.');
  }

  const diceValue = rollDiceValue(rng);
  const movement = calculateMovementPath(activePlayer.position, diceValue, state.chestSquare);
  const now = Date.now();
  const moveDurationMs = Math.max(700, movement.steps.length * 560 + 250);
  const movementLockUntil = now + moveDurationMs;

  let players = state.players.map((p) =>
    p.id === activePlayer.id ? { ...p, position: movement.finalSquare } : p
  );
  let actionLog = appendLog(state.actionLog, {
    type: 'DICE_ROLLED',
    playerId: activePlayer.id,
    diceValue,
    from: movement.startSquare,
    to: movement.finalSquare,
    steps: movement.steps,
    message: `${activePlayer.username} rolled a ${diceValue} and moved to square ${movement.finalSquare}.`,
  });

  const events = [
    {
      type: 'DICE_ROLLED',
      playerId: activePlayer.id,
      diceValue,
      steps: movement.steps,
      fromSquare: movement.startSquare,
      toSquare: movement.finalSquare,
    },
  ];

  // Check Treasure Chest Victory
  if (movement.collectedChest) {
    const winMsg = `${activePlayer.username} collected the Treasure Chest at square ${state.chestSquare} and WON!`;
    actionLog = appendLog(actionLog, {
      type: 'GAME_WON',
      playerId: activePlayer.id,
      square: state.chestSquare,
      message: winMsg,
    });
    events.push({
      type: 'CHEST_COLLECTED',
      winnerId: activePlayer.id,
      winnerName: activePlayer.username,
      square: state.chestSquare,
      message: winMsg,
    });

    return {
      state: {
        ...state,
        players,
        lastDiceRoll: diceValue,
        lastMovement: {
          playerId: activePlayer.id,
          steps: movement.steps,
          timestamp: now,
        },
        movementLockUntil,
        turnPhase: TURN_PHASES.GAME_OVER,
        turnDeadline: null,
        pendingPowerUp: null,
        winnerId: activePlayer.id,
        endedAt: Date.now(),
        actionLog,
      },
      events,
    };
  }

  // Landing on any 5th square stacks the Power-Up (Weapon or Medicine) into player's inventory
  if (movement.landedPowerUp) {
    const powerUp = movement.landedPowerUp;
    players = players.map((p) => {
      if (p.id !== activePlayer.id) return p;
      const currentInv = p.inventory || createEmptyInventory();
      return {
        ...p,
        inventory: {
          ...currentInv,
          [powerUp.id]: (currentInv[powerUp.id] || 0) + 1,
        },
      };
    });

    const updatedPlayer = players.find((p) => p.id === activePlayer.id);
    const newCount = updatedPlayer.inventory[powerUp.id];
    const collectMsg = `${activePlayer.username} collected ${powerUp.name} on Square ${movement.finalSquare} (x${newCount} stacked)!`;
    actionLog = appendLog(actionLog, {
      type: 'POWERUP_COLLECTED',
      playerId: activePlayer.id,
      powerUpType: powerUp.id,
      square: movement.finalSquare,
      count: newCount,
      message: collectMsg,
    });

    events.push({
      type: 'POWERUP_COLLECTED',
      playerId: activePlayer.id,
      powerUpType: powerUp.id,
      square: movement.finalSquare,
      count: newCount,
      message: collectMsg,
    });
  }

  // Advance turn after movement
  const baseState = {
    ...state,
    players,
    rollCount: (state.rollCount || 0) + 1,
    lastDiceRoll: diceValue,
    lastMovement: {
      playerId: activePlayer.id,
      steps: movement.steps,
      timestamp: now,
    },
    movementLockUntil,
    actionLog,
  };
  const advanced = advanceTurn(baseState, rng || Math.random);
  return {
    state: advanced.state,
    events: [...events, ...advanced.events],
  };
}

/**
 * Uses a stacked Weapon or Medicine item from the active player's inventory during ROLL phase.
 */
export function executeUseItem(state, playerId, itemType) {
  if (state.turnPhase === TURN_PHASES.GAME_OVER) {
    throw new Error('The match has already ended.');
  }
  if (state.turnPhase !== TURN_PHASES.ROLL) {
    throw new Error('Items can only be used before rolling the dice.');
  }

  const activePlayer = getCurrentPlayer(state);
  if (!activePlayer || activePlayer.id !== playerId) {
    throw new Error('It is not your turn.');
  }

  const powerUp = POWER_UPS[itemType];
  if (!powerUp) {
    throw new Error(`Unknown item type: ${itemType}`);
  }

  const inventory = activePlayer.inventory || createEmptyInventory();
  if ((inventory[itemType] || 0) <= 0) {
    throw new Error(`You do not have any ${powerUp.name} in your inventory.`);
  }

  // Medicine heals immediately and keeps the player in ROLL phase to roll the dice
  if (itemType === POWER_UPS.MEDICINE.id) {
    if (activePlayer.health >= MAX_HEALTH) {
      throw new Error('Health is already full (5/5 hearts). Save Medicine for later!');
    }

    const medResult = applyMedicine(activePlayer);
    const players = state.players.map((p) => {
      if (p.id !== activePlayer.id) return p;
      return {
        ...medResult.updatedPlayer,
        inventory: {
          ...inventory,
          MEDICINE: inventory.MEDICINE - 1,
        },
        powerUpsUsed: (p.powerUpsUsed || 0) + 1,
      };
    });

    const medMsg = `${activePlayer.username} used stacked Medicine (+${medResult.healedAmount} ❤️)!`;
    const actionLog = appendLog(state.actionLog, {
      type: 'POWERUP_MEDICINE',
      playerId: activePlayer.id,
      healedAmount: medResult.healedAmount,
      newHealth: medResult.newHealth,
      message: medMsg,
    });

    return {
      state: {
        ...state,
        players,
        turnDeadline: Date.now() + TURN_TIMEOUT_MS,
        actionLog,
      },
      events: [
        {
          type: 'POWERUP_ACTIVATED',
          powerUpType: POWER_UPS.MEDICINE.id,
          attackerId: activePlayer.id,
          targetId: activePlayer.id,
          square: activePlayer.position,
          healedAmount: medResult.healedAmount,
          newHealth: medResult.newHealth,
          message: medMsg,
        },
      ],
    };
  }

  // Offensive stacked weapon enters SELECT_TARGET phase
  const promptMsg = `${activePlayer.username} readied ${powerUp.name} from inventory! Select an opponent.`;
  const actionLog = appendLog(state.actionLog, {
    type: 'POWERUP_PENDING',
    playerId: activePlayer.id,
    powerUpType: powerUp.id,
    message: promptMsg,
  });

  return {
    state: {
      ...state,
      turnPhase: TURN_PHASES.SELECT_TARGET,
      turnDeadline: Date.now() + TURN_TIMEOUT_MS,
      pendingPowerUp: {
        type: powerUp.id,
        square: activePlayer.position,
        playerId: activePlayer.id,
        fromInventory: true,
      },
      actionLog,
    },
    events: [
      {
        type: 'POWERUP_PROMPT',
        playerId: activePlayer.id,
        powerUpType: powerUp.id,
        square: activePlayer.position,
        message: promptMsg,
      },
    ],
  };
}

/**
 * Authoritative offensive power-up target resolution (Cannon, Gun, Tar Barrel).
 * If used from inventory before rolling, returns the player to ROLL phase so they can still roll!
 */
export function executePowerUpTarget(state, playerId, targetId, rng = Math.random) {
  if (state.turnPhase !== TURN_PHASES.SELECT_TARGET || !state.pendingPowerUp) {
    throw new Error('No pending power-up target selection.');
  }

  const activePlayer = getCurrentPlayer(state);
  if (!activePlayer || activePlayer.id !== playerId || state.pendingPowerUp.playerId !== playerId) {
    throw new Error('It is not your turn to select a target.');
  }

  const target = state.players.find((p) => p.id === targetId);
  if (!target) {
    throw new Error('Selected target player was not found.');
  }

  const powerUpType = state.pendingPowerUp.type;
  const fromInventory = Boolean(state.pendingPowerUp.fromInventory);
  const attackResult = applyAttack(activePlayer, target, powerUpType);
  const powerUpMeta = POWER_UPS[powerUpType];

  const players = state.players.map((p) => {
    if (p.id === target.id) {
      return attackResult.updatedTarget;
    }
    if (p.id === activePlayer.id) {
      const currentInv = p.inventory || createEmptyInventory();
      return {
        ...p,
        inventory: fromInventory
          ? { ...currentInv, [powerUpType]: Math.max(0, (currentInv[powerUpType] || 0) - 1) }
          : currentInv,
        damageDealt: (p.damageDealt || 0) + attackResult.damageDealt,
        powerUpsUsed: (p.powerUpsUsed || 0) + 1,
      };
    }
    return p;
  });

  const attackMsg = `${activePlayer.username} hit ${target.username} with ${powerUpMeta.name} (-${attackResult.damageDealt} ❤️)!`;
  let actionLog = appendLog(state.actionLog, {
    type: `POWERUP_${powerUpType}`,
    attackerId: activePlayer.id,
    targetId: target.id,
    damage: attackResult.damageDealt,
    eliminated: attackResult.eliminated,
    message: attackMsg,
  });

  const events = [
    {
      type: 'POWERUP_ACTIVATED',
      powerUpType,
      attackerId: activePlayer.id,
      targetId: target.id,
      damage: attackResult.damageDealt,
      healthAfterHit: attackResult.healthAfterHit,
      eliminated: attackResult.eliminated,
      message: attackMsg,
    },
  ];

  if (attackResult.eliminated) {
    const elimMsg = `${target.username} lost all hearts and respawned at Square 1 with 5 ❤️!`;
    actionLog = appendLog(actionLog, {
      type: 'PLAYER_ELIMINATED',
      playerId: target.id,
      message: elimMsg,
    });
    events.push({
      type: 'PLAYER_ELIMINATED',
      playerId: target.id,
      username: target.username,
      respawnSquare: attackResult.respawnedSquare,
      respawnHealth: attackResult.respawnedHealth,
      message: elimMsg,
    });
  }

  const updatedState = {
    ...state,
    players,
    pendingPowerUp: null,
    actionLog,
  };

  if (fromInventory) {
    return {
      state: {
        ...updatedState,
        turnPhase: TURN_PHASES.ROLL,
        turnDeadline: Date.now() + TURN_TIMEOUT_MS,
      },
      events,
    };
  }

  const advanced = advanceTurn(updatedState, rng);
  return {
    state: advanced.state,
    events: [...events, ...advanced.events],
  };
}

/**
 * Resolves a timed-out turn automatically (5-second turn clock) by rolling
 * or selecting an opponent on behalf of the stalled active player.
 */
export function autoResolveTimedOutTurn(state, rng = Math.random) {
  if (!state || state.turnPhase === TURN_PHASES.GAME_OVER) {
    return null;
  }
  const activePlayer = getCurrentPlayer(state);
  if (!activePlayer) return null;

  if (state.turnPhase === TURN_PHASES.ROLL) {
    const result = executeDiceRoll(state, activePlayer.id, typeof rng === 'function' ? rng : null);
    return {
      state: result.state,
      events: [
        {
          type: 'TURN_TIMED_OUT',
          playerId: activePlayer.id,
          message: `⏱️ Time's up! Auto-rolled for ${activePlayer.username}.`,
        },
        ...result.events,
      ],
    };
  }

  if (state.turnPhase === TURN_PHASES.SELECT_TARGET && state.pendingPowerUp) {
    const opponents = state.players.filter((p) => p.id !== activePlayer.id);
    if (opponents.length === 0) return null;
    const target = opponents[Math.floor(rng() * opponents.length)];
    const result = executePowerUpTarget(state, activePlayer.id, target.id, rng);
    return {
      state: result.state,
      events: [
        {
          type: 'TURN_TIMED_OUT',
          playerId: activePlayer.id,
          message: `⏱️ Time's up! Auto-targeted ${target.username} for ${activePlayer.username}.`,
        },
        ...result.events,
      ],
    };
  }

  return null;
}
