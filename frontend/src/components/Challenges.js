import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Users, CalendarDays, Check, Play, Trophy, Clock, Gift, Zap, Medal } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import useApiData from '../hooks/useApiData';
import { api } from '../lib/api';
import { EXERCISES, getExercise, themeOf, unitLabel, estimatePoints } from '../lib/exercises';
import { Modal, Segmented, Skeleton, EmptyState, ErrorNotice, ProgressBar, Avatar, Spinner } from './ui';
import PoseFigure from './PoseFigure';
import { Aurora, CountUp } from './fx';

const DAY = 86400000;
const isoDay = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };

// Challenge dates are whole days (stored as UTC midnight of the picked date).
const dayOf = (value) => { const d = new Date(value); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };

function statusOf(ch, now = Date.now()) {
  const start = dayOf(ch.startDate).getTime();
  const end = dayOf(ch.endDate).getTime() + DAY;
  if (now < start) return { key: 'upcoming', label: `Starts ${dayOf(ch.startDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` };
  if (now >= end) return { key: 'ended', label: 'Ended' };
  const days = Math.round((end - startOfDay(now)) / DAY) - 1;
  return { key: 'active', label: days <= 0 ? 'Ends today' : days === 1 ? 'Ends tomorrow' : `${days} days left` };
}

const blankForm = () => ({
  title: '',
  description: '',
  exerciseType: 'squat',
  targetReps: 30,
  startDate: isoDay(new Date()),
  endDate: isoDay(new Date(Date.now() + 7 * DAY)),
});

function CreateChallenge({ open, onClose, onCreated }) {
  const { currentUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(blankForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ex = getExercise(form.exerciseType);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.endDate < form.startDate) return setError('The end date must be on or after the start date.');
    setBusy(true);
    try {
      const created = await api(currentUser, 'post', '/challenges', { ...form, targetReps: Number(form.targetReps) });
      toast.success('Challenge created. You have joined it automatically.');
      setForm(blankForm());
      onCreated(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New challenge" labelledBy="new-challenge">
      <form onSubmit={submit} className="space-y-4">
        <fieldset>
          <legend className="label">Exercise</legend>
          <div className="grid grid-cols-4 gap-2">
            {EXERCISES.map((x) => (
              <label key={x.id} className={`flex cursor-pointer flex-col items-center rounded-xl border p-2 text-xs font-medium transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${form.exerciseType === x.id ? `${x.theme.border} ${x.theme.soft} ${x.theme.text} shadow-card` : 'border-line hover:bg-surface-2'}`}>
                <input type="radio" name="exerciseType" value={x.id} checked={form.exerciseType === x.id} onChange={set('exerciseType')} className="sr-only" />
                <PoseFigure exercise={x.id} className="h-10 w-10" showFloor={false} joints={form.exerciseType === x.id} jointClass={x.theme.joint} still />
                {x.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="ch-title" className="label">Title</label>
          <input id="ch-title" className="input" maxLength={80} required placeholder={`e.g. 7-day ${ex.name.toLowerCase()} sprint`} value={form.title} onChange={set('title')} />
        </div>
        <div>
          <label htmlFor="ch-desc" className="label">Description</label>
          <textarea id="ch-desc" className="input min-h-[80px] resize-y" maxLength={500} required placeholder="What's the goal? Any rules?" value={form.description} onChange={set('description')} />
        </div>
        <div>
          <label htmlFor="ch-target" className="label">Target ({ex.unit === 'seconds' ? 'seconds held in one set' : 'reps in one set'})</label>
          <input id="ch-target" type="number" inputMode="numeric" min={1} max={1000} required className="input" value={form.targetReps} onChange={set('targetReps')} />
          <p className="mt-1.5 text-xs text-muted">
            Finishers earn up to <span className={`font-semibold ${ex.theme.text}`}>{estimatePoints(ex, Number(form.targetReps) || 0, 100) + ex.completionBonus} pts</span>, including the +{ex.completionBonus} bonus.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ch-start" className="label">Starts</label>
            <input id="ch-start" type="date" required className="input" value={form.startDate} onChange={set('startDate')} />
          </div>
          <div>
            <label htmlFor="ch-end" className="label">Ends</label>
            <input id="ch-end" type="date" required min={form.startDate} className="input" value={form.endDate} onChange={set('endDate')} />
          </div>
        </div>
        {error && <p role="alert" className="rounded-xl bg-coral/10 px-3 py-2 text-sm text-ink">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? <Spinner /> : <Plus className="h-4 w-4" />} Create challenge
          </button>
        </div>
      </form>
    </Modal>
  );
}

function StatusChip({ status }) {
  const tone = { active: 'text-ink', upcoming: 'text-info', ended: 'text-muted' }[status.key];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-surface/85 px-2.5 py-1 text-[11px] font-semibold shadow-card backdrop-blur ${tone}`}>
      {status.key === 'active' ? (
        <span className="relative flex h-2 w-2" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
        </span>
      ) : (
        <Clock className="h-3 w-3" aria-hidden />
      )}
      {status.label}
    </span>
  );
}

const shortDate = (value) => dayOf(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

function ChallengeCard({ ch, uid, onJoin, joining }) {
  const navigate = useNavigate();
  const ex = getExercise(ch.exerciseType);
  const theme = themeOf(ch.exerciseType);
  const status = statusOf(ch);
  const me = ch.participants.find((p) => p.userId === uid);
  const finished = ch.participants.filter((p) => p.completed).length;
  const progress = me ? (me.completed ? 100 : Math.min(100, (me.completedReps / ch.targetReps) * 100)) : 0;
  const extra = ch.participants.length - 4;

  const start = () =>
    navigate('/exercise', {
      state: { exerciseType: ch.exerciseType, challengeId: ch._id, targetReps: ch.targetReps, challengeTitle: ch.title },
    });

  return (
    <article className="card group flex flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
      <div className={`relative h-36 overflow-hidden bg-gradient-to-br ${theme.wash}`}>
        <div className="grid-bg absolute inset-0 opacity-30" aria-hidden />
        <PoseFigure
          exercise={ch.exerciseType}
          className="absolute -bottom-3 right-1 h-36 w-36 transition duration-500 group-hover:scale-105"
          jointClass={theme.joint}
          still={status.key === 'ended'}
        />
        <div className="absolute left-4 top-4"><StatusChip status={status} /></div>
        <div className="absolute bottom-4 left-4">
          <p className={`text-[11px] font-bold uppercase tracking-wider ${theme.text}`}>{ex?.name || ch.exerciseType}</p>
          <p className="font-display text-4xl font-bold leading-none">
            {ch.targetReps}
            <span className="ml-1 text-sm font-semibold text-muted">{ex?.unit === 'seconds' ? 'sec' : 'reps'}</span>
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-lg font-semibold leading-snug">{ch.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm text-muted">{ch.description}</p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="flex items-center gap-1.5 text-muted">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {shortDate(ch.startDate)} – {shortDate(ch.endDate)}
          </span>
          {ex && (
            <span className={`flex items-center gap-1.5 font-semibold ${theme.text}`}>
              <Gift className="h-3.5 w-3.5" aria-hidden /> +{ex.completionBonus} bonus
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <div className="flex -space-x-2">
            {ch.participants.slice(0, 4).map((p) => (
              <Avatar key={p.userId} name={p.username || '?'} size="h-7 w-7 text-[10px]" className="ring-2 ring-surface" />
            ))}
            {extra > 0 && (
              <span className="grid h-7 w-7 place-items-center rounded-full bg-surface-2 text-[10px] font-semibold ring-2 ring-surface">+{extra}</span>
            )}
          </div>
          <span className="flex items-center gap-1 text-xs text-muted">
            <Users className="h-3.5 w-3.5" aria-hidden /> {ch.participants.length} joined · {finished} finished
          </span>
        </div>

        <div className="mt-auto pt-5">
          {me && !me.completed && (
            <div className="mb-3">
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-muted">Your best set</span>
                <span className="tabular font-semibold">{me.completedReps}/{ch.targetReps}</span>
              </div>
              <ProgressBar value={progress} tone={`bg-gradient-to-r ${theme.gradient}`} />
            </div>
          )}
          {me?.completed ? (
            <div className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold ${theme.soft} ${theme.text}`}>
              <Check className="h-4 w-4" /> Completed · +{me.points} pts
            </div>
          ) : status.key === 'ended' ? (
            <div className="rounded-xl bg-surface-2 py-2.5 text-center text-sm font-medium text-muted">Challenge ended</div>
          ) : me ? (
            <button onClick={start} disabled={status.key === 'upcoming'} className="btn-primary w-full">
              <Play className="h-4 w-4" /> {status.key === 'upcoming' ? 'Not started yet' : `Go for ${ch.targetReps} ${unitLabel(ex, ch.targetReps)}`}
            </button>
          ) : (
            <button onClick={() => onJoin(ch)} disabled={joining} className="btn-dark w-full">
              {joining ? <Spinner /> : <Plus className="h-4 w-4" />} Join challenge
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function ChallengesHero({ counts, onCreate }) {
  const items = [
    { label: 'Live now', value: counts.live, icon: Zap, tone: 'from-lime-300 to-emerald-500' },
    { label: 'Joined', value: counts.joined, icon: Users, tone: 'from-sky-300 to-blue-500' },
    { label: 'Completed', value: counts.completed, icon: Medal, tone: 'from-amber-300 to-orange-500' },
    { label: 'Points won', value: counts.points, icon: Trophy, tone: 'from-violet-300 to-fuchsia-500' },
  ];
  return (
    <section className="dark relative isolate mb-8 overflow-hidden rounded-[2rem] border border-white/10 bg-[#0b0e0b] p-6 text-ink shadow-lift sm:p-8">
      <Aurora tones={['bg-amber-400/20', 'bg-orange-500/15', 'bg-lime-400/20']} />
      <div className="grid-bg absolute inset-0 -z-10 opacity-[0.12]" aria-hidden />
      <div className="relative grid items-end gap-8 lg:grid-cols-[1fr_auto]">
        <div className="animate-fade-up">
          <p className="eyebrow mb-3 text-amber-300">Compete</p>
          <h1 className="text-3xl font-bold sm:text-5xl">
            <span className="bg-gradient-to-r from-amber-200 via-orange-300 to-rose-400 text-gradient">Challenges</span>
          </h1>
          <p className="mt-3 max-w-lg text-muted">
            Set a target, invite your friends to join, and finish it in one set to earn a completion bonus.
          </p>
          <button className="btn-primary btn-lg mt-6" onClick={onCreate}>
            <Plus className="h-4 w-4" /> New challenge
          </button>
        </div>
        <ul className="grid animate-fade-up grid-cols-2 gap-3 [animation-delay:120ms] sm:grid-cols-4 lg:grid-cols-2">
          {items.map(({ label, value, icon: Icon, tone }) => (
            <li key={label} className="glass flex items-center gap-3 rounded-2xl p-3.5 pr-5 shadow-inner-line">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-lift ${tone}`}>
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <p className="leading-none">
                <span className="block font-display text-2xl font-bold"><CountUp value={value} /></span>
                <span className="mt-1 block text-xs text-muted">{label}</span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Challenges() {
  const { currentUser } = useAuth();
  const toast = useToast();
  const { data, error, loading, reload, setData } = useApiData('/challenges', []);
  const [tab, setTab] = useState('open');
  const [creating, setCreating] = useState(false);
  const [joiningId, setJoiningId] = useState(null);
  const uid = currentUser?.uid;

  const groups = useMemo(() => {
    const list = data || [];
    const mine = (c) => c.participants.some((p) => p.userId === uid);
    const done = (c) => c.participants.some((p) => p.userId === uid && p.completed);
    return {
      open: list.filter((c) => statusOf(c).key !== 'ended' && !done(c)),
      joined: list.filter((c) => mine(c) && !done(c) && statusOf(c).key !== 'ended'),
      completed: list.filter(done),
      ended: list.filter((c) => statusOf(c).key === 'ended' && !done(c)),
    };
  }, [data, uid]);

  const join = async (ch) => {
    setJoiningId(ch._id);
    try {
      const updated = await api(currentUser, 'post', `/challenges/${ch._id}/join`);
      setData((data || []).map((c) => (c._id === updated._id ? updated : c)));
      toast.success(`You joined "${ch.title}". Good luck!`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setJoiningId(null);
    }
  };

  const counts = {
    live: (data || []).filter((c) => statusOf(c).key === 'active').length,
    joined: groups.joined.length,
    completed: groups.completed.length,
    points: groups.completed.reduce((sum, c) => sum + (c.participants.find((p) => p.userId === uid)?.points || 0), 0),
  };

  const tabs = [
    { value: 'open', label: 'Open', count: groups.open.length },
    { value: 'joined', label: 'Joined', count: groups.joined.length },
    { value: 'completed', label: 'Completed', count: groups.completed.length },
    { value: 'ended', label: 'Ended', count: groups.ended.length },
  ];
  const shown = groups[tab];

  return (
    <main className="container-app pb-28 pt-24 md:pb-16">
      <ChallengesHero counts={counts} onCreate={() => setCreating(true)} />

      <div className="mb-6 overflow-x-auto">
        <Segmented options={tabs} value={tab} onChange={setTab} label="Filter challenges" />
      </div>

      {error && <ErrorNotice message={error} onRetry={reload} />}

      {loading && (data || []).length === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-[26rem] rounded-2xl" />)}
        </div>
      ) : shown.length === 0 && !error ? (
        <EmptyState
          icon={Trophy}
          title={{ open: 'No open challenges', joined: "You haven't joined any challenges", completed: 'No completed challenges yet', ended: 'No ended challenges' }[tab]}
          action={tab !== 'ended' && <button className="btn-primary" onClick={() => (tab === 'joined' ? setTab('open') : setCreating(true))}>{tab === 'joined' ? 'See open challenges' : 'Create the first one'}</button>}
        >
          {tab === 'completed' ? 'Finish a joined challenge in one set and it lands here.' : 'Challenges are a fun way to keep each other going.'}
        </EmptyState>
      ) : (
        <div className="stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((ch) => (
            <ChallengeCard key={ch._id} ch={ch} uid={uid} onJoin={join} joining={joiningId === ch._id} />
          ))}
        </div>
      )}

      <CreateChallenge
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(created) => {
          setCreating(false);
          setData([created, ...(data || [])]);
          setTab('open');
        }}
      />
    </main>
  );
}
