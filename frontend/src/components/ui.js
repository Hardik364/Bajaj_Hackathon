import React, { useEffect, useRef } from 'react';
import { X, Loader2 } from 'lucide-react';

export function Logo({ className = 'h-8 w-8' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" className="fill-ink" />
      <path
        d="M12 36h9l5-14 9 26 6-17 3 5h8"
        fill="none"
        className="stroke-accent"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2">
      <Logo className="h-8 w-8" />
      <span className="font-display text-lg font-bold tracking-tight text-ink">
        FlexIt<span className="text-accent-text">Out</span>
      </span>
    </span>
  );
}

export function Spinner({ className = 'h-4 w-4' }) {
  return <Loader2 className={`${className} animate-spin`} aria-hidden />;
}

export function Skeleton({ className = 'h-4 w-full' }) {
  return <div className={`skeleton ${className}`} aria-hidden />;
}

export function PageHeader({ eyebrow, title, subtitle, action }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="animate-fade-up">
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-xl text-muted">{subtitle}</p>}
      </div>
      {action && <div className="animate-fade-up">{action}</div>}
    </div>
  );
}

const TILE_TONES = {
  accent: { chip: 'from-lime-300 to-lime-500 text-lime-950', glow: 'bg-lime-400/25' },
  coral: { chip: 'from-amber-300 to-orange-500 text-white', glow: 'bg-orange-400/25' },
  info: { chip: 'from-sky-300 to-blue-500 text-white', glow: 'bg-sky-400/25' },
  violet: { chip: 'from-violet-300 to-fuchsia-500 text-white', glow: 'bg-violet-400/25' },
};

export function StatTile({ label, value, hint, icon: Icon, tone = 'accent' }) {
  const t = TILE_TONES[tone] || TILE_TONES.accent;
  return (
    <div className="card group relative overflow-hidden p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className={`absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl transition duration-500 group-hover:scale-125 ${t.glow}`} aria-hidden />
      <div className="relative flex items-center justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        {Icon && (
          <span className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br shadow-card ${t.chip}`}>
            <Icon className="h-[18px] w-[18px]" aria-hidden />
          </span>
        )}
      </div>
      <p className="tabular relative mt-3 font-display text-3xl font-bold">{value}</p>
      {hint && <p className="relative mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-12 text-center">
      {Icon && (
        <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-accent/15 text-accent-text">
          <Icon className="h-6 w-6" aria-hidden />
        </span>
      )}
      <h3 className="text-lg font-semibold">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorNotice({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-coral/30 bg-coral/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-ink">{message}</p>
      {onRetry && (
        <button className="btn-secondary shrink-0" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Modal({ open, onClose, title, children, labelledBy = 'modal-title', size = 'max-w-lg' }) {
  const panel = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    const first = panel.current?.querySelector('input, select, textarea, button:not([data-close])');
    (first || panel.current)?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 animate-fade-in bg-black/50 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`relative max-h-[92vh] w-full ${size} animate-scale-in overflow-y-auto rounded-t-3xl border border-line bg-surface p-6 shadow-lift sm:rounded-3xl`}
      >
        {title && (
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 id={labelledBy} className="text-xl font-bold">
              {title}
            </h2>
            {onClose && (
              <button data-close onClick={onClose} className="btn-ghost -mr-2 -mt-1 p-2" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

const AVATAR_TONES = ['bg-accent text-accent-ink', 'bg-coral text-white', 'bg-info text-white', 'bg-ink text-bg'];

export function Avatar({ name = '?', size = 'h-9 w-9 text-sm', className = '' }) {
  const initials = name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || '?';
  const tone = AVATAR_TONES[[...name].reduce((s, ch) => s + ch.charCodeAt(0), 0) % AVATAR_TONES.length];
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-full font-display font-bold ${size} ${tone} ${className}`} aria-hidden>
      {initials}
    </span>
  );
}

export function ProgressBar({ value, className = 'h-2', tone = 'bg-accent' }) {
  const pct = Math.max(0, Math.min(100, value || 0));
  return (
    <div className={`overflow-hidden rounded-full bg-surface-2 ${className}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${tone} transition-[width] duration-500 ease-out`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-xl border border-line bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
            value === o.value ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'
          }`}
        >
          {o.label}
          {o.count !== undefined && <span className="tabular ml-1.5 text-xs text-muted">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}
