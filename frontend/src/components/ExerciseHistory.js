import React from 'react';
import { Trophy } from 'lucide-react';
import { getExercise, unitLabel, themeOf } from '../lib/exercises';
import { relativeDay } from '../lib/stats';
import PoseFigure from './PoseFigure';

// List of saved sets, newest first.
export default function ExerciseHistory({ items, limit = 6 }) {
  return (
    <ul className="divide-y divide-line">
      {items.slice(0, limit).map((set) => {
        const ex = getExercise(set.exerciseType);
        const theme = themeOf(set.exerciseType);
        return (
          <li key={set.id || set._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${theme.soft}`}>
              <PoseFigure exercise={set.exerciseType} className="h-9 w-9" showFloor={false} still jointClass={theme.joint} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {ex?.name || set.exerciseType}
                <span className="text-muted"> · {set.reps} {unitLabel(ex, set.reps)}</span>
              </p>
              <p className="flex items-center gap-1.5 truncate text-xs text-muted">
                {set.challengeId && (
                  <>
                    <Trophy className="h-3 w-3 text-amber-500" />
                    <span className="truncate">{set.challengeId.title || 'Challenge'}</span>
                    <span aria-hidden>·</span>
                  </>
                )}
                {relativeDay(set.completedAt)} · {set.accuracy}% form
              </p>
            </div>
            <span className="tabular shrink-0 rounded-lg bg-accent/15 px-2 py-1 font-display text-xs font-bold text-accent-text">
              +{set.points}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
