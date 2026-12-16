import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { updateProfile, sendPasswordResetEmail } from 'firebase/auth';
import { Pencil, Save, LogOut, KeyRound, Zap, Flame, Target, Repeat, CalendarDays, Award, Sparkles, Activity, Dumbbell } from 'lucide-react';
import { auth } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import useApiData from '../hooks/useApiData';
import { api } from '../lib/api';
import { summarize } from '../lib/stats';
import { levelFor } from '../lib/levels';
import { achievementsFor } from '../lib/achievements';
import { EXERCISES, unitLabel } from '../lib/exercises';
import { Avatar, Skeleton, StatTile, ErrorNotice, ProgressBar, Spinner } from './ui';
import PoseFigure from './PoseFigure';
import ActivityHeatmap from './ActivityHeatmap';
import { BadgeGrid } from './Achievements';
import { Aurora, ProgressRing, CountUp } from './fx';

const LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const toForm = (p) => ({
  username: p?.username || '',
  height: p?.profile?.height || '',
  weight: p?.profile?.weight || '',
  fitnessLevel: p?.profile?.fitnessLevel || 'beginner',
});

export default function Profile() {
  const { currentUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const profile = useApiData('/routes/auth/profile');
  const history = useApiData('/routes/exercise/history', []);
  const stats = useMemo(() => summarize(history.data), [history.data]);
  const xp = levelFor(stats.totalPoints);
  const badges = useMemo(() => achievementsFor(stats), [stats]);
  const earned = badges.filter((b) => b.earned).length;
  const historyLoading = history.loading && history.data.length === 0;
  const habits = useMemo(() => {
    const perWeekday = [0, 0, 0, 0, 0, 0, 0];
    const perDay = {};
    history.data.forEach((e) => {
      const d = new Date(e.completedAt);
      perWeekday[d.getDay()] += 1;
      perDay[d.toDateString()] = (perDay[d.toDateString()] || 0) + (e.points || 0);
    });
    const most = Math.max(...perWeekday);
    const sets = (ex) => stats.byExercise[ex.id]?.sets || 0;
    return {
      favourite: EXERCISES.reduce((best, ex) => (sets(ex) > (best ? sets(best) : 0) ? ex : best), null),
      // 7 Jan 2024 was a Sunday, so 7 + getDay() names the weekday.
      weekday: most ? new Date(2024, 0, 7 + perWeekday.indexOf(most)).toLocaleDateString(undefined, { weekday: 'long' }) : null,
      bestDay: Math.max(0, ...Object.values(perDay)),
    };
  }, [history.data, stats]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(toForm(null));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile.data && !editing) setForm(toForm(profile.data));
  }, [profile.data, editing]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.username.trim()) return setError('Choose a username.');
    setSaving(true);
    try {
      const updated = await api(currentUser, 'put', '/routes/auth/profile', {
        username: form.username.trim(),
        profile: { height: form.height, weight: form.weight, fitnessLevel: form.fitnessLevel },
      });
      await updateProfile(currentUser, { displayName: updated.username }).catch(() => {});
      profile.setData(updated);
      setEditing(false);
      toast.success('Profile saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const resetPassword = async () => {
    try {
      await sendPasswordResetEmail(auth, currentUser.email);
      toast.success(`Password reset link sent to ${currentUser.email}.`);
    } catch {
      toast.error('Could not send the reset email. Try again in a minute.');
    }
  };

  const signOut = async () => {
    await logout();
    navigate('/');
  };

  const name = profile.data?.username || currentUser.displayName || currentUser.email.split('@')[0];
  const joined = profile.data?.createdAt ? new Date(profile.data.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : null;
  const level = LEVELS.find((l) => l.value === (profile.data?.profile?.fitnessLevel || 'beginner'))?.label;

  return (
    <main className="container-app max-w-5xl pb-28 pt-24 md:pb-16">
      {profile.error && (
        <div className="mb-6"><ErrorNotice message={profile.error} onRetry={profile.reload} /></div>
      )}

      {/* Identity */}
      <section className="card animate-fade-up overflow-hidden">
        <div className="dark relative isolate h-36 overflow-hidden bg-[#0b0e0b] sm:h-44">
          <Aurora tones={['bg-lime-400/30', 'bg-sky-500/20', 'bg-violet-500/30']} />
          <div className="grid-bg absolute inset-0 -z-10 opacity-20" aria-hidden />
          <PoseFigure exercise="lunges" className="absolute -bottom-1 right-4 h-32 w-32 sm:right-10 sm:h-44 sm:w-44" showFloor={false} />
        </div>
        <div className="relative flex flex-col gap-4 px-5 pb-6 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div className="-mt-14 flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:items-end sm:gap-4">
            <div className="relative shrink-0">
              <ProgressRing
                value={historyLoading ? 0 : xp.progress}
                size={112}
                stroke={6}
                colors={['#d9f99d', '#65a30d']}
                track="stroke-line"
                className="rounded-full bg-surface"
                label={`Progress to level ${xp.level + 1}`}
              >
                <Avatar name={name} size="h-[88px] w-[88px] text-3xl" />
              </ProgressRing>
              <span
                className="absolute -bottom-0.5 -right-0.5 grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-lime-300 to-emerald-500 font-display text-sm font-bold text-lime-950 shadow-lift ring-4 ring-surface"
                title={`Level ${xp.level}`}
              >
                {xp.level}
              </span>
            </div>
            <div className="min-w-0 pb-1">
              {profile.loading && !profile.data ? (
                <Skeleton className="h-7 w-40" />
              ) : (
                <h1 className="text-2xl font-bold capitalize">{name}</h1>
              )}
              <p className="break-all text-sm text-muted sm:truncate sm:break-normal" title={currentUser.email}>{currentUser.email}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {level && <span className="chip"><Dumbbell className="h-3.5 w-3.5" /> {level}</span>}
            {joined && <span className="chip"><CalendarDays className="h-3.5 w-3.5" /> Joined {joined}</span>}
          </div>
        </div>
        <div className="grid gap-2 border-t border-line px-5 py-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-6 sm:px-8">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="h-4 w-4 text-accent-text" aria-hidden /> Level {xp.level} · {xp.title}
          </p>
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-gradient-to-r from-lime-300 to-emerald-500 transition-[width] duration-1000 ease-out"
                style={{ width: historyLoading ? '0%' : `${xp.progress}%` }}
              />
            </div>
            <p className="tabular mt-1.5 text-xs text-muted">
              {stats.totalPoints.toLocaleString()} pts · {xp.toNext.toLocaleString()} more to reach level {xp.level + 1}
            </p>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="stagger mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {historyLoading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[124px] rounded-2xl" />)
        ) : (
          <>
            <StatTile label="Total points" value={<CountUp value={stats.totalPoints} />} hint={`${stats.sets} sets saved`} icon={Zap} />
            <StatTile label="Best streak" value={<CountUp value={stats.bestStreak} />} hint={`Current: ${stats.streak} ${stats.streak === 1 ? 'day' : 'days'}`} icon={Flame} tone="coral" />
            <StatTile label="Reps" value={<CountUp value={stats.reps} />} hint={stats.plankSeconds ? `+ ${stats.plankSeconds}s of plank` : 'squats, push-ups, lunges'} icon={Repeat} tone="info" />
            <StatTile label="Best form" value={<CountUp value={stats.bestAccuracy} suffix="%" />} hint={`Average ${stats.avgAccuracy}%`} icon={Target} tone="violet" />
          </>
        )}
      </div>

      {/* Badges */}
      <section className="card mt-6 p-5 sm:p-6" aria-labelledby="badges-title">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="badges-title" className="flex items-center gap-2 text-lg font-semibold">
              <Award className="h-5 w-5 text-amber-500" aria-hidden /> Badges
            </h2>
            <p className="text-sm text-muted">{earned} of {badges.length} earned. Keep training to unlock the rest.</p>
          </div>
          <div className="w-full max-w-[12rem]">
            <ProgressBar value={(earned / badges.length) * 100} tone="bg-gradient-to-r from-amber-300 to-orange-500" />
          </div>
        </div>
        {historyLoading ? <Skeleton className="h-56" /> : <BadgeGrid items={badges} />}
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Consistency */}
        <section className="card min-w-0 p-5 sm:p-6 lg:col-span-3" aria-labelledby="consistency-title">
          <h2 id="consistency-title" className="mb-4 flex items-center gap-2 text-lg font-semibold">
            <Activity className="h-5 w-5 text-accent-text" aria-hidden /> Consistency
          </h2>
          {historyLoading ? <Skeleton className="h-40" /> : <ActivityHeatmap history={history.data} />}
          <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-5 text-center">
            <div>
              <dt className="text-xs text-muted">Favourite move</dt>
              <dd className={`mt-1 font-display text-base font-bold sm:text-lg ${habits.favourite ? habits.favourite.theme.text : ''}`}>
                {habits.favourite ? habits.favourite.name : '–'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Busiest day</dt>
              <dd className="mt-1 font-display text-base font-bold sm:text-lg">{habits.weekday || '–'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Best day</dt>
              <dd className="tabular mt-1 font-display text-base font-bold sm:text-lg">{habits.bestDay ? `${habits.bestDay.toLocaleString()} pts` : '–'}</dd>
            </div>
          </dl>
        </section>

        {/* Per-exercise breakdown */}
        <section className="card p-5 sm:p-6 lg:col-span-2" aria-labelledby="best-title">
          <h2 id="best-title" className="mb-4 text-lg font-semibold">Personal bests</h2>
          <ul className="space-y-4">
            {EXERCISES.map((ex) => {
              const b = stats.byExercise[ex.id];
              const maxPoints = Math.max(1, ...Object.values(stats.byExercise).map((x) => x.points));
              return (
                <li key={ex.id} className="flex items-center gap-3">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${ex.theme.soft}`}>
                    <PoseFigure exercise={ex.id} className="h-9 w-9" showFloor={false} jointClass={ex.theme.joint} still />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-medium">{ex.name}</span>
                      <span className={b ? `font-semibold ${ex.theme.text}` : 'text-muted'}>
                        {b ? `${b.best} ${unitLabel(ex, b.best)}` : 'Not tried yet'}
                      </span>
                    </div>
                    <ProgressBar value={b ? (b.points / maxPoints) * 100 : 0} className="mt-1.5 h-1.5" tone={`bg-gradient-to-r ${ex.theme.gradient}`} />
                    {b && (
                      <p className="tabular mt-1 text-[11px] text-muted">
                        {b.sets} {b.sets === 1 ? 'set' : 'sets'} · {b.points.toLocaleString()} pts
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Details form */}
        <section className="card p-5 sm:p-6 lg:col-span-3" aria-labelledby="details-title">
          <div className="mb-5 flex items-center justify-between">
            <h2 id="details-title" className="text-lg font-semibold">Your details</h2>
            {!editing && (
              <button className="btn-secondary" onClick={() => setEditing(true)} disabled={!profile.data}>
                <Pencil className="h-4 w-4" /> Edit
              </button>
            )}
          </div>
          <form onSubmit={save} className="space-y-4">
            <div>
              <label htmlFor="username" className="label">Username</label>
              <input id="username" className="input" maxLength={30} value={form.username} onChange={set('username')} disabled={!editing} />
              <p className="mt-1 text-xs text-muted">Shown on the leaderboard and in challenges.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="height" className="label">Height (cm)</label>
                <input id="height" type="number" inputMode="numeric" min={50} max={260} className="input" value={form.height} onChange={set('height')} disabled={!editing} placeholder="Optional" />
              </div>
              <div>
                <label htmlFor="weight" className="label">Weight (kg)</label>
                <input id="weight" type="number" inputMode="numeric" min={20} max={400} className="input" value={form.weight} onChange={set('weight')} disabled={!editing} placeholder="Optional" />
              </div>
            </div>
            <fieldset disabled={!editing}>
              <legend className="label">Fitness level</legend>
              <div className="grid grid-cols-3 gap-2">
                {LEVELS.map((l) => (
                  <label
                    key={l.value}
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center text-sm font-medium transition ${
                      form.fitnessLevel === l.value ? 'border-accent-text bg-accent/15 text-ink' : 'border-line text-muted hover:bg-surface-2'
                    } ${!editing ? 'cursor-default opacity-70' : ''}`}
                  >
                    <input type="radio" name="fitnessLevel" value={l.value} checked={form.fitnessLevel === l.value} onChange={set('fitnessLevel')} className="sr-only" />
                    {l.label}
                  </label>
                ))}
              </div>
            </fieldset>
            {error && <p role="alert" className="rounded-xl bg-coral/10 px-3 py-2 text-sm">{error}</p>}
            {editing && (
              <div className="flex justify-end gap-2 border-t border-line pt-4">
                <button type="button" className="btn-ghost" onClick={() => { setEditing(false); setError(''); }}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? <Spinner /> : <Save className="h-4 w-4" />} Save changes
                </button>
              </div>
            )}
          </form>
        </section>

        <section className="card self-start p-5 sm:p-6 lg:col-span-2" aria-labelledby="account-title">
          <h2 id="account-title" className="mb-3 text-lg font-semibold">Account</h2>
          <div className="space-y-1">
            <button onClick={resetPassword} className="btn-ghost w-full justify-start">
              <KeyRound className="h-4 w-4" /> Send password reset email
            </button>
            <button onClick={signOut} className="btn-danger w-full justify-start">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
