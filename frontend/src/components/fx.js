import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Asterisk } from 'lucide-react';
import usePrefersReducedMotion from '../hooks/usePrefersReducedMotion';

// Slowly drifting colour blobs behind hero areas.
export function Aurora({ className = '', tones = ['bg-lime-400/40', 'bg-sky-400/30', 'bg-violet-500/30'] }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div className={`absolute -left-[15%] -top-[25%] h-[70%] w-[55%] animate-aurora rounded-full blur-3xl will-change-transform ${tones[0]}`} />
      <div className={`absolute -right-[10%] top-[5%] h-[60%] w-[45%] animate-aurora rounded-full blur-3xl will-change-transform [animation-delay:-6s] ${tones[1]}`} />
      <div className={`absolute -bottom-[30%] left-[30%] h-[65%] w-[50%] animate-aurora rounded-full blur-3xl will-change-transform [animation-delay:-12s] ${tones[2]}`} />
    </div>
  );
}

// Endless scrolling band of words.
export function Marquee({ items, className = '' }) {
  const row = (hidden) => (
    <ul aria-hidden={hidden} className="flex shrink-0 animate-marquee items-center gap-10 pr-10">
      {items.map((item) => (
        <li key={item} className="flex items-center gap-10 whitespace-nowrap font-display text-2xl font-bold uppercase tracking-tight sm:text-3xl">
          {item}
          <Asterisk className="h-6 w-6 text-accent" aria-hidden />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={`flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)] ${className}`}>
      {row(false)}
      {row(true)}
    </div>
  );
}

// Small glassy stat chip that bobs gently; used around hero visuals.
export function FloatChip({ icon: Icon, label, value, className = '', delay = '0s', tone = 'text-accent' }) {
  return (
    <div
      className={`absolute z-10 flex animate-float items-center gap-2.5 rounded-2xl border border-white/10 bg-[#0d100d]/80 px-3.5 py-2.5 text-white shadow-lift backdrop-blur-xl ${className}`}
      style={{ animationDelay: delay }}
    >
      {Icon && (
        <span className={`grid h-8 w-8 place-items-center rounded-xl bg-white/10 ${tone}`}>
          <Icon className="h-4 w-4" aria-hidden />
        </span>
      )}
      <span className="leading-tight">
        <span className="block text-[10px] uppercase tracking-wider text-white/60">{label}</span>
        <span className="font-display text-sm font-bold">{value}</span>
      </span>
    </div>
  );
}

const CONFETTI_COLOURS = ['#bef264', '#a3e635', '#38bdf8', '#fb923c', '#a78bfa', '#f472b6', '#facc15'];

// One-shot confetti burst (skipped for reduced motion).
export function Confetti({ count = 60 }) {
  const reduced = usePrefersReducedMotion();
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.4,
        duration: 1.8 + Math.random() * 1.4,
        size: 6 + Math.random() * 7,
        drift: (Math.random() - 0.5) * 220,
        spin: 360 + Math.random() * 720,
        colour: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
        round: i % 3 === 0,
      })),
    [count]
  );
  if (reduced) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[65] overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className={`absolute top-0 block animate-confetti ${p.round ? 'rounded-full' : 'rounded-[2px]'}`}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.round ? p.size : p.size * 0.45,
            background: p.colour,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            '--drift': `${p.drift}px`,
            '--spin': `${p.spin}deg`,
          }}
        />
      ))}
    </div>
  );
}

// Circular progress with an optional gradient stroke; children sit in the middle.
export function ProgressRing({ value = 0, size = 120, stroke = 10, colors = ['#d9f99d', '#65a30d'], track = 'stroke-surface-2', className = '', children, label }) {
  const id = useId().replace(/:/g, '');
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value || 0));
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(pct));
    return () => cancelAnimationFrame(raf);
  }, [pct]);
  return (
    <div
      className={`relative inline-grid shrink-0 place-items-center ${className}`}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={`ring-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={colors[0]} />
            <stop offset="100%" stopColor={colors[1]} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={track} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          stroke={`url(#ring-${id})`}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - shown / 100)}
          style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

// Number that counts up to `value` (instant for reduced motion).
export function CountUp({ value = 0, duration = 900, suffix = '', className = '' }) {
  const reduced = usePrefersReducedMotion();
  const [n, setN] = useState(reduced ? value : 0);
  const from = useRef(0);
  useEffect(() => {
    if (reduced) {
      setN(value);
      return undefined;
    }
    const start = performance.now();
    const a = from.current;
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(a + (value - a) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, reduced]);
  return (
    <span className={`tabular ${className}`}>
      {n.toLocaleString()}
      {suffix}
    </span>
  );
}
