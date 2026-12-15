import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, ShieldCheck, Sparkles } from 'lucide-react';
import { AVATARS } from '@shared/constants/gameConfig.js';
import { useAuth } from '../context/AuthContext';

export function AuthModal({ isOpen, onClose }) {
  const { user, authConfig, continueAsGuest, signInWithGoogleRedirect } = useAuth();
  const [username, setUsername] = useState(user?.username || '');
  const [avatar, setAvatar] = useState(user?.avatar || AVATARS[0].id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleGuestSave = async (e) => {
    e.preventDefault();
    const clean = username.trim();
    if (clean.length < 2) {
      setError('Please enter at least 2 characters for your display name.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await continueAsGuest({ username: clean, avatar });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="pixel-panel relative w-full max-w-md rounded-2xl p-6"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-display text-xl font-extrabold text-cyan-300">PLAYER IDENTITY</h2>
        <p className="mt-1 text-xs text-slate-300">
          Sign in with Google to sync stats across devices, or customize your Guest Arcade Profile.
        </p>

        <div className="mt-5">
          <button
            type="button"
            onClick={signInWithGoogleRedirect}
            disabled={!authConfig.googleConfigured}
            className={`flex w-full items-center justify-center gap-2.5 rounded-xl px-4 py-3 font-bold transition ${
              authConfig.googleConfigured
                ? 'bg-white text-slate-900 hover:bg-slate-100 shadow-lg'
                : 'cursor-not-allowed border border-slate-700 bg-slate-900/80 text-slate-400'
            }`}
          >
            <ShieldCheck className="h-5 w-5 text-blue-600" />
            {authConfig.googleConfigured
              ? 'Continue with Google'
              : 'Google OAuth (Configure Client ID in .env)'}
          </button>
        </div>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-indigo-500/30" />
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            Or Play as Guest
          </span>
          <div className="h-px flex-1 bg-indigo-500/30" />
        </div>

        <form onSubmit={handleGuestSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              In-Game Username
            </label>
            <input
              type="text"
              maxLength={20}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. PixelStriker"
              className="mt-1.5 w-full rounded-xl border border-indigo-500/40 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Select Arcade Avatar
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              {AVATARS.map((av) => {
                const selected = avatar === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setAvatar(av.id)}
                    className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/15 shadow-neonCyan'
                        : 'border-indigo-500/30 bg-slate-900/70 hover:border-indigo-400'
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-base"
                      style={{ backgroundColor: `${av.color}28`, border: `1px solid ${av.color}` }}
                    >
                      {av.badge}
                    </span>
                    <span className="text-xs font-bold text-slate-100">{av.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="arcade-btn flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-3 font-display text-sm font-black text-slate-950 shadow-neonGold"
          >
            <Sparkles className="h-4 w-4" />
            {saving ? 'SAVING...' : 'CONTINUE AS GUEST'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
