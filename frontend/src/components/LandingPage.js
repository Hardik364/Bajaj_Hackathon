import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Flame, Sparkles, Github, Zap, Target, Cpu, EyeOff, Smartphone } from 'lucide-react';
import PoseFigure from './PoseFigure';
import { Aurora, Marquee, FloatChip, ProgressRing } from './fx';
import { Medal } from './Achievements';
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion';
import { EXERCISES } from '../lib/exercises';

const CYCLE_MS = 2400;
const TARGET = 12;

// A mock of the live workout screen: the figure squats, the counter ticks.
function HeroDemo() {
  const reduced = usePrefersReducedMotion();
  const [reps, setReps] = useState(7);
  useEffect(() => {
    if (reduced) return undefined;
    const t = setInterval(() => setReps((r) => (r >= TARGET ? 1 : r + 1)), CYCLE_MS);
    return () => clearInterval(t);
  }, [reduced]);

  return (
    <div className="relative mx-auto w-full max-w-md px-4 py-6 sm:px-6">
      <FloatChip icon={Zap} label="Clean rep" value="+10 pts" className="-left-1 top-0 sm:-left-6" />
      <FloatChip icon={Target} label="Form" value="94%" tone="text-sky-300" className="-right-1 top-[38%] sm:-right-8" delay="-2s" />
      <FloatChip icon={Flame} label="Streak" value="5 days" tone="text-orange-300" className="-bottom-1 left-2 hidden sm:flex sm:-left-4" delay="-4s" />

      <div className="absolute inset-8 rounded-[2.5rem] bg-accent/30 blur-3xl" aria-hidden />
      <div className="dark relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#0d100d] p-4 text-ink shadow-lift">
        <div className="grid-bg absolute inset-0 opacity-20" aria-hidden />
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-lime-400/20 blur-3xl" aria-hidden />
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
        <div className="relative flex justify-center py-1">
          <PoseFigure exercise="squat" className="h-60 w-60" duration={CYCLE_MS / 1000} />
          <span className="absolute right-8 top-24 rounded-lg bg-accent px-2 py-1 font-display text-xs font-bold text-accent-ink shadow-glow">92°</span>
        </div>
        <div className="relative flex items-center gap-4 rounded-2xl bg-white/5 p-3 shadow-inner-line backdrop-blur">
          <ProgressRing value={(reps / TARGET) * 100} size={84} stroke={8} colors={['#ecfccb', '#84cc16']} track="stroke-white/10" label="Reps toward target">
            <div>
              <p key={reps} className="tabular animate-pop font-display text-2xl font-bold leading-none text-accent">{reps}</p>
              <p className="text-[10px] text-muted">/ {TARGET}</p>
            </div>
          </ProgressRing>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-muted">Form</span>
              <span className="font-semibold">94%</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10">
              <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-lime-300 to-emerald-400" />
            </div>
            <p className="truncate text-xs text-muted">Good depth! Drive up</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  {
    title: 'Prop up your phone or laptop',
    body: 'No wearables, no equipment. FlexItOut uses the camera you already have.',
    art: (
      <div className="relative mx-auto grid h-36 w-[5.5rem] place-items-center rounded-[1.4rem] border-[5px] border-ink/85 bg-surface-2 shadow-lift">
        <span className="absolute top-1.5 h-1.5 w-1.5 rounded-full bg-ink/60" aria-hidden />
        <PoseFigure exercise="squat" className="h-20 w-20" still showFloor={false} />
      </div>
    ),
  },
  {
    title: 'Move. We watch your joints',
    body: 'A pose model tracks 17 points on your body and measures the angles that matter for each exercise.',
    art: (
      <div className="relative mx-auto h-36 w-36">
        <PoseFigure exercise="lunges" className="h-36 w-36" jointClass="fill-sky-400" />
        <span className="absolute right-0 top-10 rounded-lg bg-sky-400 px-2 py-0.5 font-display text-xs font-bold text-sky-950">88°</span>
      </div>
    ),
  },
  {
    title: 'Clean reps become points',
    body: 'Deeper, steadier reps earn more. Build streaks, unlock badges and climb the leaderboard.',
    art: (
      <div className="grid h-36 place-items-center">
        <ProgressRing value={72} size={124} stroke={11} colors={['#fde68a', '#f97316']} label="Example level progress">
          <div>
            <p className="font-display text-2xl font-bold">+120</p>
            <p className="text-[11px] text-muted">points</p>
          </div>
        </ProgressRing>
      </div>
    ),
  },
];

// Fixed pattern so the decorative heatmap never changes between renders.
const HEAT = Array.from({ length: 84 }, (_, i) => [0, 2, 1, 3, 0, 4, 2, 1, 0, 3, 4, 2][(i * 7 + (i % 5) * 3) % 12]);
const HEAT_CLASS = ['bg-surface-2', 'bg-accent/30', 'bg-accent/55', 'bg-accent/80', 'bg-accent'];
const DEMO_BADGES = ['first-set', 'on-a-roll', 'clean-form', 'challenger', 'iron-core'].map((id) => ({ id, earned: true }));

export default function LandingPage() {
  return (
    <main className="overflow-hidden">
      {/* Hero */}
      <section className="relative isolate pt-28 sm:pt-32">
        <Aurora
          className="-z-10"
          tones={['bg-lime-300/50 dark:bg-lime-400/20', 'bg-sky-300/40 dark:bg-sky-500/15', 'bg-violet-300/40 dark:bg-violet-500/20']}
        />
        <div className="grid-bg absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top,black_25%,transparent_70%)]" aria-hidden />
        <div className="container-app grid items-center gap-12 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pb-28">
          <div className="stagger">
            <span className="chip border-accent/40 bg-surface/70 text-accent-text backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> Real-time AI form coach
            </span>
            <h1 className="mt-6 text-5xl font-bold leading-[1.02] sm:text-6xl lg:text-7xl">
              Your camera is now a{' '}
              <span className="bg-gradient-to-r from-lime-500 via-emerald-500 to-sky-500 text-gradient dark:from-lime-300 dark:via-emerald-300 dark:to-sky-300">
                personal trainer.
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-muted">
              FlexItOut counts every clean rep, tells you how to fix your form while you move, and turns your workouts into points, streaks and challenges.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/signup" className="btn-primary btn-lg group">
                Start training free <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link to="/login" className="btn-secondary btn-lg bg-surface/70 backdrop-blur">I have an account</Link>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-6">
              {[
                ['17', 'body points tracked'],
                ['4', 'exercises with form cues'],
                ['0 MB', 'of video uploaded'],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="font-display text-2xl font-bold sm:text-3xl">{n}</dd>
                  <dd className="text-xs text-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="animate-fade-up [animation-delay:200ms]">
            <HeroDemo />
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="relative left-1/2 w-[110vw] -translate-x-1/2 -rotate-[1.5deg] bg-ink py-5 text-bg shadow-lift">
        <Marquee items={['Squats', 'Push-ups', 'Lunges', 'Plank', 'Real-time form cues', 'Auto rep counting', 'Streaks & badges', 'Challenges']} />
      </div>

      {/* Exercises */}
      <section className="py-24">
        <div className="container-app">
          <p className="eyebrow">Four moves, tracked joint by joint</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold sm:text-5xl">Pick a move. FlexItOut knows what good form looks like.</h2>
          <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {EXERCISES.map((ex, i) => (
              <article key={ex.id} className="card group overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                <div className={`relative grid place-items-center overflow-hidden bg-gradient-to-br py-5 sm:py-7 ${ex.theme.wash}`}>
                  <div className="grid-bg absolute inset-0 opacity-40" aria-hidden />
                  <PoseFigure exercise={ex.id} className="relative h-24 w-24 transition duration-500 group-hover:scale-110 sm:h-36 sm:w-36" duration={2.2 + i * 0.2} jointClass={ex.theme.joint} />
                  <span className={`absolute right-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-card sm:text-[11px] ${ex.theme.solid}`}>
                    {ex.pointsPerRep} pts/{ex.unit === 'seconds' ? 'sec' : 'rep'}
                  </span>
                </div>
                <div className="p-4 sm:p-5">
                  <h3 className="text-lg font-semibold sm:text-xl">{ex.name}</h3>
                  <div className="mt-2 hidden flex-wrap gap-1.5 sm:flex">
                    {ex.muscles.map((m) => <span key={m} className="chip">{m}</span>)}
                  </div>
                  <p className="text-xs text-muted sm:hidden">{ex.short}</p>
                  <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                    Difficulty
                    <span className="flex gap-1" aria-label={`${ex.difficulty} of 3`}>
                      {[1, 2, 3].map((d) => (
                        <span key={d} className={`h-1.5 w-4 rounded-full ${d <= ex.difficulty ? ex.theme.solid.split(' ')[0] : 'bg-surface-2'}`} />
                      ))}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-line bg-surface py-24">
        <div className="container-app">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-3 text-3xl font-bold sm:text-5xl">Three steps, zero setup.</h2>
          <ol className="mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ title, body, art }, i) => (
              <li key={title} className="card relative bg-bg p-6">
                <span className="absolute left-5 top-4 bg-gradient-to-br from-lime-500 to-emerald-600 font-display text-5xl font-bold text-gradient dark:from-lime-300 dark:to-emerald-400">
                  {i + 1}
                </span>
                <div className="pb-2 pt-6">{art}</div>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-muted">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Bento */}
      <section className="py-24">
        <div className="container-app">
          <p className="eyebrow">Built to keep you coming back</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold sm:text-5xl">Motivation, designed in.</h2>
          <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="dark relative isolate overflow-hidden rounded-3xl border border-white/10 bg-[#0b0e0b] p-8 text-ink shadow-lift lg:col-span-2">
              <Aurora tones={['bg-lime-400/25', 'bg-emerald-500/15', 'bg-sky-500/15']} />
              <ShieldCheck className="relative h-9 w-9 text-accent" />
              <h3 className="relative mt-6 text-2xl font-bold sm:text-3xl">Private by design</h3>
              <p className="relative mt-2 max-w-lg text-muted">
                Pose detection runs inside your browser with TensorFlow.js. Nothing is recorded or uploaded; only your rep count, form score and points are saved.
              </p>
              <ul className="relative mt-8 grid gap-3 sm:grid-cols-3">
                {[
                  [Cpu, 'Runs on your device'],
                  [EyeOff, 'No video stored'],
                  [Smartphone, 'Works on phone or laptop'],
                ].map(([Icon, text]) => (
                  <li key={text} className="flex items-center gap-2.5 rounded-xl glass px-3 py-2.5 text-sm">
                    <Icon className="h-4 w-4 text-accent" /> {text}
                  </li>
                ))}
              </ul>
            </div>

            <div className="card flex flex-col items-center justify-center p-8 text-center">
              <ProgressRing value={64} size={150} stroke={13} colors={['#ddd6fe', '#7c3aed']} label="Example level progress">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-muted">Level</p>
                  <p className="font-display text-4xl font-bold">4</p>
                  <p className="text-xs font-semibold text-violet-600 dark:text-violet-300">Contender</p>
                </div>
              </ProgressRing>
              <h3 className="mt-6 text-xl font-bold">Level up as you train</h3>
              <p className="mt-1 text-sm text-muted">Every point counts toward your next level.</p>
            </div>

            <div className="card p-8">
              <h3 className="text-xl font-bold">See your consistency</h3>
              <p className="mt-1 text-sm text-muted">A calendar of every day you showed up.</p>
              <div className="mt-6 grid grid-flow-col grid-rows-7 gap-1" aria-hidden>
                {HEAT.map((lvl, i) => (
                  <span key={i} className={`aspect-square rounded-[4px] ${HEAT_CLASS[lvl]}`} />
                ))}
              </div>
            </div>

            <div className="card relative overflow-hidden p-8 lg:col-span-2">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-amber-300/30 blur-3xl" aria-hidden />
              <h3 className="relative text-xl font-bold">Badges worth chasing</h3>
              <p className="relative mt-1 text-sm text-muted">First set, 7-day streaks, 60-second planks, 1,000 points and more.</p>
              <div className="relative mt-6 flex flex-wrap gap-4">
                {DEMO_BADGES.map((b) => (
                  <Medal key={b.id} badge={b} size="h-16 w-16" />
                ))}
              </div>
              <div className="relative mt-6 flex items-center gap-4 rounded-2xl border border-line bg-surface-2/60 p-4">
                <Medal badge={{ id: 'unstoppable', earned: false }} size="h-12 w-12" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold">Next up: Unstoppable</span>
                    <span className="tabular text-xs text-muted">6 / 7 days</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface">
                    <div className="h-full w-[86%] rounded-full bg-gradient-to-r from-violet-300 to-fuchsia-500" />
                  </div>
                  <p className="mt-1.5 text-xs text-muted">Train one more day in a row to unlock it.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-24">
        <div className="container-app">
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-accent px-8 py-14 text-accent-ink sm:px-16">
            <div className="absolute inset-0 -z-10 opacity-25 [background-image:radial-gradient(rgb(20_32_4)_1px,transparent_1px)] [background-size:18px_18px]" aria-hidden />
            <div className="absolute -bottom-24 -right-10 -z-10 h-72 w-72 rounded-full bg-emerald-400/60 blur-3xl" aria-hidden />
            <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
              <div>
                <h2 className="text-3xl font-bold sm:text-5xl">Your first set is 60 seconds away.</h2>
                <p className="mt-4 max-w-md text-accent-ink/75">Create a free account, allow the camera, and start moving.</p>
                <Link to="/signup" className="btn-dark btn-lg mt-8">
                  Create free account <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="hidden rounded-3xl bg-white/30 p-4 backdrop-blur md:block" style={{ '--ink': '17 20 15' }}>
                <PoseFigure exercise="lunges" className="h-48 w-48" jointClass="fill-white" />
              </div>
            </div>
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
