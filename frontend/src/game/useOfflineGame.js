import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AVATARS,
  BOT_DIFFICULTIES,
  DEFAULT_CHEST_RELOCATE_ROLLS,
  TURN_PHASES,
  TURN_TIMEOUT_MS,
} from '@shared/constants/gameConfig.js';
import {
  autoResolveTimedOutTurn,
  createGameState,
  executeDiceRoll,
  executePowerUpTarget,
  executeUseItem,
  getCurrentPlayer,
} from '@shared/game-rules/engine.js';
import { chooseBotInventoryAction, chooseBotTarget } from '@shared/game-rules/botAI.js';

const BOT_NAMES = ['Bolt-Bot', 'Pixel-Rex', 'Contra-AI'];

export function useOfflineGame(config, onMatchComplete) {
  const [gameState, setGameState] = useState(null);
  const [latestEvents, setLatestEvents] = useState([]);
  const botTimerRef = useRef(null);
  const turnTimerRef = useRef(null);
  const recordedRef = useRef(false);

  const clearTimers = () => {
    if (botTimerRef.current) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
    if (turnTimerRef.current) {
      clearTimeout(turnTimerRef.current);
      turnTimerRef.current = null;
    }
  };

  const initMatch = useCallback(() => {
    if (!config) return;
    clearTimers();
    recordedRef.current = false;

    const humanAvatar = AVATARS.find((a) => a.id === config.humanAvatar) || AVATARS[0];
    const remainingAvatars = AVATARS.filter((a) => a.id !== humanAvatar.id);

    const players = [
      {
        id: config.humanId || 'human_1',
        userId: config.humanId || 'human_1',
        username: config.humanName || 'Player 1',
        avatar: humanAvatar.id,
        color: humanAvatar.color,
        isBot: false,
      },
    ];

    const botCount = Math.min(3, Math.max(1, Number(config.botCount) || 3));
    const difficulty = config.botDifficulty || BOT_DIFFICULTIES.MEDIUM;

    for (let i = 0; i < botCount; i++) {
      const av = remainingAvatars[i % remainingAvatars.length];
      players.push({
        id: `bot_${i + 1}`,
        userId: `bot_${i + 1}`,
        username: `${BOT_NAMES[i % BOT_NAMES.length]}`,
        avatar: av.id,
        color: av.color,
        isBot: true,
        botDifficulty: difficulty,
      });
    }

    const initialState = createGameState({
      players,
      chestRelocateRolls: config.chestRelocateRolls || config.chestRelocateRounds || DEFAULT_CHEST_RELOCATE_ROLLS,
      botDifficulty: difficulty,
      gameMode: 'bots',
      mapId: config.mapId || 'serpentine',
    });

    setGameState(initialState);
    setLatestEvents([{ type: 'GAME_STARTED', chestSquare: initialState.chestSquare }]);
  }, [config]);

  useEffect(() => {
    initMatch();
    return () => clearTimers();
  }, [initMatch]);

  // Bot pacing + 5-second human turn countdown timer
  useEffect(() => {
    clearTimers();
    if (!gameState) return;

    if (gameState.turnPhase === TURN_PHASES.GAME_OVER) {
      if (!recordedRef.current) {
        recordedRef.current = true;
        if (onMatchComplete) {
          const winner = gameState.players.find((p) => p.id === gameState.winnerId);
          onMatchComplete({
            players: gameState.players.map((p) => ({
              userId: p.userId,
              username: p.username,
              avatar: p.avatar,
              isBot: p.isBot,
              finalPosition: p.position,
              eliminations: p.eliminations || 0,
              damageDealt: p.damageDealt || 0,
            })),
            winner: winner
              ? { userId: winner.userId, username: winner.username, avatar: winner.avatar, isBot: winner.isBot }
              : null,
            duration: Math.max(1, Math.round(((gameState.endedAt || Date.now()) - gameState.startedAt) / 1000)),
            gameMode: 'bots',
          });
        }
      }
      return;
    }

    const active = getCurrentPlayer(gameState);
    if (!active) return;

    const lockWaitMs = Math.max(0, (gameState.movementLockUntil || 0) - Date.now());

    if (active.isBot) {
      const delay = lockWaitMs + (gameState.turnPhase === TURN_PHASES.ROLL ? 2550 : 2150);
      botTimerRef.current = setTimeout(() => {
        setGameState((prev) => {
          if (!prev || prev.turnPhase === TURN_PHASES.GAME_OVER) return prev;
          const curr = getCurrentPlayer(prev);
          if (!curr || !curr.isBot) return prev;

          try {
            let result;
            if (prev.turnPhase === TURN_PHASES.ROLL) {
              const itemChoice = chooseBotInventoryAction(
                curr,
                prev.players,
                prev.chestSquare,
                curr.botDifficulty
              );
              if (itemChoice) {
                result = executeUseItem(prev, curr.id, itemChoice.itemType);
              } else {
                result = executeDiceRoll(prev, curr.id);
              }
            } else if (prev.turnPhase === TURN_PHASES.SELECT_TARGET && prev.pendingPowerUp) {
              const target = chooseBotTarget(
                curr,
                prev.players,
                prev.pendingPowerUp.type,
                prev.chestSquare,
                curr.botDifficulty
              );
              if (!target) return prev;
              result = executePowerUpTarget(prev, curr.id, target.id);
            } else {
              return prev;
            }
            setLatestEvents(result.events);
            return result.state;
          } catch (err) {
            console.error('[Offline Bot Error]', err);
            return prev;
          }
        });
      }, delay);
      return () => clearTimers();
    }

    // Human player 5-second turn clock
    const remainingMs = Math.max(
      250,
      (gameState.turnDeadline || Date.now() + TURN_TIMEOUT_MS) - Date.now() + 80
    );
    turnTimerRef.current = setTimeout(() => {
      setGameState((prev) => {
        if (!prev || prev.turnPhase === TURN_PHASES.GAME_OVER) return prev;
        const curr = getCurrentPlayer(prev);
        if (!curr || curr.isBot) return prev;
        const resolved = autoResolveTimedOutTurn(prev);
        if (!resolved) return prev;
        setLatestEvents(resolved.events);
        return resolved.state;
      });
    }, remainingMs);

    return () => clearTimers();
  }, [gameState, onMatchComplete]);

  const rollDice = useCallback(() => {
    setGameState((prev) => {
      if (!prev) return prev;
      if (prev.movementLockUntil && Date.now() < prev.movementLockUntil) return prev;
      const curr = getCurrentPlayer(prev);
      if (!curr || curr.isBot) return prev;
      const result = executeDiceRoll(prev, curr.id);
      setLatestEvents(result.events);
      return result.state;
    });
  }, []);

  const useItem = useCallback((itemType) => {
    setGameState((prev) => {
      if (!prev) return prev;
      if (prev.movementLockUntil && Date.now() < prev.movementLockUntil) return prev;
      const curr = getCurrentPlayer(prev);
      if (!curr || curr.isBot) return prev;
      const result = executeUseItem(prev, curr.id, itemType);
      setLatestEvents(result.events);
      return result.state;
    });
  }, []);

  const selectTarget = useCallback((targetId) => {
    setGameState((prev) => {
      if (!prev) return prev;
      const curr = getCurrentPlayer(prev);
      if (!curr || curr.isBot) return prev;
      const result = executePowerUpTarget(prev, curr.id, targetId);
      setLatestEvents(result.events);
      return result.state;
    });
  }, []);

  return {
    gameState,
    latestEvents,
    rollDice,
    useItem,
    selectTarget,
    restartGame: initMatch,
  };
}
