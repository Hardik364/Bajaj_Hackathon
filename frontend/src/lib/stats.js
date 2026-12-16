// Turns the saved history into the numbers shown on the dashboard and profile.
const dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
};

export function summarize(history, now = new Date()) {
  const list = Array.isArray(history) ? history : [];
  const totalPoints = list.reduce((s, e) => s + (e.points || 0), 0);
  const reps = list.filter((e) => e.exerciseType !== 'plank').reduce((s, e) => s + (e.reps || 0), 0);
  const plankSeconds = list.filter((e) => e.exerciseType === 'plank').reduce((s, e) => s + (e.reps || 0), 0);
  const avgAccuracy = list.length ? Math.round(list.reduce((s, e) => s + (e.accuracy || 0), 0) / list.length) : 0;
  const challengesCompleted = list.filter((e) => e.challengeId).length;

  const days = new Set(list.map((e) => dayKey(e.completedAt)));

  // Streak: consecutive days with a workout, ending today (or yesterday, so it
  // does not reset before you have trained today).
  let streak = 0;
  const cursor = new Date(now);
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const week = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    const sets = list.filter((e) => dayKey(e.completedAt) === key);
    week.push({
      key,
      label: d.toLocaleDateString(undefined, { weekday: 'short' }),
      isToday: i === 0,
      points: sets.reduce((s, e) => s + (e.points || 0), 0),
      sets: sets.length,
    });
  }

  const byExercise = {};
  for (const e of list) {
    const b = (byExercise[e.exerciseType] ||= { sets: 0, reps: 0, best: 0, points: 0 });
    b.sets += 1;
    b.reps += e.reps || 0;
    b.best = Math.max(b.best, e.reps || 0);
    b.points += e.points || 0;
  }

  return { totalPoints, sets: list.length, reps, plankSeconds, avgAccuracy, challengesCompleted, activeDays: days.size, streak, week, byExercise };
}

export const relativeDay = (date, now = new Date()) => {
  const d = new Date(date);
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(now) - startOf(d)) / 86400000);
  if (diff === 0) return `Today, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return `${diff} days ago`;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

export const greeting = (now = new Date()) => {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};
