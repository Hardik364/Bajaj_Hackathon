import React from 'react';
import { Sparkles, LayoutGrid, Target, Flame, Repeat, Trophy, Timer, Rocket, Dumbbell, Crown, Lock, Check } from 'lucide-react';
import { ProgressBar } from './ui';

const LOOK = {
  'first-set': { icon: Sparkles, gradient: 'from-lime-300 to-emerald-500' },
  'all-rounder': { icon: LayoutGrid, gradient: 'from-sky-300 to-blue-500' },
  'clean-form': { icon: Target, gradient: 'from-teal-300 to-cyan-600' },
  'on-a-roll': { icon: Flame, gradient: 'from-amber-300 to-orange-500' },
  century: { icon: Repeat, gradient: 'from-violet-300 to-fuchsia-500' },
  challenger: { icon: Trophy, gradient: 'from-yellow-300 to-amber-500' },
  'iron-core': { icon: Timer, gradient: 'from-indigo-300 to-violet-600' },
  unstoppable: { icon: Rocket, gradient: 'from-rose-300 to-red-500' },
  'rep-machine': { icon: Dumbbell, gradient: 'from-emerald-300 to-teal-600' },
  'big-league': { icon: Crown, gradient: 'from-fuchsia-300 to-pink-600' },
};

export function Medal({ badge, size = 'h-14 w-14' }) {
  const look = LOOK[badge.id] || LOOK['first-set'];
  const Icon = look.icon;
  if (badge.earned) {
    return (
      <span className={`relative grid ${size} shrink-0 place-items-center rounded-full bg-gradient-to-br ${look.gradient} text-white shadow-lift ring-4 ring-surface`}>
        <span className="absolute inset-1 rounded-full border border-white/40" aria-hidden />
        <Icon className="h-1/2 w-1/2 drop-shadow" aria-hidden />
      </span>
    );
  }
  return (
    <span className={`relative grid ${size} shrink-0 place-items-center rounded-full border-2 border-dashed border-line bg-surface-2 text-muted`}>
      <Icon className="h-[42%] w-[42%] opacity-60" aria-hidden />
      <span className="absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full bg-surface text-muted ring-1 ring-line">
        <Lock className="h-3 w-3" aria-hidden />
      </span>
    </span>
  );
}

// Full badge cabinet.
export function BadgeGrid({ items }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((b) => (
        <li key={b.id} className={`flex flex-col items-center rounded-2xl border p-4 text-center transition ${b.earned ? 'border-line bg-surface hover:-translate-y-0.5 hover:shadow-lift' : 'border-line/70 bg-surface-2/40'}`}>
          <Medal badge={b} />
          <p className={`mt-3 text-sm font-semibold ${b.earned ? '' : 'text-muted'}`}>{b.title}</p>
          <p className="mt-0.5 text-xs text-muted">{b.desc}</p>
          {b.earned ? (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent-text">
              <Check className="h-3 w-3" /> Earned
            </span>
          ) : (
            <div className="mt-2.5 w-full">
              <ProgressBar value={b.pct} className="h-1.5" />
              <p className="tabular mt-1 text-[11px] text-muted">{b.current.toLocaleString()} / {b.target.toLocaleString()}</p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

// Dashboard summary: earned medals and the two closest to unlocking.
export function BadgeSummary({ items }) {
  const earned = items.filter((b) => b.earned);
  const next = items.filter((b) => !b.earned).sort((a, b) => b.pct - a.pct).slice(0, 2);
  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">
          <span className="font-display text-2xl font-bold text-ink">{earned.length}</span> / {items.length} earned
        </p>
        <div className="flex -space-x-3">
          {earned.slice(-5).map((b) => (
            <Medal key={b.id} badge={b} size="h-9 w-9" />
          ))}
        </div>
      </div>
      {next.length > 0 && (
        <ul className="mt-5 space-y-4">
          {next.map((b) => (
            <li key={b.id} className="flex items-center gap-3">
              <Medal badge={b} size="h-10 w-10" />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{b.title}</span>
                  <span className="tabular shrink-0 text-xs text-muted">{b.current} / {b.target}</span>
                </div>
                <ProgressBar value={b.pct} className="mt-1.5 h-1.5" />
                <p className="mt-1 truncate text-xs text-muted">{b.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
