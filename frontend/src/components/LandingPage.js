import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, ShieldCheck, Gauge, Trophy, Flame, Sparkles, Github } from 'lucide-react';
import PoseFigure from './PoseFigure';
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion';
import { EXERCISES } from '../lib/exercises';

const CYCLE_MS = 2400;

// A mock of the live workout screen: the figure squats, the counter ticks.
function HeroDemo() {
  const reduced = usePrefersReducedMotion();
  const [reps, setReps] = useState(7);
  useEffect(() => {
    if (reduced) return undefined;
    const t = setInterval(() => setReps((r) => (r >= 12 ? 1 : r + 1)), CYCLE_MS);
    return () => clearInterval(t);
  }, [reduced]);

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-accent/25 blur-3xl" aria-hidden />
      <div className="dark relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#0d100d] p-4 text-ink shadow-lift">
        <div className="grid-bg absolute inset-0 opacity-20" aria-hidden />
        <div className="relative flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 font-medium">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            Tracking · Squats
          </span>
          <span className="tabular rounded-full bg-white/10 px-3 py-1.5 font-medium text-muted">00:{String(18 + reps * 2).padStart(2, '0')}</span>
        </div>
        <div className="relative flex justify-center py-2">
          <PoseFigure exercise="squat" className="h-64 w-64" duration={CYCLE_MS / 1000} />
          <span className="absolute right-6 top-24 rounded-lg bg-accent px-2 py-1 font-display text-xs font-bold text-accent-ink shadow-glow">92°</span>
        </div>
        <div className="relative grid grid-cols-[auto_1fr] items-end gap-4 rounded-2xl bg-white/5 p-4 backdrop-blur">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-muted">Reps</p>
            <p key={reps} className="tabular animate-pop font-display text-5xl font-bold leading-none text-accent">{reps}</p>
          </div>
          <div className="space-y-2 pb-1">
            <div className="flex justify-between text-xs">
              <span className="text-muted">Form</span>
              <span className="font-semibold">94%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10"><div className="h-full w-[94%] rounded-full bg-accent" /></div>
            <p className="text-xs text-muted">Good depth! Drive up</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  { icon: Camera, title: 'Prop up your phone or laptop', body: 'No wearables, no equipment. FlexItOut uses the camera you already have.' },
  { icon: Gauge, title: 'Move. We watch your joints', body: 'A pose model tracks 17 points on your body and measures the angles that matter for each exercise.' },
  { icon: Trophy, title: 'Clean reps become points', body: 'Deeper, steadier reps earn more. Build streaks, join challenges and climb the leaderboard.' },
];

export default function LandingPage() {
  return (
    <main className="overflow-hidden">
      {/* Hero */}
      <section className="relative pt-28 sm:pt-32">
        <div className="grid-bg absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" aria-hidden />
        <div className="container-app relative grid items-center gap-14 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pb-28">
          <div className="stagger">
            <span className="chip border-accent/40 bg-accent/10 text-accent-text">
              <Sparkles className="h-3.5 w-3.5" /> Real-time AI form coach
            </span>
            <h1 className="isolate mt-6 text-5xl font-bold leading-[1.02] sm:text-6xl lg:text-7xl">
              Your camera is now a <span className="relative whitespace-nowrap">personal<span className="absolute -bottom-1 left-0 h-3 w-full -rotate-1 rounded bg-accent/60 -z-10" aria-hidden /></span> trainer.
            </h1>
            <p className="mt-6 max-w-lg text-lg text-muted">
              FlexItOut counts every clean rep, tells you how to fix your form while you move, and turns your workouts into points, streaks and challenges.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/signup" className="btn-primary btn-lg group">
                Start training free <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link to="/login" className="btn-secondary btn-lg">I have an account</Link>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-muted">
              <ShieldCheck className="h-4 w-4 text-accent-text" /> Your video never leaves your device.
            </p>
          </div>
          <div className="animate-fade-up [animation-delay:200ms]">
            <HeroDemo />
          </div>
        </div>
      </section>

      {/* Exercises */}
      <section className="border-y border-line bg-surface py-20">
        <div className="container-app">
          <p className="eyebrow">Four moves, tracked joint by joint</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold sm:text-4xl">Pick a move. FlexItOut knows what good form looks like.</h2>
          <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {EXERCISES.map((ex, i) => (
              <div key={ex.id} className="card group overflow-hidden bg-bg p-3 transition sm:p-5 hover:-translate-y-1 hover:shadow-lift">
                <div className="grid place-items-center rounded-xl bg-surface-2 py-3">
                  <PoseFigure exercise={ex.id} className="h-24 w-24 sm:h-32 sm:w-32" duration={2.2 + i * 0.2} />
                </div>
                <h3 className="mt-4 text-lg font-semibold">{ex.name}</h3>
                <p className="text-sm text-muted">{ex.short}</p>
                <p className="mt-3 text-xs font-medium text-accent-text">
                  {ex.pointsPerRep} pts per {ex.unit === 'seconds' ? 'second' : 'rep'}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20">
        <div className="container-app">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Three steps, zero setup.</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <li key={title} className="card relative p-6">
                <span className="absolute right-5 top-4 font-display text-6xl font-bold text-surface-2" aria-hidden>{i + 1}</span>
                <span className="relative grid h-11 w-11 place-items-center rounded-xl bg-ink text-bg"><Icon className="h-5 w-5" /></span>
                <h3 className="relative mt-5 text-lg font-semibold">{title}</h3>
                <p className="relative mt-2 text-sm text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Privacy + motivation */}
      <section className="pb-20">
        <div className="container-app grid gap-4 lg:grid-cols-2">
          <div className="card flex flex-col justify-between gap-6 p-8">
            <ShieldCheck className="h-8 w-8 text-accent-text" />
            <div>
              <h3 className="text-2xl font-bold">Private by design</h3>
              <p className="mt-2 text-muted">
                Pose detection runs inside your browser. Nothing is recorded or uploaded; only your rep count, form score and points are saved to your account.
              </p>
            </div>
          </div>
          <div className="dark card relative flex flex-col justify-between gap-6 overflow-hidden border-white/10 bg-[#0d100d] p-8 text-ink">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/25 blur-3xl" aria-hidden />
            <Flame className="relative h-8 w-8 text-accent" />
            <div className="relative">
              <h3 className="text-2xl font-bold">Built to keep you coming back</h3>
              <p className="mt-2 text-muted">
                Daily streaks, a weekly activity chart, a global leaderboard and challenges anyone can create and join.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-24">
        <div className="container-app">
          <div className="relative overflow-hidden rounded-[2rem] bg-accent px-8 py-14 text-center text-accent-ink sm:px-16">
            <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(rgb(20_32_4)_1px,transparent_1px)] [background-size:18px_18px]" aria-hidden />
            <h2 className="relative text-3xl font-bold sm:text-5xl">Your first set is 60 seconds away.</h2>
            <p className="relative mx-auto mt-4 max-w-md text-accent-ink/75">Create a free account, allow the camera, and start moving.</p>
            <Link to="/signup" className="btn-dark btn-lg relative mt-8">
              Create free account <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line py-8">
        <div className="container-app flex flex-col items-center justify-between gap-3 text-sm text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} FlexItOut</p>
          <a href="https://github.com/Hardik364/Bajaj_Hackathon" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-ink">
            <Github className="h-4 w-4" /> Source on GitHub
          </a>
        </div>
      </footer>
    </main>
  );
}
