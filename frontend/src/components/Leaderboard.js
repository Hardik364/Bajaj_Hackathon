import React from 'react';
import { Trophy, RefreshCw } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import useApiData from '../hooks/useApiData';
import { Avatar, ErrorNotice, Skeleton } from './ui';

const MEDALS = ['bg-amber-400 text-amber-950', 'bg-zinc-300 text-zinc-800', 'bg-orange-300 text-orange-950'];

export default function Leaderboard({ limit = 10, compact = false }) {
  const { currentUser } = useAuth();
  const { data, error, loading, reload } = useApiData('/routes/leaderboard', []);
  const rows = (data || []).slice(0, limit);

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="leaderboard-title">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="leaderboard-title" className="flex items-center gap-2 text-lg font-semibold">
          <Trophy className="h-5 w-5 text-accent-text" /> Leaderboard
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

      {rows.length > 0 && (
        <ol className="space-y-1.5">
          {rows.map((row) => {
            const me = row.userId === currentUser?.uid;
            return (
              <li
                key={row.userId}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 transition ${me ? 'bg-accent/15 ring-1 ring-accent/40' : 'hover:bg-surface-2'}`}
              >
                <span
                  className={`tabular grid h-7 w-7 shrink-0 place-items-center rounded-full font-display text-xs font-bold ${
                    row.rank <= 3 ? MEDALS[row.rank - 1] : 'bg-surface-2 text-muted'
                  }`}
                >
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
