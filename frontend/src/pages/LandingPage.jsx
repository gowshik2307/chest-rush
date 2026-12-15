import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, Bot, User, Settings, HelpCircle, Sparkles, Shield } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { AuthModal } from '../components/AuthModal';
import { LandingChestPreview } from '../components/LandingChestPreview';
import { useAuth } from '../context/AuthContext';
import { soundManager } from '../assets/soundManager';

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  const floatingPixels = useMemo(
    () => [
      { left: '6%', top: '18%', color: '#00e5ff', size: 12, delay: 0 },
      { left: '14%', top: '72%', color: '#ff2e63', size: 16, delay: 0.4 },
      { left: '84%', top: '22%', color: '#ffb703', size: 14, delay: 0.8 },
      { left: '91%', top: '65%', color: '#b8ff00', size: 12, delay: 1.2 },
      { left: '48%', top: '12%', color: '#aa00ff', size: 10, delay: 0.6 },
      { left: '72%', top: '82%', color: '#00e5ff', size: 14, delay: 1.0 },
    ],
    []
  );

  const handleNav = (path) => {
    soundManager.startBgm();
    navigate(path);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#090b1a] arcade-grid-bg">
      {/* Ambient Radial Glows */}
      <div className="pointer-events-none absolute -left-32 top-16 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 bottom-10 h-96 w-96 rounded-full bg-pink-500/15 blur-3xl" />

      {/* Floating Pixel Particles */}
      {floatingPixels.map((px, i) => (
        <motion.div
          key={i}
          animate={{ y: [-12, 12, -12], rotate: [0, 90, 180] }}
          transition={{ duration: 4 + i * 0.5, repeat: Infinity, delay: px.delay }}
          className="pointer-events-none absolute rounded-sm opacity-70"
          style={{
            left: px.left,
            top: px.top,
            width: px.size,
            height: px.size,
            backgroundColor: px.color,
            boxShadow: `0 0 12px ${px.color}`,
          }}
        />
      ))}

      <Navbar onOpenAuth={() => setAuthOpen(true)} />

      <main className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-4 pb-16 pt-6 sm:pt-10">
        {/* Hero Arcade Header */}
        <motion.div
          initial={{ y: -18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-500/10 px-4 py-1 text-xs font-bold uppercase tracking-widest text-amber-300 shadow-neonGold">
            <Sparkles className="h-3.5 w-3.5" />
            2.5D Multiplayer Arcade Party Board Game
          </div>

          <h1 className="mt-4 font-arcade text-3xl leading-tight tracking-wider text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 drop-shadow-[0_4px_24px_rgba(255,183,3,0.45)] sm:text-5xl md:text-6xl">
            CHEST RUSH
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
            Race across 50 treacherous arcade tiles, blast rivals with cannons and tar barrels,
            and claim the glowing Treasure Chest before anyone else!
          </p>
        </motion.div>

        {/* Subtle 3D Animated Treasure Chest + Tetris Blocks */}
        <div className="w-full max-w-md">
          <LandingChestPreview />
        </div>

        {/* Arcade Action Menu */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <button
            type="button"
            onClick={() => handleNav('/friends')}
            className="arcade-btn group flex items-center gap-4 rounded-2xl border-2 border-cyan-400/70 bg-gradient-to-br from-cyan-500/20 via-slate-900/95 to-blue-900/40 p-5 text-left shadow-neonCyan"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-cyan-400 text-slate-950 shadow-lg">
              <Users className="h-7 w-7" />
            </div>
            <div>
              <div className="font-display text-lg font-black text-white group-hover:text-cyan-300">
                PLAY WITH FRIENDS
              </div>
              <div className="mt-0.5 text-xs text-slate-300">
                Create or join private rooms with 6-char invite codes & optional AI bots.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleNav('/bots')}
            className="arcade-btn group flex items-center gap-4 rounded-2xl border-2 border-pink-500/70 bg-gradient-to-br from-pink-500/20 via-slate-900/95 to-purple-900/40 p-5 text-left shadow-neonPink"
          >
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-pink-500 text-white shadow-lg">
              <Bot className="h-7 w-7" />
            </div>
            <div>
              <div className="font-display text-lg font-black text-white group-hover:text-pink-300">
                PLAY WITH BOTS
              </div>
              <div className="mt-0.5 text-xs text-slate-300">
                Offline single-device battle against 1–3 AI opponents (Easy, Medium, Hard).
              </div>
            </div>
          </button>
        </motion.div>

        {/* Secondary Arcade Navigation */}
        <div className="mt-5 grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => handleNav('/profile')}
            className="arcade-btn pixel-panel flex items-center justify-center gap-2.5 rounded-xl px-4 py-3.5 font-display text-xs font-bold tracking-wider text-slate-100 hover:border-cyan-400"
          >
            <User className="h-4 w-4 text-cyan-300" />
            PLAYER PROFILE
          </button>

          <button
            type="button"
            onClick={() => handleNav('/settings')}
            className="arcade-btn pixel-panel flex items-center justify-center gap-2.5 rounded-xl px-4 py-3.5 font-display text-xs font-bold tracking-wider text-slate-100 hover:border-purple-400"
          >
            <Settings className="h-4 w-4 text-purple-300" />
            SETTINGS
          </button>

          <button
            type="button"
            onClick={() => handleNav('/how-to-play')}
            className="arcade-btn pixel-panel flex items-center justify-center gap-2.5 rounded-xl px-4 py-3.5 font-display text-xs font-bold tracking-wider text-slate-100 hover:border-amber-400"
          >
            <HelpCircle className="h-4 w-4 text-amber-300" />
            HOW TO PLAY
          </button>
        </div>

        {/* Identity Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3 rounded-xl border border-indigo-500/30 bg-slate-950/75 px-4 py-2.5 text-xs text-slate-300">
          <Shield className="h-4 w-4 text-emerald-400" />
          <span>
            Playing as <strong className="text-white">{user?.username || 'Guest'}</strong>
            {user?.isGuest ? ' (Guest Mode)' : ' (Google Verified)'}
          </span>
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="font-bold text-cyan-300 underline decoration-cyan-400/50 underline-offset-4 hover:text-cyan-200"
          >
            Change Name / Sign In
          </button>
        </div>
      </main>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
