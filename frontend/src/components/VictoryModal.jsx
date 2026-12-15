import React from 'react';
import { motion } from 'framer-motion';
import { Trophy, Skull, RotateCcw, Home } from 'lucide-react';
import { AVATARS } from '@shared/constants/gameConfig.js';

export function VictoryModal({
  gameState,
  localPlayerId = null,
  isOffline = false,
  canRestart = true,
  onPlayAgain,
  onMainMenu,
}) {
  if (!gameState?.winnerId) return null;

  const winner = gameState.players.find((p) => p.id === gameState.winnerId);
  const didIWin = isOffline
    ? Boolean(winner && !winner.isBot)
    : Boolean(winner && winner.id === localPlayerId);

  const avatar = AVATARS.find((a) => a.id === winner?.avatar) || AVATARS[0];
  const durationSec = Math.max(
    1,
    Math.round(((gameState.endedAt || Date.now()) - gameState.startedAt) / 1000)
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        className={`pixel-panel w-full max-w-xl rounded-3xl border-2 p-6 text-center ${
          didIWin ? 'border-amber-400 shadow-neonGold' : 'border-rose-500 shadow-neonPink'
        }`}
      >
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border ${
            didIWin
              ? 'bg-amber-400/20 border-amber-300 text-amber-300 shadow-neonGold'
              : 'bg-rose-500/20 border-rose-400 text-rose-300 shadow-neonPink'
          }`}
        >
          {didIWin ? <Trophy className="h-9 w-9" /> : <Skull className="h-9 w-9" />}
        </div>

        <div
          className={`mt-3 font-arcade text-xs uppercase tracking-[0.22em] ${
            didIWin ? 'text-amber-300' : 'text-rose-300'
          }`}
        >
          {didIWin ? 'Treasure Chest Claimed!' : 'Better Luck Next Rush!'}
        </div>
        <h2 className="mt-2 font-display text-3xl font-black text-white sm:text-4xl">
          {didIWin ? 'YOU WIN!' : `${winner?.username || 'RIVAL'} WINS!`}
        </h2>

        {winner && (
          <div className="mx-auto mt-4 inline-flex items-center gap-3 rounded-2xl border border-cyan-400/50 bg-slate-900/90 px-5 py-3">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-xl text-2xl"
              style={{ backgroundColor: `${avatar.color}25`, border: `2px solid ${avatar.color}` }}
            >
              {avatar.badge}
            </span>
            <div className="text-left">
              <div className="text-xs font-bold uppercase text-cyan-300">Match Champion</div>
              <div className="font-display text-lg font-black text-white">{winner.username}</div>
            </div>
          </div>
        )}

        {/* Match Statistics */}
        <div className="mt-5 rounded-2xl border border-indigo-500/35 bg-slate-950/80 p-3.5 text-left">
          <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
            <span>Match Statistics</span>
            <span>
              {gameState.round} Rounds • {durationSec}s
            </span>
          </div>
          <div className="space-y-1.5">
            {gameState.players.map((p) => {
              const av = AVATARS.find((a) => a.id === p.avatar) || AVATARS[0];
              const isWin = p.id === winner?.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between rounded-lg px-3 py-1.5 text-xs ${
                    isWin ? 'bg-amber-500/15 border border-amber-400/40' : 'bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-white">
                    <span>{av.badge}</span>
                    <span>{p.username}</span>
                    {isWin && <span className="text-amber-300">👑</span>}
                  </div>
                  <div className="flex items-center gap-3 text-slate-300">
                    <span>SQ {p.position}</span>
                    <span>DMG {p.damageDealt || 0}</span>
                    <span>KO {p.eliminations || 0}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          {canRestart ? (
            <button
              type="button"
              onClick={onPlayAgain}
              className="arcade-btn flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3 font-display text-sm font-black text-slate-950 shadow-neonGold"
            >
              <RotateCcw className="h-4 w-4" />
              PLAY AGAIN
            </button>
          ) : (
            <div className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-xs font-semibold text-slate-300">
              Waiting for host to restart...
            </div>
          )}

          <button
            type="button"
            onClick={onMainMenu}
            className="arcade-btn flex items-center justify-center gap-2 rounded-xl border border-indigo-400/50 bg-indigo-950/70 px-6 py-3 font-display text-sm font-bold text-white hover:border-cyan-400"
          >
            <Home className="h-4 w-4" />
            MAIN MENU
          </button>
        </div>
      </motion.div>
    </div>
  );
}
