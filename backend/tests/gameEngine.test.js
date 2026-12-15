import test from 'node:test';
import assert from 'node:assert/strict';

import { BOARD_MAPS, BOARD_SQUARES, TOTAL_SQUARES, getPowerUpForSquare } from '../../shared/constants/board.js';
import { BOT_DIFFICULTIES, MAX_HEALTH, POWER_UPS, START_SQUARE, TURN_PHASES } from '../../shared/constants/gameConfig.js';
import { rollDiceValue } from '../../shared/game-rules/dice.js';
import { calculateMovementPath } from '../../shared/game-rules/movement.js';
import { applyAttack, applyMedicine } from '../../shared/game-rules/combat.js';
import { spawnChestSquare } from '../../shared/game-rules/chest.js';
import { chooseBotInventoryAction, chooseBotTarget } from '../../shared/game-rules/botAI.js';
import {
  autoResolveTimedOutTurn,
  createGameState,
  executeDiceRoll,
  executePowerUpTarget,
  executeUseItem,
} from '../../shared/game-rules/engine.js';

test('Board has exactly 50 squares with start at 1, finish at 50, and power-ups every 5th square', () => {
  assert.equal(TOTAL_SQUARES, 50);
  assert.equal(BOARD_SQUARES.length, 50);
  assert.equal(BOARD_SQUARES[0].number, 1);
  assert.equal(BOARD_SQUARES[0].isStart, true);
  assert.equal(BOARD_SQUARES[49].number, 50);
  assert.equal(BOARD_SQUARES[49].isFinish, true);

  const seenPowerTypes = new Set();
  for (const sq of BOARD_SQUARES) {
    if (sq.number % 5 === 0) {
      assert.equal(sq.isPowerSquare, true, `Square ${sq.number} should be a power square`);
      assert.ok(sq.powerUpType, `Square ${sq.number} should have a powerUpType`);
      seenPowerTypes.add(sq.powerUpType);
    } else {
      assert.equal(sq.isPowerSquare, false);
      assert.equal(sq.powerUpType, null);
    }
  }
  assert.deepEqual(seenPowerTypes, new Set(['CANNON', 'MEDICINE', 'GUN', 'TAR_BARREL']));
});

test('Dice rolls produce integers strictly between 1 and 6', () => {
  for (let i = 0; i < 200; i++) {
    const val = rollDiceValue();
    assert.ok(Number.isInteger(val) && val >= 1 && val <= 6);
  }
  assert.equal(rollDiceValue(() => 0), 1);
  assert.equal(rollDiceValue(() => 0.9999), 6);
});

test('Movement advances along path and stops immediately on chest collection', () => {
  const normal = calculateMovementPath(1, 4, 30);
  assert.deepEqual(normal.steps, [2, 3, 4, 5]);
  assert.equal(normal.finalSquare, 5);
  assert.equal(normal.collectedChest, false);
  assert.equal(normal.landedPowerUp?.id, 'CANNON');

  const win = calculateMovementPath(28, 6, 30);
  assert.deepEqual(win.steps, [29, 30]);
  assert.equal(win.finalSquare, 30);
  assert.equal(win.collectedChest, true);
  assert.equal(win.landedPowerUp, null);
});

test('All four power-ups enforce damage, healing caps, self-target guard, and respawn at Square 1', () => {
  const p1 = { id: 'p1', username: 'Hero', health: 2, position: 10, eliminations: 0 };
  const p2 = { id: 'p2', username: 'Rival', health: 3, position: 25, eliminations: 0 };

  // Medicine (+3 capped at 5)
  const med = applyMedicine(p1);
  assert.equal(med.newHealth, 5);
  assert.equal(med.healedAmount, 3);
  const medAtFull = applyMedicine({ ...p1, health: 4 });
  assert.equal(medAtFull.newHealth, MAX_HEALTH);

  // Self-targeting rejected
  assert.throws(() => applyAttack(p1, p1, 'CANNON'), /cannot target themselves/i);

  // Gun (-1)
  const gunHit = applyAttack(p1, p2, 'GUN');
  assert.equal(gunHit.updatedTarget.health, 2);
  assert.equal(gunHit.eliminated, false);

  // Tar Barrel (-1)
  const barrelHit = applyAttack(p1, gunHit.updatedTarget, 'TAR_BARREL');
  assert.equal(barrelHit.updatedTarget.health, 1);
  assert.equal(barrelHit.eliminated, false);

  // Cannon (-2) -> eliminates 1 HP target & respawns at Square 1 with 5 HP
  const cannonKill = applyAttack(p1, barrelHit.updatedTarget, 'CANNON');
  assert.equal(cannonKill.eliminated, true);
  assert.equal(cannonKill.updatedTarget.health, MAX_HEALTH);
  assert.equal(cannonKill.updatedTarget.position, START_SQUARE);
  assert.equal(cannonKill.updatedTarget.eliminations, 1);
});

test('Engine stacks power-ups in inventory, enforces turn order, allows later item use, and detects victory', () => {
  let state = createGameState({
    players: [
      { id: 'p1', username: 'Alice', avatar: 'cyber-knight' },
      { id: 'p2', username: 'Bob', avatar: 'crimson-commando' },
    ],
    chestRelocateRounds: 2,
    rng: () => 0.5,
  });

  // Out-of-turn roll rejected
  assert.throws(() => executeDiceRoll(state, 'p2'), /not your turn/i);

  // Roll 4 -> lands on Square 5 (CANNON) -> stacks CANNON x1 into p1 inventory & passes turn to p2
  const rollRes = executeDiceRoll(state, 'p1', () => 0.55); // floor(0.55*6)+1 = 4
  state = rollRes.state;
  assert.equal(state.players[0].position, 5);
  assert.equal(state.players[0].inventory.CANNON, 1);
  assert.equal(state.currentTurnIndex, 1);
  assert.equal(state.turnPhase, TURN_PHASES.ROLL);

  // p2 rolls 1 -> moves to Square 2 -> turn returns to p1
  state = executeDiceRoll(state, 'p2', () => 0.01).state;
  assert.equal(state.currentTurnIndex, 0);

  // p1 stacks a second CANNON or uses stacked CANNON before rolling
  const useCannonRes = executeUseItem(state, 'p1', 'CANNON');
  state = useCannonRes.state;
  assert.equal(state.turnPhase, TURN_PHASES.SELECT_TARGET);
  assert.throws(() => executeDiceRoll(state, 'p1'), /Cannot roll dice right now/i);

  // Resolve target -> damages p2 by 2, decrements p1 CANNON to 0, keeps p1 in ROLL phase to roll!
  const attackRes = executePowerUpTarget(state, 'p1', 'p2');
  state = attackRes.state;
  assert.equal(state.players[1].health, 3);
  assert.equal(state.players[0].inventory.CANNON, 0);
  assert.equal(state.currentTurnIndex, 0);
  assert.equal(state.turnPhase, TURN_PHASES.ROLL);

  // p2 uses stacked Medicine when wounded (+3 capped at 5)
  state = {
    ...state,
    currentTurnIndex: 1,
    players: state.players.map((p) =>
      p.id === 'p2' ? { ...p, inventory: { ...p.inventory, MEDICINE: 2 } } : p
    ),
  };
  const medUse = executeUseItem(state, 'p2', 'MEDICINE');
  state = medUse.state;
  assert.equal(state.players[1].health, 5);
  assert.equal(state.players[1].inventory.MEDICINE, 1);

  // Force chest right ahead of p2 and verify victory
  state = { ...state, chestSquare: state.players[1].position + 3 };
  const winRes = executeDiceRoll(state, 'p2', () => 0.55); // rolls 4, passes +3 chest
  assert.equal(winRes.state.turnPhase, TURN_PHASES.GAME_OVER);
  assert.equal(winRes.state.winnerId, 'p2');
  assert.throws(() => executeDiceRoll(winRes.state, 'p1'), /already ended/i);
});

test('Chest spawn avoids square 1 and Bot AI prioritizes lethal leaders & stacked items on Hard', () => {
  const players = [
    { id: 'bot', position: 15, health: 2, inventory: { CANNON: 1, MEDICINE: 1, GUN: 0, TAR_BARREL: 0 } },
    { id: 'op1', position: 42, health: 2 },
    { id: 'op2', position: 20, health: 5 },
  ];
  const chestSq = spawnChestSquare(players, 30, () => 0.5);
  assert.ok(chestSq > 1 && chestSq <= 50 && chestSq !== 30);

  const botItem = chooseBotInventoryAction(players[0], players, 46, BOT_DIFFICULTIES.HARD);
  assert.equal(botItem?.itemType, 'MEDICINE');

  const hardTarget = chooseBotTarget(players[0], players, 'CANNON', 46, BOT_DIFFICULTIES.HARD);
  assert.equal(hardTarget.id, 'op1');

  const easyTarget = chooseBotTarget(players[0], players, 'GUN', 46, BOT_DIFFICULTIES.EASY, () => 0.9);
  assert.ok(easyTarget && easyTarget.id !== 'bot');
  assert.equal(getPowerUpForSquare(10)?.id, POWER_UPS.MEDICINE.id);
});

test('5-second turn timer sets turnDeadline and autoResolveTimedOutTurn advances stalled turns', () => {
  const before = Date.now();
  const state = createGameState({
    players: [
      { id: 'p1', username: 'Alice', avatar: 'cyber-knight' },
      { id: 'p2', username: 'Bob', avatar: 'crimson-commando' },
    ],
  });

  assert.ok(state.turnDeadline >= before + 4500 && state.turnDeadline <= Date.now() + 5500);
  const autoRes = autoResolveTimedOutTurn(state, () => 0.2); // rolls 2 -> square 3 -> advances to p2
  assert.ok(autoRes);
  assert.equal(autoRes.events[0].type, 'TURN_TIMED_OUT');
  assert.equal(autoRes.state.currentTurnIndex, 1);
  assert.ok(autoRes.state.lastMovement);
  assert.deepEqual(autoRes.state.lastMovement.steps, [2, 3]);
});

test('All selectable board maps have 50 non-overlapping squares and preserve mapId in game state', () => {
  assert.ok(BOARD_MAPS.length >= 3);
  for (const map of BOARD_MAPS) {
    assert.equal(map.squares.length, 50, `${map.id} must have 50 squares`);
    assert.equal(map.squares[0].isStart, true);
    assert.equal(map.squares[49].isFinish, true);
    for (let i = 0; i < map.squares.length; i++) {
      for (let j = i + 1; j < map.squares.length; j++) {
        const dist = Math.hypot(map.squares[i].x - map.squares[j].x, map.squares[i].z - map.squares[j].z);
        assert.ok(dist >= 1.8, `${map.id} squares ${i + 1} and ${j + 1} overlap (dist=${dist})`);
      }
    }
    const gs = createGameState({
      players: [
        { id: 'p1', username: 'A' },
        { id: 'p2', username: 'B' },
      ],
      mapId: map.id,
    });
    assert.equal(gs.mapId, map.id);

    for (const prop of map.props || []) {
      for (const sq of map.squares) {
        const propDist = Math.hypot(prop.x - sq.x, prop.z - sq.z);
        assert.ok(propDist >= 1.35, `${map.id} prop (${prop.x},${prop.z}) too close to sq ${sq.number} (dist=${propDist})`);
      }
    }
  }
});

test('Chest relocates after configured number of dice rolls to a square at least 6 tiles away', () => {
  let state = createGameState({
    players: [
      { id: 'p1', username: 'A' },
      { id: 'p2', username: 'B' },
    ],
    chestRelocateRolls: 3,
    rng: () => 0.99, // spawns high (Square 50) so players don't hit it during test rolls
  });
  const initialChest = state.chestSquare;

  // Roll 1 & Roll 2 -> no relocation yet
  state = executeDiceRoll(state, 'p1', () => 0.01).state;
  state = executeDiceRoll(state, 'p2', () => 0.01).state;
  assert.equal(state.rollCount, 2);
  assert.equal(state.chestSquare, initialChest);

  // Roll 3 -> reaches chestRelocateRolls (3) -> chest must relocate!
  const roll3Res = executeDiceRoll(state, 'p1', () => 0.01);
  state = roll3Res.state;
  assert.equal(state.rollCount, 3);
  assert.notEqual(state.chestSquare, initialChest);
  assert.ok(Math.abs(state.chestSquare - initialChest) >= 6);
  assert.ok(roll3Res.events.some((e) => e.type === 'CHEST_RELOCATED'));
});
