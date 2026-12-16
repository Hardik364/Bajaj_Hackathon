import React, { useEffect, useMemo, useRef, useState } from 'react';
import { heatmap } from '../lib/stats';

const LEVEL_CLASS = ['bg-surface-2', 'bg-accent/30', 'bg-accent/55', 'bg-accent/80', 'bg-accent'];
const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', ''];

const GAP = 3;
const LABELS_WIDTH = 30; // day-name column plus its gap

// Width of an element, kept up to date as it resizes.
function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setWidth(el.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

// GitHub-style calendar of points per day. Shows as many weeks as fit at
// roughly `cell` px per square, up to `maxWeeks`.
export default function ActivityHeatmap({ history, maxWeeks = 52, cell = 18 }) {
  const [ref, width] = useWidth();
  const fit = width ? Math.floor((width - LABELS_WIDTH + GAP) / (cell + GAP)) : 16;
  const weeks = Math.max(8, Math.min(maxWeeks, fit));
  const columns = useMemo(() => heatmap(history, weeks), [history, weeks]);
  const total = columns.reduce((s, c) => s + c.days.filter((d) => d.points > 0).length, 0);

  return (
    <div ref={ref}>
      <div className="flex gap-2">
        <div className="grid shrink-0 grid-rows-[auto_repeat(7,minmax(0,1fr))] gap-[3px] pt-px text-[10px] text-muted">
          <span className="h-4" />
          {DAY_LABELS.map((d, i) => (
            <span key={i} className="flex items-center leading-none">{d}</span>
          ))}
        </div>
        <div className="grid min-w-0 flex-1 gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
          {columns.map((col, ci) => (
            <div key={ci} className="grid grid-rows-[auto_repeat(7,minmax(0,1fr))] gap-[3px]">
              <span className="h-4 whitespace-nowrap text-[10px] leading-4 text-muted">{col.month}</span>
              {col.days.map((d) => (
                <span
                  key={d.date.toISOString()}
                  title={d.future ? '' : `${d.date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}: ${d.points} points`}
                  className={`aspect-square w-full rounded-[4px] transition-colors ${d.level < 0 ? 'bg-transparent' : LEVEL_CLASS[d.level]}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-muted">
        <span>{total} active {total === 1 ? 'day' : 'days'} in {weeks} weeks</span>
        <span className="flex items-center gap-1.5">
          Less
          {LEVEL_CLASS.map((c) => (
            <span key={c} className={`h-2.5 w-2.5 rounded-[3px] ${c}`} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}
