import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Flame, Zap, Target, Repeat, ArrowRight, Dumbbell, Trophy, Play, Medal as MedalIcon, CalendarDays, Star } from 'lucide-react';
import { useAuth, firstName } from '../contexts/AuthContext';
import useApiData from '../hooks/useApiData';
import { summarize, greeting } from '../lib/stats';
import { EXERCISES } from '../lib/exercises';
import { levelFor, DAILY_GOAL } from '../lib/levels';
import { achievementsFor } from '../lib/achievements';
import { StatTile, Skeleton, EmptyState, ErrorNotice } from './ui';
import { Aurora, ProgressRing, CountUp } from './fx';
import PoseFigure from './PoseFigure';
import Leaderboard from './Leaderboard';
import ExerciseHistory from './ExerciseHistory';
import ActivityHeatmap from './ActivityHeatmap';
import { BadgeSummary } from './Achievements';

function Hero({ name, stats, goal, loading }) {
  const level = levelFor(stats.totalPoints);
  const todayPct = Math.min(100, (stats.todayPoints / goal) * 100);
  const message =
    stats.streak > 0
      ? `You're on a ${stats.streak}-day streak. Keep it alive today!`
      : stats.sets === 0
      ? 'Ready for your first set? It takes about a minute.'
      : 'Start a set today to begin a new streak.';

  return (
    <section className="dark relative isolate overflow-hidden rounded-[2rem] border border-white/10 bg-[#0b0e0b] p-6 text-ink shadow-lift sm:p-8">
      <Aurora tones={['bg-lime-400/25', 'bg-sky-500/20', 'bg-violet-500/25']} />
      <div className="grid-bg absolute inset-0 -z-10 opacity-[0.12]" aria-hidden />
      <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
        <div className="animate-fade-up">
          <p className="eyebrow mb-3 text-accent">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="text-3xl font-bold sm:text-5xl">
            {greeting()}, <span className="bg-gradient-to-r from-lime-200 via-lime-300 to-emerald-400 text-gradient capitalize">{name}</span>
          </h1>
          <p className="mt-3 max-w-lg text-muted">{message}</p>

          <div className="mt-6 max-w-md rounded-2xl glass p-4 shadow-inner-line">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-semibold">
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-lime-300 to-emerald-500 text-xs font-bold text-lime-950">
                  {level.level}
                </span>
                Level {level.level} · {level.title}
              </span>
              <span className="tabular text-xs text-muted">{level.toNext.toLocaleString()} pts to level {level.level + 1}</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-lime-300 to-emerald-400 transition-[width] duration-1000 ease-out"
                style={{ width: loading ? '0%' : `${level.progress}%` }}
              />
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
            <Link to="/exercise" className="btn-primary btn-lg">
              <Play className="h-4 w-4" /> Start workout
            </Link>
            <Link to="/challenges" className="btn btn-lg glass text-ink hover:bg-white/10">
              <Trophy className="h-4 w-4" /> Challenges
            </Link>
          </div>
        </div>

        <div className="flex animate-fade-up flex-col items-center gap-6 [animation-delay:120ms] sm:flex-row sm:gap-8">
          <ProgressRing value={loading ? 0 : todayPct} size={176} stroke={14} colors={['#ecfccb', '#65a30d']} track="stroke-white/10" label="Today's points goal">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Today</p>
              <p className="font-display text-4xl font-bold leading-tight">
                <CountUp value={stats.todayPoints} />
              </p>
              {stats.todayPoints >= goal ? (
                <p className="text-xs font-semibold text-accent">Goal reached!</p>
              ) : (
                <p className="text-xs text-muted">of {goal} pts</p>
              )}
            </div>
          </ProgressRing>
          <ul className="grid w-full grid-cols-3 gap-2 text-sm sm:w-auto sm:grid-cols-1 sm:gap-3">
            <li className="flex flex-col items-center gap-2 text-center sm:flex-row sm:gap-3 sm:text-left">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-white shadow-lift">
                <Flame className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-display text-xl font-bold leading-none">{stats.streak}</span>
                <span className="text-xs text-muted">day streak</span>
              </span>
            </li>
            <li className="flex flex-col items-center gap-2 text-center sm:flex-row sm:gap-3 sm:text-left">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-300 to-fuchsia-500 text-white shadow-lift">
                <Star className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-display text-xl font-bold leading-none">{stats.bestStreak}</span>
                <span className="text-xs text-muted">best streak</span>
              </span>
            </li>
            <li className="flex flex-col items-center gap-2 text-center sm:flex-row sm:gap-3 sm:text-left">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-sky-300 to-blue-500 text-white shadow-lift">
                <CalendarDays className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-display text-xl font-bold leading-none">{stats.activeDays}</span>
                <span className="text-xs text-muted">active days</span>
              </span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function WeekChart({ week }) {
  const max = Math.max(...week.map((d) => d.points), 1);
  const total = week.reduce((s, d) => s + d.points, 0);
  return (
    <section className="card flex flex-1 flex-col p-5 sm:p-6" aria-labelledby="week-title">
      <div className="flex items-end justify-between">
        <div>
          <h2 id="week-title" className="text-lg font-semibold">This week</h2>
          <p className="text-sm text-muted">Points earned per day</p>
        </div>
        <p className="font-display text-2xl font-bold">
          <CountUp value={total} /> <span className="text-sm font-medium text-muted">pts</span>
        </p>
      </div>
      <div className="mt-6 grid min-h-[11rem] flex-1 grid-cols-7 items-end gap-2 sm:gap-3">
        {week.map((d, i) => {
          const h = d.points ? Math.max(10, (d.points / max) * 100) : 5;
          return (
            <div key={d.key} className="group flex h-full flex-col items-center justify-end gap-2">
              <span className={`tabular text-[11px] font-semibold ${d.points ? 'text-ink' : 'text-transparent'}`}>{d.points || 0}</span>
              <div
                className={`w-full max-w-[46px] origin-bottom animate-bar-grow rounded-xl transition ${
                  d.points
                    ? d.isToday
                      ? 'bg-gradient-to-t from-lime-500 to-lime-300 shadow-glow'
                      : 'bg-gradient-to-t from-ink/80 to-ink/50 group-hover:from-lime-500 group-hover:to-lime-300'
                    : 'bg-surface-2'
                }`}
                style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }}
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

function QuickStart() {
  return (
    <section className="card p-5 sm:p-6" aria-labelledby="quick-title">
      <h2 id="quick-title" className="mb-4 text-lg font-semibold">Quick start</h2>
      <div className="grid grid-cols-2 gap-2.5">
        {EXERCISES.map((ex) => (
          <Link
            key={ex.id}
            to="/exercise"
            state={{ exerciseType: ex.id }}
            className={`group relative flex flex-col items-center overflow-hidden rounded-2xl border bg-gradient-to-br p-3 text-center transition hover:-translate-y-0.5 hover:shadow-lift ${ex.theme.border} ${ex.theme.wash}`}
          >
            <PoseFigure exercise={ex.id} className="h-16 w-16 transition group-hover:scale-105" showFloor={false} still jointClass={ex.theme.joint} />
            <span className="mt-1 text-sm font-semibold">{ex.name}</span>
            <span className={`text-[11px] font-medium ${ex.theme.text}`}>
              {ex.pointsPerRep} pts / {ex.unit === 'seconds' ? 'sec' : 'rep'}
            </span>
          </Link>
        ))}
      </div>
      <Link to="/challenges" className="btn-secondary mt-3 w-full">
        <Trophy className="h-4 w-4" /> Browse challenges <ArrowRight className="h-4 w-4" />
      </Link>
    </section>
  );
}

export default function Dashboard() {
  const { currentUser } = useAuth();
  const history = useApiData('/routes/exercise/history', []);
  const profile = useApiData('/routes/auth/profile');
  const stats = useMemo(() => summarize(history.data), [history.data]);
  const badges = useMemo(() => achievementsFor(stats), [stats]);
  const name = profile.data?.username || firstName(currentUser);
  const goal = DAILY_GOAL[profile.data?.profile?.fitnessLevel] || DAILY_GOAL.beginner;
  const loading = history.loading && history.data.length === 0;
  const isNew = !history.loading && !history.error && history.data.length === 0;

  return (
    <main className="container-app space-y-6 pb-28 pt-24 md:pb-16">
      <Hero name={name} stats={stats} goal={goal} loading={loading} />

      {history.error && <ErrorNotice message={history.error} onRetry={history.reload} />}

      <div className="stagger grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[124px] rounded-2xl" />)
        ) : (
          <>
            <StatTile label="Total points" value={<CountUp value={stats.totalPoints} />} hint={`${stats.sets} sets saved`} icon={Zap} />
            <StatTile label="Day streak" value={<CountUp value={stats.streak} />} hint={`Best: ${stats.bestStreak} days`} icon={Flame} tone="coral" />
            <StatTile label="Reps" value={<CountUp value={stats.reps} />} hint={stats.plankSeconds ? `+ ${stats.plankSeconds}s of plank` : 'squats, push-ups, lunges'} icon={Repeat} tone="info" />
            <StatTile
              label="Avg form"
              value={<CountUp value={stats.avgAccuracy} suffix="%" />}
              hint={`${stats.challengesCompleted} ${stats.challengesCompleted === 1 ? 'challenge' : 'challenges'} done`}
              icon={Target}
              tone="violet"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col lg:col-span-2">{loading ? <Skeleton className="h-[290px] rounded-2xl" /> : <WeekChart week={stats.week} />}</div>
        <QuickStart />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="card min-w-0 p-5 sm:p-6 lg:col-span-2" aria-labelledby="recent-title">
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
        <Leaderboard limit={6} compact />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="card min-w-0 p-5 sm:p-6 lg:col-span-2" aria-labelledby="heat-title">
          <h2 id="heat-title" className="mb-4 text-lg font-semibold">Consistency</h2>
          {loading ? <Skeleton className="h-40" /> : <ActivityHeatmap history={history.data} />}
        </section>
        <section className="card p-5 sm:p-6" aria-labelledby="badges-title">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="badges-title" className="flex items-center gap-2 text-lg font-semibold">
              <MedalIcon className="h-5 w-5 text-violet-500" /> Badges
            </h2>
            <Link to="/profile" className="text-xs font-semibold text-accent-text hover:underline">See all</Link>
          </div>
          {loading ? <Skeleton className="h-40" /> : <BadgeSummary items={badges} />}
        </section>
      </div>
    </main>
  );
}
