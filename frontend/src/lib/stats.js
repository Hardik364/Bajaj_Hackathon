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

  // Longest run of consecutive training days ever.
  const sortedDays = [...new Set(list.map((e) => {
    const d = new Date(e.completedAt);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }))].sort((a, b) => a - b);
  let bestStreak = 0;
  let run = 0;
  sortedDays.forEach((t, i) => {
    const prev = sortedDays[i - 1];
    // 20-28h apart counts as consecutive days (DST-safe)
    run = i > 0 && t - prev <= 28 * 3600 * 1000 ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
  });

  const bestAccuracy = list.reduce((m, e) => Math.max(m, e.accuracy || 0), 0);
  const todayKey = dayKey(now);
  const todayPoints = list.filter((e) => dayKey(e.completedAt) === todayKey).reduce((sum, e) => sum + (e.points || 0), 0);

  const byExercise = {};
  for (const e of list) {
    const b = (byExercise[e.exerciseType] ||= { sets: 0, reps: 0, best: 0, points: 0 });
    b.sets += 1;
    b.reps += e.reps || 0;
    b.best = Math.max(b.best, e.reps || 0);
    b.points += e.points || 0;
  }

  return {
    totalPoints, sets: list.length, reps, plankSeconds, avgAccuracy, challengesCompleted,
    activeDays: days.size, streak, bestStreak, bestAccuracy, todayPoints, week, byExercise,
  };
}

// Calendar heatmap: `weeks` columns (Mon-Sun rows) ending with the current week.
export function heatmap(history, weeks = 16, now = new Date()) {
  const points = {};
  for (const e of Array.isArray(history) ? history : []) {
    const k = dayKey(e.completedAt);
    points[k] = (points[k] || 0) + (e.points || 0);
  }
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const mondayOffset = (today.getDay() + 6) % 7; // 0 = Monday
  const start = new Date(today);
  start.setDate(today.getDate() - mondayOffset - (weeks - 1) * 7);

  const columns = [];
  for (let w = 0; w < weeks; w += 1) {
    const days = [];
    for (let d = 0; d < 7; d += 1) {
      const date = new Date(start);
      date.setDate(start.getDate() + w * 7 + d);
      const future = date > today;
      const p = points[dayKey(date)] || 0;
      days.push({ date, points: p, future, level: future ? -1 : p === 0 ? 0 : p < 60 ? 1 : p < 150 ? 2 : p < 300 ? 3 : 4 });
    }
    columns.push({ days, month: days[0].date.getDate() <= 7 ? days[0].date.toLocaleDateString(undefined, { month: 'short' }) : '' });
  }
  return columns;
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
