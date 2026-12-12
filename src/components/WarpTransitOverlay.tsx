import React from 'react';
import { Pause, Play, FastForward } from 'lucide-react';
import { useCosmoverse } from '../context/CosmoverseContext';

const STREAK_SEEDS = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${((i * 37) % 96) + 2}%`,
  delay: `${(i % 7) * 0.11}s`,
  height: `${48 + (i % 4) * 28}px`,
}));

export const WarpTransitOverlay: React.FC = () => {
  const { transit, toggleTransitPause, skipTransit } = useCosmoverse();

  if (!transit || !transit.active) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Traveling to ${transit.destinationLabel}`}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040710]/96 overflow-hidden px-6"
    >
      {/* Procedural starlight streaks */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {STREAK_SEEDS.map((s) => (
          <div
            key={s.id}
            className="warp-streak absolute top-0 w-[1.5px] bg-gradient-to-b from-transparent via-cyan-300/80 to-blue-400/20"
            style={{
              left: s.left,
              height: s.height,
              animationDelay: s.delay,
              animationPlayState: transit.paused ? 'paused' : 'running',
            }}
          />
        ))}
      </div>

      {/* Transit Telemetry Console */}
      <div className="relative z-10 w-full max-w-xl rounded-xl border border-cyan-500/30 bg-[#080f1f]/95 p-7 text-center shadow-2xl">
        <p className="font-mono text-xs tracking-[0.22em] text-cyan-400 uppercase">
          Spacecraft Transit Sequence
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold text-white">
          {transit.destinationLabel}
        </h2>
        <p className="mt-1 font-mono text-xs text-slate-400 tabular-nums">
          {transit.distanceLabel}
        </p>

        <div className="my-5 h-px w-full bg-slate-800" />

        <p className="text-sm leading-relaxed text-slate-300">
          {transit.fact}
        </p>

        <p className="mt-3 text-xs text-slate-500">
          Simulated spacecraft transit — visual travel speed is accelerated for exploration.
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={toggleTransitPause}
            className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white transition-colors cursor-pointer"
          >
            {transit.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {transit.paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={skipTransit}
            className="inline-flex items-center gap-2 rounded-md bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer"
          >
            <FastForward className="w-3.5 h-3.5" />
            Arrive Now
          </button>
        </div>
      </div>
    </div>
  );
};
