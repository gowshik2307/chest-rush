import React, { useState } from 'react';
import { User, Trophy, Gamepad2, Save, ShieldCheck, LogOut } from 'lucide-react';
import { AVATARS } from '@shared/constants/gameConfig.js';
import { Navbar } from '../components/Navbar';
import { AuthModal } from '../components/AuthModal';
import { useAuth } from '../context/AuthContext';

export function ProfilePage() {
  const { user, matches, updateProfile, logout } = useAuth();
  const [username, setUsername] = useState(user?.username || '');
  const [avatar, setAvatar] = useState(user?.avatar || AVATARS[0].id);
  const [statusMsg, setStatusMsg] = useState('');
  const [authOpen, setAuthOpen] = useState(false);

  const totalGames = user?.totalGames || 0;
  const totalWins = user?.totalWins || 0;
  const winRate = totalGames > 0 ? Math.round((totalWins / totalGames) * 100) : 0;

  const handleSave = async (e) => {
    e.preventDefault();
    const clean = username.trim();
    if (clean.length < 2) {
      setStatusMsg('Username must be at least 2 characters.');
      return;
    }
    await updateProfile({ username: clean, avatar });
    setStatusMsg('Profile updated!');
    setTimeout(() => setStatusMsg(''), 2500);
  };

  return (
    <div className="min-h-screen bg-[#090b1a] arcade-grid-bg">
      <Navbar onOpenAuth={() => setAuthOpen(true)} />

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        {/* Identity & Stats Header */}
        <div className="pixel-panel rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/20 border border-cyan-400 text-cyan-300">
                <User className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-black text-white">PLAYER PROFILE</h1>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span>ID: {user?.userId}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {user?.isGuest ? 'Guest Account' : 'Google Account'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              {user?.isGuest ? (
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950"
                >
                  Link Google Account
                </button>
              ) : (
                <button
                  type="button"
                  onClick={logout}
                  className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-xs font-bold text-rose-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              )}
            </div>
          </div>

          {/* Stats Cards */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl border border-indigo-500/35 bg-slate-950/80 p-4 text-center">
              <Gamepad2 className="mx-auto h-5 w-5 text-cyan-300" />
              <div className="mt-1 font-display text-2xl font-black text-white">{totalGames}</div>
              <div className="text-[11px] font-bold uppercase text-slate-400">Games Played</div>
            </div>
            <div className="rounded-2xl border border-amber-400/35 bg-slate-950/80 p-4 text-center">
              <Trophy className="mx-auto h-5 w-5 text-amber-300" />
              <div className="mt-1 font-display text-2xl font-black text-amber-300">{totalWins}</div>
              <div className="text-[11px] font-bold uppercase text-slate-400">Total Wins</div>
            </div>
            <div className="rounded-2xl border border-emerald-400/35 bg-slate-950/80 p-4 text-center">
              <div className="font-display text-2xl font-black text-emerald-300 mt-6">{winRate}%</div>
              <div className="text-[11px] font-bold uppercase text-slate-400">Win Rate</div>
            </div>
          </div>

          {/* Edit Username & Avatar */}
          <form onSubmit={handleSave} className="mt-6 space-y-4 border-t border-indigo-500/30 pt-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300">
                  Display Username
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
                <label className="block text-xs font-bold uppercase text-slate-300">
                  Selected Avatar
                </label>
                <div className="mt-1.5 flex gap-2.5">
                  {AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatar(av.id)}
                      title={av.name}
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border text-xl transition ${
                        avatar === av.id
                          ? 'border-cyan-400 bg-cyan-500/20 shadow-neonCyan'
                          : 'border-indigo-500/30 bg-slate-950'
                      }`}
                    >
                      {av.badge}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="arcade-btn flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 font-display text-xs font-black text-slate-950"
              >
                <Save className="h-4 w-4" />
                SAVE PROFILE
              </button>
              {statusMsg && <span className="text-xs font-bold text-emerald-300">{statusMsg}</span>}
            </div>
          </form>
        </div>

        {/* Match History */}
        <div className="pixel-panel rounded-3xl p-6 sm:p-8">
          <h2 className="font-display text-lg font-black text-white">RECENT MATCH HISTORY</h2>
          {matches.length === 0 ? (
            <p className="mt-3 text-xs text-slate-400">
              No matches recorded yet. Play against Bots or Friends to build your arcade record!
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {matches.map((m) => {
                const won = m.winner?.userId === user?.userId;
                return (
                  <div
                    key={m.matchId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-500/30 bg-slate-950/80 px-4 py-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded-md px-2 py-0.5 font-bold uppercase ${
                          won ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {won ? 'WIN' : 'PLAYED'}
                      </span>
                      <span className="font-bold text-white">
                        Winner: {m.winner?.username || 'Unknown'}
                      </span>
                      <span className="text-slate-400 uppercase">({m.gameMode})</span>
                    </div>
                    <div className="text-slate-400">
                      {m.duration || 0}s • {new Date(m.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
