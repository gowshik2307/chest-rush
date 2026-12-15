import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Volume2, VolumeX, User, Settings, HelpCircle, Home } from 'lucide-react';
import { AVATARS } from '@shared/constants/gameConfig.js';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';

export function Navbar({ onOpenAuth }) {
  const { user } = useAuth();
  const { soundSettings, toggleMute } = useSettings();
  const location = useLocation();
  const avatar = AVATARS.find((a) => a.id === user?.avatar) || AVATARS[0];

  return (
    <header className="sticky top-0 z-30 border-b border-indigo-500/30 bg-[#090b1a]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-400/60 bg-amber-500/20 text-lg shadow-neonGold">
            💎
          </span>
          <div>
            <span className="font-arcade text-sm tracking-wider text-amber-300 group-hover:text-cyan-300 transition-colors sm:text-base">
              CHEST RUSH
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          {location.pathname !== '/' && (
            <Link
              to="/"
              className="flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-950/60 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400 hover:text-cyan-300"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Menu</span>
            </Link>
          )}

          <Link
            to="/how-to-play"
            className="flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-950/60 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400"
            title="How To Play"
          >
            <HelpCircle className="h-4 w-4 text-cyan-300" />
            <span className="hidden md:inline">How To Play</span>
          </Link>

          <Link
            to="/settings"
            className="flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-950/60 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400"
            title="Settings"
          >
            <Settings className="h-4 w-4 text-purple-300" />
            <span className="hidden md:inline">Settings</span>
          </Link>

          <button
            type="button"
            onClick={toggleMute}
            className="rounded-lg border border-indigo-500/40 bg-indigo-950/60 p-1.5 text-slate-200 hover:border-cyan-400"
            title={soundSettings.muted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {soundSettings.muted ? (
              <VolumeX className="h-4 w-4 text-rose-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-emerald-400" />
            )}
          </button>

          <Link
            to="/profile"
            className="flex items-center gap-2 rounded-lg border border-cyan-400/40 bg-slate-900/90 px-2.5 py-1.5 text-xs font-semibold hover:border-cyan-300"
          >
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full text-xs"
              style={{ backgroundColor: `${avatar.color}33`, border: `1px solid ${avatar.color}` }}
            >
              {avatar.badge}
            </span>
            <span className="max-w-[90px] truncate text-cyan-200">{user?.username || 'Guest'}</span>
          </Link>

          {user?.isGuest && onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden sm:flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-neonCyan hover:brightness-110"
            >
              <User className="h-3.5 w-3.5" />
              Sign In
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
