import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Users, CalendarDays, Target, Check, Play, Trophy, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import useApiData from '../hooks/useApiData';
import { api } from '../lib/api';
import { EXERCISES, getExercise, unitLabel } from '../lib/exercises';
import { PageHeader, Modal, Segmented, Skeleton, EmptyState, ErrorNotice, ProgressBar, Avatar, Spinner } from './ui';
import PoseFigure from './PoseFigure';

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
              <label key={x.id} className={`flex cursor-pointer flex-col items-center rounded-xl border p-2 text-xs font-medium transition ${form.exerciseType === x.id ? 'border-accent-text bg-accent/15' : 'border-line hover:bg-surface-2'}`}>
                <input type="radio" name="exerciseType" value={x.id} checked={form.exerciseType === x.id} onChange={set('exerciseType')} className="sr-only" />
                <PoseFigure exercise={x.id} className="h-10 w-10" showFloor={false} joints={false} still />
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

function ChallengeCard({ ch, uid, onJoin, joining }) {
  const navigate = useNavigate();
  const ex = getExercise(ch.exerciseType);
  const status = statusOf(ch);
  const me = ch.participants.find((p) => p.userId === uid);
  const finished = ch.participants.filter((p) => p.completed).length;
  const progress = me ? (me.completed ? 100 : Math.min(100, (me.completedReps / ch.targetReps) * 100)) : 0;

  const start = () =>
    navigate('/exercise', {
      state: { exerciseType: ch.exerciseType, challengeId: ch._id, targetReps: ch.targetReps, challengeTitle: ch.title },
    });

  const badge = {
    active: 'bg-accent/15 text-accent-text',
    upcoming: 'bg-sky/10 text-sky',
    ended: 'bg-surface-2 text-muted',
  }[status.key];

  return (
    <article className="card flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-surface-2">
          <PoseFigure exercise={ch.exerciseType} className="h-12 w-12" showFloor={false} joints={false} still />
        </span>
        <div className="min-w-0 flex-1">
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge}`}>
            <Clock className="h-3 w-3" /> {status.label}
          </span>
          <h3 className="mt-1.5 line-clamp-2 text-lg font-semibold leading-snug">{ch.title}</h3>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-muted">{ch.description}</p>

      <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl bg-surface-2 px-2 py-2">
          <dt className="sr-only">Target</dt>
          <Target className="mx-auto mb-1 h-4 w-4 text-muted" />
          <dd className="font-semibold">{ch.targetReps} {ex?.unit === 'seconds' ? 'sec' : 'reps'}</dd>
        </div>
        <div className="rounded-xl bg-surface-2 px-2 py-2">
          <dt className="sr-only">Participants</dt>
          <Users className="mx-auto mb-1 h-4 w-4 text-muted" />
          <dd className="font-semibold">{ch.participants.length} joined</dd>
        </div>
        <div className="rounded-xl bg-surface-2 px-2 py-2">
          <dt className="sr-only">Ends</dt>
          <CalendarDays className="mx-auto mb-1 h-4 w-4 text-muted" />
          <dd className="font-semibold">{dayOf(ch.endDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center gap-2">
        <div className="flex -space-x-2">
          {ch.participants.slice(0, 4).map((p) => (
            <Avatar key={p.userId} name={p.username || '?'} size="h-6 w-6 text-[10px]" className="ring-2 ring-surface" />
          ))}
        </div>
        <span className="text-xs text-muted">{finished} finished</span>
      </div>

      <div className="mt-auto pt-5">
        {me && (
          <div className="mb-3">
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-muted">Your progress</span>
              <span className="font-semibold">{me.completed ? `Done · +${me.points} pts` : `${me.completedReps}/${ch.targetReps}`}</span>
            </div>
            <ProgressBar value={progress} />
          </div>
        )}
        {me?.completed ? (
          <div className="flex items-center justify-center gap-2 rounded-xl bg-accent/15 py-2.5 text-sm font-semibold text-accent-text">
            <Check className="h-4 w-4" /> Completed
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
    </article>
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

  const tabs = [
    { value: 'open', label: 'Open', count: groups.open.length },
    { value: 'joined', label: 'Joined', count: groups.joined.length },
    { value: 'completed', label: 'Completed', count: groups.completed.length },
    { value: 'ended', label: 'Ended', count: groups.ended.length },
  ];
  const shown = groups[tab];

  return (
    <main className="container-app pb-28 pt-24 md:pb-16">
      <PageHeader
        eyebrow="Compete"
        title="Challenges"
        subtitle="Set a target, invite your friends to join, and finish it in one set to earn a completion bonus."
        action={
          <button className="btn-primary btn-lg" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> New challenge
          </button>
        }
      />

      <div className="mb-6 overflow-x-auto">
        <Segmented options={tabs} value={tab} onChange={setTab} label="Filter challenges" />
      </div>

      {error && <ErrorNotice message={error} onRetry={reload} />}

      {loading && (data || []).length === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-80 rounded-2xl" />)}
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
