import React, { useEffect, useState } from 'react';
import { Copy, Check, LogOut, Volume2, VolumeX, Crosshair, Sparkles, Timer, Backpack } from 'lucide-react';
import { AVATARS, MAX_HEALTH, POWER_UPS, TURN_PHASES, TURN_TIMEOUT_MS } from '@shared/constants/gameConfig.js';
import { Dice3DWidget } from '../scenes/Dice3D';
import { useSettings } from '../context/SettingsContext';

const ITEM_EMOJI = {
  CANNON: '💣',
  MEDICINE: '💊',
  GUN: '🔫',
  TAR_BARREL: '🛢️',
};

export function HUD({
  gameState,
  localPlayerId,
  roomCode = null,
  isOffline = false,
  isRolling = false,
  onRollDice,
  onUseItem,
  onExit,
  bannerMessage = null,
}) {
  const { soundSettings, toggleMute } = useSettings();
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(5);
  const [isMoving, setIsMoving] = useState(false);

  useEffect(() => {
    if (!gameState?.turnDeadline || gameState.winnerId) {
      setSecondsLeft(0);
      setIsMoving(false);
      return;
    }
    const updateTimer = () => {
      const now = Date.now();
      const locked = Boolean(gameState.movementLockUntil && now < gameState.movementLockUntil);
      setIsMoving(locked);
      if (locked) {
        setSecondsLeft(TURN_TIMEOUT_MS / 1000);
      } else {
        const ms = Math.max(0, gameState.turnDeadline - now);
        setSecondsLeft(Math.ceil(ms / 1000));
      }
    };
    updateTimer();
    const interval = setInterval(updateTimer, 100);
    return () => clearInterval(interval);
  }, [gameState?.turnDeadline, gameState?.movementLockUntil, gameState?.winnerId]);

  if (!gameState) return null;

  const currentPlayer = gameState.players[gameState.currentTurnIndex];
  const localPlayer =
    gameState.players.find((p) => (isOffline ? !p.isBot : p.id === localPlayerId)) ||
    gameState.players[0];

  const isMyTurn = isOffline
    ? currentPlayer && !currentPlayer.isBot
    : currentPlayer && currentPlayer.id === localPlayerId;
  const canRoll =
    Boolean(isMyTurn) &&
    gameState.turnPhase === TURN_PHASES.ROLL &&
    !gameState.winnerId &&
    !isRolling &&
    !isMoving;

  const showCountdown = Boolean(currentPlayer && !currentPlayer.isBot && !gameState.winnerId);
  const timerPct = Math.min(100, Math.max(0, (secondsLeft / (TURN_TIMEOUT_MS / 1000)) * 100));
  const latestLog = gameState.actionLog?.[gameState.actionLog.length - 1];
  const myInventory = localPlayer?.inventory || {};

  const copyCode = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-3">
      {/* SLIM TOP HUD: Match Info + Compact Player Strip + Controls (keeps 3D board completely unobstructed) */}
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Round, Chest, Room */}
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-slate-950/85 px-2.5 py-1.5 backdrop-blur-md shadow-lg">
            <div className="rounded-md bg-indigo-900/60 px-2 py-0.5 text-center">
              <span className="mr-1 text-[9px] font-bold uppercase text-indigo-300">RD</span>
              <span className="font-display text-xs font-black text-white">{gameState.round}</span>
            </div>

            <div className="rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5">
              <span className="mr-1 text-[9px] font-bold uppercase text-amber-300">CHEST</span>
              <span className="font-display text-xs font-black text-amber-200">
                SQ {gameState.chestSquare}
              </span>
              <span className="ml-1.5 text-[9px] font-bold text-amber-300/80">
                • {gameState.chestRelocateRolls - ((gameState.rollCount || 0) % gameState.chestRelocateRolls)} rolls
              </span>
            </div>

            {roomCode && (
              <button
                type="button"
                onClick={copyCode}
                className="flex items-center gap-1 rounded-md border border-pink-500/40 bg-pink-500/15 px-2 py-0.5 text-[11px] font-bold text-pink-200 hover:bg-pink-500/25"
              >
                <span>{roomCode}</span>
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              </button>
            )}
          </div>

          {/* Center: Compact Player Chips along top edge */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
            {gameState.players.map((p) => {
              const avatar = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
              const isTurn = currentPlayer?.id === p.id && !gameState.winnerId;
              const itemTotal = Object.values(p.inventory || {}).reduce((acc, v) => acc + (v || 0), 0);
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-2 rounded-lg border px-2 py-1 backdrop-blur-md transition-all ${
                    isTurn
                      ? 'border-cyan-400 bg-slate-900/95 shadow-neonCyan'
                      : 'border-indigo-500/30 bg-slate-950/80'
                  }`}
                >
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs"
                    style={{
                      backgroundColor: `${avatar.color}25`,
                      border: `1px solid ${avatar.color}`,
                    }}
                  >
                    {avatar.badge}
                  </span>
                  <div className="leading-tight">
                    <div className="flex items-center gap-1 text-[11px] font-bold text-white">
                      <span className="max-w-[70px] truncate">{p.username}</span>
                      <span className="font-display text-[10px] text-amber-300">#{p.position}</span>
                      {itemTotal > 0 && (
                        <span className="rounded bg-purple-500/25 px-1 text-[9px] text-purple-200">
                          🎒{itemTotal}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5 text-[10px] leading-none">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span
                          key={i}
                          className={i < p.health ? 'text-rose-500' : 'text-slate-700'}
                        >
                          ♥
                        </span>
                      ))}
                      {p.connected === false && (
                        <span className="ml-1 text-[8px] text-rose-400">OFF</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Audio & Exit */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              className="rounded-lg border border-indigo-500/40 bg-slate-950/85 p-2 text-slate-200 backdrop-blur-md hover:border-cyan-400"
              title={soundSettings.muted ? 'Unmute' : 'Mute'}
            >
              {soundSettings.muted ? (
                <VolumeX className="h-4 w-4 text-rose-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              )}
            </button>
            <button
              type="button"
              onClick={onExit}
              className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-slate-950/85 px-2.5 py-1.5 text-xs font-bold text-rose-200 backdrop-blur-md hover:bg-rose-950/80"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Leave</span>
            </button>
          </div>
        </div>

        {/* Live Event Banner */}
        {bannerMessage && (
          <div className="mx-auto max-w-lg rounded-full border border-amber-400/60 bg-slate-950/90 px-4 py-1 text-center font-display text-xs font-bold text-amber-200 shadow-neonGold backdrop-blur-md">
            {bannerMessage}
          </div>
        )}
      </div>

      {/* SLIM BOTTOM BAR: Stacked Weapons/Medicine Inventory (Left) + Dice & 5s Timer (Right) */}
      <div className="mt-auto flex flex-wrap items-end justify-between gap-2">
        {/* Bottom-Left: Latest Action + Stackable Power-Up Inventory */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          {latestLog?.message && (
            <div className="hidden max-w-md items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-slate-950/80 px-2.5 py-1 text-[11px] text-slate-200 backdrop-blur-md sm:flex">
              <Sparkles className="h-3 w-3 shrink-0 text-cyan-300" />
              <span className="truncate">{latestLog.message}</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-slate-950/90 px-2.5 py-1.5 backdrop-blur-md shadow-lg">
            <div className="hidden items-center gap-1 pr-1 text-[10px] font-bold uppercase text-purple-300 sm:flex">
              <Backpack className="h-3.5 w-3.5" />
              <span>Stash</span>
            </div>

            {Object.values(POWER_UPS).map((pu) => {
              const count = myInventory[pu.id] || 0;
              const isMedBlocked = pu.id === 'MEDICINE' && localPlayer?.health >= MAX_HEALTH;
              const usable = canRoll && count > 0 && !isMedBlocked;

              return (
                <button
                  key={pu.id}
                  type="button"
                  disabled={!usable}
                  onClick={() => onUseItem && onUseItem(pu.id)}
                  title={
                    count === 0
                      ? `${pu.name}: Land on a ${pu.shortName} square to stack`
                      : isMedBlocked
                        ? 'Health is full (5/5)'
                        : `Use ${pu.name}: ${pu.description}`
                  }
                  className={`relative flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-xs font-bold transition ${
                    usable
                      ? 'arcade-btn border-amber-400 bg-slate-900 text-white shadow-neonGold cursor-pointer'
                      : count > 0
                        ? 'border-indigo-400/50 bg-slate-900/90 text-slate-200 opacity-85'
                        : 'cursor-not-allowed border-slate-800 bg-slate-950/80 text-slate-500 opacity-60'
                  }`}
                >
                  <span className="text-sm leading-none">{ITEM_EMOJI[pu.id]}</span>
                  <span className="hidden md:inline text-[11px]">{pu.shortName}</span>
                  <span
                    className={`rounded px-1 text-[10px] font-display font-black ${
                      count > 0 ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    x{count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-Right: Compact Dice + 5-Second Turn Clock + Roll Button */}
        <div className="pointer-events-auto ml-auto flex items-center gap-3 rounded-2xl border-2 border-cyan-400/50 bg-slate-950/92 px-3 py-1.5 backdrop-blur-md shadow-neonCyan">
          <Dice3DWidget value={gameState.lastDiceRoll || 6} isRolling={isRolling} />

          <div className="flex min-w-[134px] flex-col items-start gap-1">
            <div className="flex w-full items-center justify-between gap-2 text-[11px] font-bold">
              <span className="max-w-[90px] truncate text-cyan-300">
                {isMyTurn ? 'YOUR TURN' : currentPlayer?.username}
              </span>
              {showCountdown && (
                <span
                  className={`inline-flex items-center gap-0.5 font-display text-xs font-black ${
                    secondsLeft <= 2 ? 'animate-pulse text-rose-400' : 'text-amber-300'
                  }`}
                >
                  <Timer className="h-3 w-3" />
                  {secondsLeft}s
                </span>
              )}
            </div>

            {showCountdown && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-150 ${
                    secondsLeft <= 2 ? 'bg-rose-500' : 'bg-cyan-400'
                  }`}
                  style={{ width: `${timerPct}%` }}
                />
              </div>
            )}

            {gameState.turnPhase === TURN_PHASES.SELECT_TARGET && isMyTurn ? (
              <div className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-500/20 px-3 py-2 font-display text-xs font-black text-rose-200 animate-pulse">
                <Crosshair className="h-3.5 w-3.5" />
                PICK TARGET
              </div>
            ) : (
              <button
                type="button"
                disabled={!canRoll}
                onClick={onRollDice}
                className={`arcade-btn w-full rounded-xl px-4 py-2 font-display text-xs font-black tracking-wide transition ${
                  canRoll
                    ? 'bg-gradient-to-r from-amber-400 via-orange-400 to-pink-500 text-slate-950 shadow-neonGold'
                    : 'cursor-not-allowed border border-slate-700 bg-slate-900 text-slate-500'
                }`}
              >
                {isRolling
                  ? 'ROLLING...'
                  : isMoving
                    ? 'MOVING...'
                    : canRoll
                      ? 'ROLL DICE'
                      : currentPlayer?.isBot
                        ? 'BOT TURN...'
                        : 'WAIT TURN'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
