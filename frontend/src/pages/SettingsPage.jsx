import React from 'react';
import { Volume2, VolumeX, Music, Sparkles, Monitor } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useSettings } from '../context/SettingsContext';
import { soundManager } from '../assets/soundManager';

export function SettingsPage() {
  const { soundSettings, updateSound, toggleMute, visualSettings, updateVisual } = useSettings();

  return (
    <div className="min-h-screen bg-[#090b1a] arcade-grid-bg">
      <Navbar />

      <main className="mx-auto max-w-2xl px-4 py-8">
        <div className="pixel-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-black text-white">ARCADE SETTINGS</h1>
            <p className="text-xs text-slate-300">
              Audio & graphics preferences are saved automatically between sessions.
            </p>
          </div>

          {/* Mute Toggle */}
          <div className="flex items-center justify-between rounded-2xl border border-indigo-500/35 bg-slate-950/80 p-4">
            <div className="flex items-center gap-3">
              {soundSettings.muted ? (
                <VolumeX className="h-5 w-5 text-rose-400" />
              ) : (
                <Volume2 className="h-5 w-5 text-emerald-400" />
              )}
              <div>
                <div className="text-sm font-bold text-white">Master Audio</div>
                <div className="text-xs text-slate-400">
                  {soundSettings.muted ? 'All game audio is muted' : 'Audio enabled'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleMute}
              className={`rounded-xl px-4 py-2 font-display text-xs font-black ${
                soundSettings.muted
                  ? 'bg-rose-500 text-white'
                  : 'bg-emerald-400 text-slate-950'
              }`}
            >
              {soundSettings.muted ? 'UNMUTE' : 'MUTE'}
            </button>
          </div>

          {/* Volume Sliders */}
          <div className="space-y-4 rounded-2xl border border-indigo-500/35 bg-slate-950/80 p-4">
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Volume2 className="h-4 w-4 text-cyan-300" />
                  Master Volume
                </span>
                <span>{Math.round(soundSettings.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={soundSettings.masterVolume}
                onChange={(e) => updateSound({ masterVolume: Number(e.target.value) })}
                className="mt-2 w-full accent-cyan-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Music className="h-4 w-4 text-amber-300" />
                  Background Music Volume
                </span>
                <span>{Math.round(soundSettings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={soundSettings.musicVolume}
                onChange={(e) => updateSound({ musicVolume: Number(e.target.value) })}
                className="mt-2 w-full accent-amber-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-pink-300" />
                  Sound Effects Volume
                </span>
                <span>{Math.round(soundSettings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={soundSettings.sfxVolume}
                onChange={(e) => updateSound({ sfxVolume: Number(e.target.value) })}
                className="mt-2 w-full accent-pink-500"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => soundManager.play('dice')}
                className="rounded-lg border border-indigo-500/40 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400"
              >
                Test Dice SFX
              </button>
              <button
                type="button"
                onClick={() => soundManager.play('cannon')}
                className="rounded-lg border border-indigo-500/40 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400"
              >
                Test Cannon SFX
              </button>
              <button
                type="button"
                onClick={() => soundManager.play('chest')}
                className="rounded-lg border border-indigo-500/40 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-400"
              >
                Test Chest SFX
              </button>
            </div>
          </div>

          {/* 2.5D Graphics Toggle */}
          <div className="flex items-center justify-between rounded-2xl border border-indigo-500/35 bg-slate-950/80 p-4">
            <div className="flex items-center gap-3">
              <Monitor className="h-5 w-5 text-purple-300" />
              <div>
                <div className="text-sm font-bold text-white">High-Quality 2.5D Shadows</div>
                <div className="text-xs text-slate-400">
                  Disable on low-power mobile devices for higher framerate.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateVisual({ highQuality: !visualSettings.highQuality })}
              className={`rounded-xl px-4 py-2 font-display text-xs font-black ${
                visualSettings.highQuality
                  ? 'bg-cyan-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              {visualSettings.highQuality ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
