import React from 'react';
import { Trophy, RefreshCw, Crown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import useApiData from '../hooks/useApiData';
import { Avatar, ErrorNotice, Skeleton } from './ui';

const PODIUM = {
  1: { height: 'h-24', block: 'from-amber-300 to-amber-500 text-amber-950', ring: 'ring-amber-400', order: 'order-2' },
  2: { height: 'h-16', block: 'from-zinc-200 to-zinc-400 text-zinc-900', ring: 'ring-zinc-300', order: 'order-1' },
  3: { height: 'h-12', block: 'from-orange-200 to-orange-400 text-orange-950', ring: 'ring-orange-300', order: 'order-3' },
};

function Podium({ top, uid }) {
  return (
    <div className="mb-5 grid grid-cols-3 items-end gap-2">
      {top.map((row) => {
        const p = PODIUM[row.rank];
        const me = row.userId === uid;
        return (
          <div key={row.userId} className={`flex min-w-0 flex-col items-center ${p.order}`}>
            {row.rank === 1 && <Crown className="mb-1 h-5 w-5 text-amber-400" aria-hidden />}
            <div className="relative">
              <Avatar name={row.username} size={row.rank === 1 ? 'h-12 w-12 text-sm' : 'h-10 w-10 text-xs'} className={`ring-2 ring-offset-2 ring-offset-surface ${p.ring}`} />
              {me && (
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-accent px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-accent-ink shadow-card">
                  You
                </span>
              )}
            </div>
            <p className="mt-2.5 w-full truncate text-center text-xs font-semibold" title={row.username}>{row.username}</p>
            <p className="tabular text-[11px] text-muted">{row.totalPoints.toLocaleString()} pts</p>
            <div className={`mt-2 grid w-full place-items-center rounded-t-xl bg-gradient-to-b ${p.block} ${p.height} origin-bottom animate-bar-grow font-display text-xl font-bold`}>
              {row.rank}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function Leaderboard({ limit = 10, compact = false }) {
  const { currentUser } = useAuth();
  const { data, error, loading, reload } = useApiData('/routes/leaderboard', []);
  const rows = (data || []).slice(0, limit);
  const showPodium = rows.length >= 3;
  const rest = showPodium ? rows.slice(3) : rows;

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="leaderboard-title">
      <div className="mb-5 flex items-center justify-between">
        <h2 id="leaderboard-title" className="flex items-center gap-2 text-lg font-semibold">
          <Trophy className="h-5 w-5 text-amber-500" /> Leaderboard
        </h2>
        <button onClick={reload} className="btn-ghost h-8 w-8 p-0" aria-label="Refresh leaderboard" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorNotice message={error} onRetry={reload} />}

      {loading && rows.length === 0 && !error && (
        <div className="space-y-3">
          {Array.from({ length: compact ? 4 : 6 }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-full rounded-xl" />
          ))}
        </div>
      )}

      {!loading && !error && rows.length === 0 && (
        <p className="py-6 text-center text-sm text-muted">No one has scored yet. Finish a set to claim first place!</p>
      )}

      {showPodium && <Podium top={rows.slice(0, 3)} uid={currentUser?.uid} />}

      {rest.length > 0 && (
        <ol className="space-y-1.5">
          {rest.map((row) => {
            const me = row.userId === currentUser?.uid;
            return (
              <li
                key={row.userId}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 transition ${me ? 'bg-accent/15 ring-1 ring-accent/40' : 'hover:bg-surface-2'}`}
              >
                <span className="tabular grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface-2 font-display text-xs font-bold text-muted">
                  {row.rank}
                </span>
                <Avatar name={row.username} size="h-8 w-8 text-xs" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {row.username} {me && <span className="text-xs font-semibold text-accent-text">(you)</span>}
                  </p>
                  {!compact && <p className="text-xs text-muted">{row.totalExercises} sets</p>}
                </div>
                <span className="tabular font-display text-sm font-bold">{row.totalPoints.toLocaleString()}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
