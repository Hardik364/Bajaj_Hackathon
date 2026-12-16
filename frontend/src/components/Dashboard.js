import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Zap, Target, Repeat, ArrowRight, Dumbbell, Trophy, Play } from 'lucide-react';
import { useAuth, firstName } from '../contexts/AuthContext';
import useApiData from '../hooks/useApiData';
import { summarize, greeting } from '../lib/stats';
import { EXERCISES } from '../lib/exercises';
import { StatTile, Skeleton, EmptyState, ErrorNotice } from './ui';
import PoseFigure from './PoseFigure';
import Leaderboard from './Leaderboard';
import ExerciseHistory from './ExerciseHistory';

function WeekChart({ week }) {
  const max = Math.max(...week.map((d) => d.points), 1);
  const total = week.reduce((s, d) => s + d.points, 0);
  return (
    <section className="card p-5 sm:p-6" aria-labelledby="week-title">
      <div className="flex items-end justify-between">
        <div>
          <h2 id="week-title" className="text-lg font-semibold">This week</h2>
          <p className="text-sm text-muted">Points earned per day</p>
        </div>
        <p className="tabular font-display text-2xl font-bold">
          {total.toLocaleString()} <span className="text-sm font-medium text-muted">pts</span>
        </p>
      </div>
      <div className="mt-6 grid h-40 grid-cols-7 items-end gap-2 sm:gap-3">
        {week.map((d) => {
          const h = d.points ? Math.max(8, (d.points / max) * 100) : 4;
          return (
            <div key={d.key} className="group flex h-full flex-col items-center justify-end gap-2">
              <span className="tabular text-[11px] font-semibold text-muted opacity-0 transition group-hover:opacity-100">
                {d.points || ''}
              </span>
              <div
                className={`w-full max-w-[44px] rounded-lg transition-all duration-700 ease-out ${
                  d.points ? (d.isToday ? 'bg-accent' : 'bg-ink/80 dark:bg-ink/70') : 'bg-surface-2'
                }`}
                style={{ height: `${h}%` }}
                title={`${d.label}: ${d.points} points, ${d.sets} sets`}
              />
              <span className={`text-xs ${d.isToday ? 'font-semibold text-ink' : 'text-muted'}`}>{d.label}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { currentUser } = useAuth();
  const history = useApiData('/routes/exercise/history', []);
  const profile = useApiData('/routes/auth/profile');
  const stats = useMemo(() => summarize(history.data), [history.data]);
  const name = profile.data?.username || firstName(currentUser);
  const loading = history.loading && history.data.length === 0;
  const isNew = !history.loading && !history.error && history.data.length === 0;

  return (
    <main className="container-app pb-28 pt-24 md:pb-16">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="animate-fade-up">
          <p className="eyebrow mb-2">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-3xl font-bold sm:text-4xl">
            {greeting()}, <span className="capitalize">{name}</span>
          </h1>
          <p className="mt-2 text-muted">
            {stats.streak > 0
              ? `You're on a ${stats.streak}-day streak. Keep it alive today!`
              : isNew
              ? 'Ready for your first set? It takes about a minute.'
              : 'Start a set today to begin a new streak.'}
          </p>
        </div>
        <Link to="/exercise" className="btn-primary btn-lg animate-fade-up self-start sm:self-auto">
          <Play className="h-4 w-4" /> Start workout
        </Link>
      </div>

      {history.error && (
        <div className="mb-6">
          <ErrorNotice message={history.error} onRetry={history.reload} />
        </div>
      )}

      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[124px] rounded-2xl" />)
        ) : (
          <>
            <StatTile label="Total points" value={stats.totalPoints.toLocaleString()} hint={`${stats.sets} sets saved`} icon={Zap} />
            <StatTile label="Day streak" value={stats.streak} hint={`${stats.activeDays} active days`} icon={Flame} tone="coral" />
            <StatTile label="Reps" value={stats.reps.toLocaleString()} hint={stats.plankSeconds ? `+ ${stats.plankSeconds}s of plank` : 'squats, push-ups, lunges'} icon={Repeat} tone="sky" />
            <StatTile label="Avg form" value={`${stats.avgAccuracy}%`} hint={`${stats.challengesCompleted} ${stats.challengesCompleted === 1 ? 'challenge' : 'challenges'} done`} icon={Target} tone="ink" />
          </>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {loading ? <Skeleton className="h-[260px] rounded-2xl" /> : <WeekChart week={stats.week} />}

          <section className="card p-5 sm:p-6" aria-labelledby="recent-title">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="recent-title" className="text-lg font-semibold">Recent activity</h2>
              {history.data.length > 6 && <span className="text-xs text-muted">Last 6 of {history.data.length}</span>}
            </div>
            {loading ? (
              <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
            ) : isNew ? (
              <EmptyState icon={Dumbbell} title="No sets yet" action={<Link to="/exercise" className="btn-primary">Do your first set</Link>}>
                Finish a set and it shows up here with your reps, form score and points.
              </EmptyState>
            ) : (
              <ExerciseHistory items={history.data} />
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-5 sm:p-6" aria-labelledby="quick-title">
            <h2 id="quick-title" className="mb-4 text-lg font-semibold">Quick start</h2>
            <div className="grid grid-cols-2 gap-2">
              {EXERCISES.map((ex) => (
                <Link
                  key={ex.id}
                  to="/exercise"
                  state={{ exerciseType: ex.id }}
                  className="group flex flex-col items-center rounded-xl border border-line p-3 text-center transition hover:-translate-y-0.5 hover:border-accent-text/40 hover:bg-surface-2"
                >
                  <PoseFigure exercise={ex.id} className="h-16 w-16" showFloor={false} still />
                  <span className="mt-1 text-sm font-medium">{ex.name}</span>
                  <span className="text-[11px] text-muted">{ex.pointsPerRep} pts / {ex.unit === 'seconds' ? 'sec' : 'rep'}</span>
                </Link>
              ))}
            </div>
            <Link to="/challenges" className="btn-secondary mt-3 w-full">
              <Trophy className="h-4 w-4" /> Browse challenges <ArrowRight className="h-4 w-4" />
            </Link>
          </section>

          <Leaderboard limit={5} compact />
        </div>
      </div>
    </main>
  );
}
