import React from 'react';
import { Link } from 'react-router-dom';
import { Dices, Trophy, Heart, Zap, ArrowLeft } from 'lucide-react';
import { POWER_UPS } from '@shared/constants/gameConfig.js';
import { Navbar } from '../components/Navbar';

export function HowToPlayPage() {
  return (
    <div className="min-h-screen bg-[#090b1a] arcade-grid-bg">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="pixel-panel rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-display text-2xl font-black text-amber-300">HOW TO PLAY CHEST RUSH</h1>
              <p className="text-xs text-slate-300">Master the 50-square arcade arena and claim the chest first!</p>
            </div>
            <Link
              to="/"
              className="flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-slate-900 px-3 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-cyan-400/35 bg-slate-950/80 p-4">
              <Dices className="h-6 w-6 text-cyan-300" />
              <h2 className="mt-2 font-display text-sm font-black text-white">1. ROLL &amp; RACE</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                All 2–4 players start at Square 1. Take turns rolling the 3D dice (1–6) to advance along
                the winding 50-square path toward the Treasure Destination.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-400/35 bg-slate-950/80 p-4">
              <Trophy className="h-6 w-6 text-amber-300" />
              <h2 className="mt-2 font-display text-sm font-black text-white">2. CLAIM THE CHEST</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                A glowing Treasure Chest spawns on a random square ahead and relocates every few rounds.
                The first player to reach or pass the chest square wins immediately!
              </p>
            </div>

            <div className="rounded-2xl border border-rose-400/35 bg-slate-950/80 p-4">
              <Heart className="h-6 w-6 text-rose-400" />
              <h2 className="mt-2 font-display text-sm font-black text-white">3. 5 HEARTS &amp; RESPAWN</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Every player has 5 health hearts. If an opponent knocks your health to 0, you are
                eliminated and respawn back at Square 1 with 5 fresh hearts!
              </p>
            </div>
          </div>

          {/* Power-Ups Section */}
          <div>
            <div className="flex items-center gap-2 font-display text-base font-black text-purple-300">
              <Zap className="h-5 w-5" />
              SPECIAL POWER SQUARES (EVERY 5TH SQUARE)
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Landing on Squares 5, 10, 15, 20, 25, 30, 35, 40, 45, or 50 collects and stacks the item
              into your Stash! Use stacked Weapons or Medicine from the bottom-left bar before rolling on any turn:
            </p>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Object.values(POWER_UPS).map((pu) => (
                <div
                  key={pu.id}
                  className="flex items-start gap-3 rounded-2xl border border-indigo-500/35 bg-slate-950/85 p-4"
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-display text-xs font-black text-slate-950"
                    style={{ backgroundColor: pu.color }}
                  >
                    {pu.heal > 0 ? `+${pu.heal}` : `-${pu.damage}`}
                  </div>
                  <div>
                    <div className="font-display text-sm font-black text-white">{pu.name}</div>
                    <div className="mt-0.5 text-xs text-slate-300">{pu.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
