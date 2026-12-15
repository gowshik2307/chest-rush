import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { TURN_PHASES } from '@shared/constants/gameConfig.js';
import { ArcadeScene } from '../scenes/ArcadeScene';
import { HUD } from '../components/HUD';
import { TargetModal } from '../components/TargetModal';
import { VictoryModal } from '../components/VictoryModal';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useMultiplayer } from '../context/MultiplayerContext';
import { useOfflineGame } from '../game/useOfflineGame';
import { soundManager } from '../assets/soundManager';

export function GamePage({ mode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { roomCode } = useParams();
  const { user, recordLocalOrRemoteMatch } = useAuth();
  const { visualSettings } = useSettings();
  const mp = useMultiplayer();

  const isOffline = mode === 'offline';

  // Build offline config from route state or sessionStorage fallback
  const offlineConfig = useMemo(() => {
    if (!isOffline) return null;
    if (location.state?.offlineConfig) return location.state.offlineConfig;
    try {
      const saved = sessionStorage.getItem('chest_rush_offline_config');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      humanId: user?.userId || 'human_1',
      humanName: user?.username || 'Player 1',
      humanAvatar: user?.avatar || 'cyber-knight',
      botCount: 3,
      botDifficulty: 'medium',
      chestRelocateRounds: 5,
    };
  }, [isOffline, location.state, user]);

  const offline = useOfflineGame(offlineConfig, isOffline ? recordLocalOrRemoteMatch : null);

  const gameState = isOffline ? offline.gameState : mp.gameState;
  const latestEvents = isOffline ? offline.latestEvents : mp.latestEvents;
  const localPlayerId = isOffline ? offlineConfig?.humanId : mp.playerId;

  const [isRolling, setIsRolling] = useState(false);
  const [activeEffect, setActiveEffect] = useState(null);
  const [hitPlayerId, setHitPlayerId] = useState(null);
  const [respawnedPlayerId, setRespawnedPlayerId] = useState(null);
  const [bannerMessage, setBannerMessage] = useState(null);
  const [showVictoryModal, setShowVictoryModal] = useState(false);
  const processedEventSigRef = useRef('');

  useEffect(() => {
    soundManager.startBgm();
  }, []);

  // Wait for final winning hop animation onto chest square before showing VictoryModal
  useEffect(() => {
    if (!gameState?.winnerId) {
      setShowVictoryModal(false);
      return;
    }
    const waitMs = Math.max(700, (gameState.movementLockUntil || 0) - Date.now() + 650);
    const t = setTimeout(() => setShowVictoryModal(true), waitMs);
    return () => clearTimeout(t);
  }, [gameState?.winnerId, gameState?.movementLockUntil]);

  // Redirect back to lobby if user opens online route without an active room/gameState
  useEffect(() => {
    if (!isOffline && !mp.gameState && !mp.room) {
      const timer = setTimeout(() => {
        if (!mp.gameState) navigate('/friends');
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [isOffline, mp.gameState, mp.room, navigate]);

  // Process incoming game events for sound effects, 3D VFX, and live banner
  useEffect(() => {
    if (!latestEvents || latestEvents.length === 0 || !gameState) return;
    const sig = JSON.stringify(latestEvents);
    if (sig === processedEventSigRef.current) return;
    processedEventSigRef.current = sig;

    for (const evt of latestEvents) {
      if (evt.type === 'DICE_ROLLED') {
        soundManager.play('dice');
        if (evt.playerId !== localPlayerId) {
          setIsRolling(true);
          setTimeout(() => setIsRolling(false), 800);
        }
        setTimeout(() => soundManager.play('move'), 350);
      } else if (evt.type === 'POWERUP_COLLECTED') {
        soundManager.play('chest');
        if (evt.message) setBannerMessage(evt.message);
      } else if (evt.type === 'POWERUP_ACTIVATED') {
        const attacker = gameState.players.find((p) => p.id === evt.attackerId);
        const target = gameState.players.find((p) => p.id === evt.targetId);

        if (evt.powerUpType === 'CANNON') soundManager.play('cannon');
        else if (evt.powerUpType === 'MEDICINE') soundManager.play('medicine');
        else if (evt.powerUpType === 'GUN') soundManager.play('gun');
        else if (evt.powerUpType === 'TAR_BARREL') soundManager.play('barrel');

        setActiveEffect({
          type: evt.powerUpType,
          fromSquare: attacker?.position || evt.square || 1,
          toSquare: target?.position || evt.square || 1,
          key: Date.now(),
        });
        setTimeout(() => setActiveEffect(null), 1400);

        if (evt.powerUpType !== 'MEDICINE' && evt.targetId) {
          setHitPlayerId(evt.targetId);
          setTimeout(() => setHitPlayerId(null), 950);
        }

        if (evt.message) {
          setBannerMessage(evt.message);
        }
      } else if (evt.type === 'PLAYER_ELIMINATED') {
        soundManager.play('eliminate');
        setTimeout(() => soundManager.play('respawn'), 450);
        setRespawnedPlayerId(evt.playerId);
        setTimeout(() => setRespawnedPlayerId(null), 1100);
        if (evt.message) setBannerMessage(evt.message);
      } else if (evt.type === 'CHEST_RELOCATED') {
        soundManager.play('chest');
        if (evt.message) setBannerMessage(evt.message);
      } else if (evt.type === 'CHEST_COLLECTED') {
        soundManager.play('chest');
        setTimeout(() => soundManager.play('victory'), 280);
        if (evt.message) setBannerMessage(evt.message);
      }
    }
  }, [latestEvents, gameState]);

  useEffect(() => {
    if (!bannerMessage) return;
    const t = setTimeout(() => setBannerMessage(null), 3200);
    return () => clearTimeout(t);
  }, [bannerMessage]);

  const handleRollDice = useCallback(async () => {
    if (isRolling) return;
    setIsRolling(true);
    soundManager.play('dice');
    try {
      await new Promise((r) => setTimeout(r, 820));
      if (isOffline) {
        offline.rollDice();
      } else {
        await mp.rollDice();
      }
    } catch (err) {
      setBannerMessage(err.message);
    } finally {
      setIsRolling(false);
    }
  }, [isRolling, isOffline, offline, mp]);

  const handleSelectTarget = useCallback(
    async (targetId) => {
      try {
        if (isOffline) {
          offline.selectTarget(targetId);
        } else {
          await mp.selectTarget(targetId);
        }
      } catch (err) {
        setBannerMessage(err.message);
      }
    },
    [isOffline, offline, mp]
  );

  const handleUseItem = useCallback(
    async (itemType) => {
      try {
        if (isOffline) {
          offline.useItem(itemType);
        } else {
          await mp.useItem(itemType);
        }
      } catch (err) {
        setBannerMessage(err.message);
      }
    },
    [isOffline, offline, mp]
  );

  const handleExit = useCallback(async () => {
    if (!isOffline) {
      await mp.leaveRoom();
    }
    navigate('/');
  }, [isOffline, mp, navigate]);

  const handlePlayAgain = useCallback(async () => {
    if (isOffline) {
      offline.restartGame();
    } else {
      await mp.restartGame();
    }
  }, [isOffline, offline, mp]);

  if (!gameState) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090b1a] text-cyan-300 font-display">
        Loading 2.5D Arcade Arena...
      </div>
    );
  }

  const currentPlayer = gameState.players[gameState.currentTurnIndex];
  const isMyTurn = isOffline
    ? currentPlayer && !currentPlayer.isBot
    : currentPlayer && currentPlayer.id === localPlayerId;
  const isTargetSelection =
    Boolean(isMyTurn) &&
    gameState.turnPhase === TURN_PHASES.SELECT_TARGET &&
    Boolean(gameState.pendingPowerUp);

  const targetableIds = isTargetSelection
    ? gameState.players.filter((p) => p.id !== currentPlayer.id).map((p) => p.id)
    : [];

  const canRestart = isOffline || (mp.room && mp.room.hostId === mp.playerId);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090b1a]">
      <ArcadeScene
        gameState={gameState}
        targetableIds={targetableIds}
        onSelectTarget={handleSelectTarget}
        activeEffect={activeEffect}
        hitPlayerId={hitPlayerId}
        respawnedPlayerId={respawnedPlayerId}
        highQuality={visualSettings.highQuality}
      />

      <HUD
        gameState={gameState}
        localPlayerId={localPlayerId}
        roomCode={isOffline ? null : roomCode || mp.room?.roomCode}
        isOffline={isOffline}
        isRolling={isRolling}
        onRollDice={handleRollDice}
        onUseItem={handleUseItem}
        onExit={handleExit}
        bannerMessage={bannerMessage}
      />

      {isTargetSelection && (
        <TargetModal
          pendingPowerUp={gameState.pendingPowerUp}
          players={gameState.players}
          attackerId={currentPlayer.id}
          onSelectTarget={handleSelectTarget}
        />
      )}

      {showVictoryModal && (
        <VictoryModal
          gameState={gameState}
          localPlayerId={localPlayerId}
          isOffline={isOffline}
          canRestart={canRestart}
          onPlayAgain={handlePlayAgain}
          onMainMenu={handleExit}
        />
      )}
    </div>
  );
}
