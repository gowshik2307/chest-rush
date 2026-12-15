import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Play, Cpu, Sparkles, Map as MapIcon } from 'lucide-react';
import { AVATARS, BOT_DIFFICULTIES, DEFAULT_CHEST_RELOCATE_ROLLS } from '@shared/constants/gameConfig.js';
import { BOARD_MAPS, DEFAULT_MAP_ID } from '@shared/constants/board.js';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { soundManager } from '../assets/soundManager';

const DIFFICULTY_CARDS = [
  {
    id: BOT_DIFFICULTIES.EASY,
    label: 'Easy',
    desc: 'Relaxed party chaos. Bots pick random targets.',
    color: 'border-emerald-400/60 bg-emerald-500/10 text-emerald-300',
  },
  {
    id: BOT_DIFFICULTIES.MEDIUM,
    label: 'Medium',
    desc: 'Balanced arcade rivalry. Considers health & front-runners.',
    color: 'border-amber-400/60 bg-amber-500/10 text-amber-300',
  },
  {
    id: BOT_DIFFICULTIES.HARD,
    label: 'Hard',
    desc: 'Ruthless tactical targeting to stop chest leaders.',
    color: 'border-rose-500/60 bg-rose-500/10 text-rose-300',
  },
];

export function BotsSetupPage() {
  const navigate = useNavigate();
  const { user, updateProfile } = useAuth();
  const [username, setUsername] = useState(user?.username || 'ArcadeHero');
  const [avatar, setAvatar] = useState(user?.avatar || AVATARS[0].id);
  const [botCount, setBotCount] = useState(3);
  const [botDifficulty, setBotDifficulty] = useState(BOT_DIFFICULTIES.MEDIUM);
  const [mapId, setMapId] = useState(DEFAULT_MAP_ID);
  const [chestRelocateRolls, setChestRelocateRolls] = useState(DEFAULT_CHEST_RELOCATE_ROLLS);

  const handleStartOffline = async (e) => {
    e.preventDefault();
    soundManager.startBgm();
    const cleanName = username.trim() || 'Player 1';
    await updateProfile({ username: cleanName, avatar }).catch(() => {});

    const safeRolls = Math.min(50, Math.max(2, Number(chestRelocateRolls) || DEFAULT_CHEST_RELOCATE_ROLLS));

    const offlineConfig = {
      humanId: user?.userId || 'human_1',
      humanName: cleanName,
      humanAvatar: avatar,
      botCount,
      botDifficulty,
      mapId,
      chestRelocateRolls: safeRolls,
    };
    sessionStorage.setItem('chest_rush_offline_config', JSON.stringify(offlineConfig));
    navigate('/play/offline', { state: { offlineConfig } });
  };

  return (
    <div className="min-h-screen bg-[#090b1a] arcade-grid-bg">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="pixel-panel rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-500/20 border border-pink-400 text-pink-300">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-black text-white">PLAY WITH BOTS</h1>
              <p className="text-xs text-slate-300">
                100% offline single-device mode powered by the core CHEST RUSH engine.
              </p>
            </div>
          </div>

          <form onSubmit={handleStartOffline} className="mt-6 space-y-6">
            {/* Player Name & Avatar */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Your Display Name
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-indigo-500/40 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  AI Opponents ({botCount} Bots)
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {[1, 2, 3].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setBotCount(num)}
                      className={`rounded-xl border py-2.5 font-display text-sm font-black transition ${
                        botCount === num
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200 shadow-neonCyan'
                          : 'border-indigo-500/30 bg-slate-950 text-slate-400 hover:border-indigo-400'
                      }`}
                    >
                      {num} {num === 1 ? 'BOT' : 'BOTS'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Avatar Selector */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Choose Your Fighter
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatar(av.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 transition ${
                      avatar === av.id
                        ? 'border-cyan-400 bg-cyan-500/15 shadow-neonCyan'
                        : 'border-indigo-500/30 bg-slate-950/70 hover:border-indigo-400'
                    }`}
                  >
                    <span className="text-2xl">{av.badge}</span>
                    <span className="text-xs font-bold text-white">{av.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Bot Difficulty */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <Cpu className="h-3.5 w-3.5 text-amber-300" />
                Bot Difficulty
              </label>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {DIFFICULTY_CARDS.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setBotDifficulty(card.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      botDifficulty === card.id
                        ? `${card.color} ring-2 ring-white/30`
                        : 'border-indigo-500/30 bg-slate-950/70 text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    <div className="font-display text-sm font-black uppercase">{card.label}</div>
                    <div className="mt-1 text-[11px] leading-snug opacity-85">{card.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Board Map Pathway Selector */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                <MapIcon className="h-3.5 w-3.5 text-cyan-300" />
                Select Arena Pathway
              </label>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {BOARD_MAPS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMapId(m.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      mapId === m.id
                        ? 'border-cyan-400 bg-cyan-500/15 shadow-neonCyan'
                        : 'border-indigo-500/30 bg-slate-950/70 text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-display text-xs font-black text-white">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: m.accentColor }}
                      />
                      {m.name}
                    </div>
                    <div className="mt-1 text-[11px] leading-snug text-slate-400">{m.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Chest Relocation Rolls (Typed Number Input) */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/30 bg-slate-950/80 px-4 py-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Rolls Required for Chest Relocation
                </div>
                <div className="text-[11px] text-slate-400">
                  Type how many total dice rolls (2–50) before the chest shifts squares.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={2}
                  max={50}
                  value={chestRelocateRolls}
                  onChange={(e) => setChestRelocateRolls(e.target.value)}
                  onBlur={() => {
                    const clamped = Math.min(50, Math.max(2, Number(chestRelocateRolls) || DEFAULT_CHEST_RELOCATE_ROLLS));
                    setChestRelocateRolls(clamped);
                  }}
                  className="w-20 rounded-xl border border-amber-400/50 bg-slate-900 px-3 py-2 text-center font-display text-sm font-black text-amber-200 outline-none focus:border-cyan-400"
                />
                <span className="text-xs font-bold text-slate-400">rolls</span>
              </div>
            </div>

            <button
              type="submit"
              className="arcade-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 via-orange-500 to-amber-400 py-4 font-display text-base font-black text-slate-950 shadow-neonPink"
            >
              <Play className="h-5 w-5 fill-current" />
              START OFFLINE MATCH
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
