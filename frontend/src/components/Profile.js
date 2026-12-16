import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { updateProfile, sendPasswordResetEmail } from 'firebase/auth';
import { Pencil, Save, LogOut, KeyRound, Zap, Flame, Target, Repeat, CalendarDays } from 'lucide-react';
import { auth } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import useApiData from '../hooks/useApiData';
import { api } from '../lib/api';
import { summarize } from '../lib/stats';
import { EXERCISES, unitLabel } from '../lib/exercises';
import { Avatar, Skeleton, StatTile, ErrorNotice, ProgressBar, Spinner } from './ui';
import PoseFigure from './PoseFigure';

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
        <div className="dark relative h-28 overflow-hidden bg-[#0d100d] sm:h-32">
          <div className="grid-bg absolute inset-0 opacity-30" aria-hidden />
          <div className="absolute -right-10 -top-20 h-60 w-60 rounded-full bg-accent/30 blur-3xl" aria-hidden />
          <PoseFigure exercise="lunges" className="absolute bottom-0 right-6 h-28 w-28 opacity-80 sm:h-32 sm:w-32" showFloor={false} />
        </div>
        <div className="relative flex flex-col gap-4 px-5 pb-6 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div className="-mt-10 flex items-end gap-4">
            <Avatar name={name} size="h-20 w-20 text-2xl" className="ring-4 ring-surface" />
            <div className="pb-1">
              {profile.loading && !profile.data ? (
                <Skeleton className="h-7 w-40" />
              ) : (
                <h1 className="text-2xl font-bold capitalize">{name}</h1>
              )}
              <p className="break-all text-sm text-muted">{currentUser.email}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {level && <span className="chip">{level}</span>}
            {joined && <span className="chip"><CalendarDays className="h-3.5 w-3.5" /> Joined {joined}</span>}
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="stagger mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {history.loading && history.data.length === 0 ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[124px] rounded-2xl" />)
        ) : (
          <>
            <StatTile label="Total points" value={stats.totalPoints.toLocaleString()} icon={Zap} />
            <StatTile label="Day streak" value={stats.streak} icon={Flame} tone="coral" />
            <StatTile label="Sets saved" value={stats.sets} icon={Repeat} tone="sky" />
            <StatTile label="Avg form" value={`${stats.avgAccuracy}%`} icon={Target} tone="ink" />
          </>
        )}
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

        <div className="space-y-6 lg:col-span-2">
          {/* Per-exercise breakdown */}
          <section className="card p-5 sm:p-6" aria-labelledby="best-title">
            <h2 id="best-title" className="mb-4 text-lg font-semibold">Personal bests</h2>
            <ul className="space-y-4">
              {EXERCISES.map((ex) => {
                const b = stats.byExercise[ex.id];
                const maxPoints = Math.max(1, ...Object.values(stats.byExercise).map((x) => x.points));
                return (
                  <li key={ex.id} className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-2">
                      <PoseFigure exercise={ex.id} className="h-8 w-8" showFloor={false} joints={false} still />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{ex.name}</span>
                        <span className="text-muted">{b ? `Best ${b.best} ${unitLabel(ex, b.best)}` : 'Not tried yet'}</span>
                      </div>
                      <ProgressBar value={b ? (b.points / maxPoints) * 100 : 0} className="mt-1.5 h-1.5" />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="card p-5 sm:p-6" aria-labelledby="account-title">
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
      </div>
    </main>
  );
}
