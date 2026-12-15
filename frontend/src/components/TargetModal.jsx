import React from 'react';
import { motion } from 'framer-motion';
import { Crosshair } from 'lucide-react';
import { AVATARS, POWER_UPS } from '@shared/constants/gameConfig.js';

export function TargetModal({ pendingPowerUp, players, attackerId, onSelectTarget }) {
  if (!pendingPowerUp) return null;

  const powerUp = POWER_UPS[pendingPowerUp.type];
  const opponents = players.filter((p) => p.id !== attackerId);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4">
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="pointer-events-auto w-full max-w-lg rounded-2xl border-2 border-rose-500/70 bg-slate-950/95 p-4 shadow-neonPink backdrop-blur-md"
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: powerUp?.color || '#ff2e63' }}
          >
            <Crosshair className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-black text-white">
              {powerUp?.name} ACTIVATED!
            </h3>
            <p className="text-xs text-slate-300">
              {powerUp?.description} Click an opponent below or on the 3D board.
            </p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {opponents.map((op) => {
            const avatar = AVATARS.find((a) => a.id === op.avatar) || AVATARS[0];
            return (
              <button
                key={op.id}
                type="button"
                onClick={() => onSelectTarget(op.id)}
                className="arcade-btn flex flex-col items-start rounded-xl border border-rose-400/50 bg-rose-950/35 p-2.5 text-left hover:border-amber-400 hover:bg-rose-900/50"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <span>{avatar.badge}</span>
                    <span className="truncate max-w-[90px]">{op.username}</span>
                  </span>
                  <span className="text-[10px] font-bold text-amber-300">SQ {op.position}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-1 text-xs">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <span key={i} className={i < op.health ? 'text-rose-500' : 'text-slate-700'}>
                      ♥
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
