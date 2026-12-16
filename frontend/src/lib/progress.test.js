import { levelFor } from './levels';
import { achievementsFor } from './achievements';
import { heatmap, summarize } from './stats';

const at = (y, m, d, h = 10) => new Date(y, m, d, h).toISOString();
const set = (completedAt, extra = {}) => ({ exerciseType: 'squat', reps: 10, accuracy: 80, points: 80, completedAt, ...extra });

describe('levelFor', () => {
  it('starts at level 1 and needs 250 points for level 2', () => {
    expect(levelFor(0)).toMatchObject({ level: 1, title: 'Rookie', floor: 0, next: 250, toNext: 250, progress: 0 });
    expect(levelFor(249)).toMatchObject({ level: 1, toNext: 1 });
    expect(levelFor(250)).toMatchObject({ level: 2, title: 'Mover', floor: 250, next: 750 });
  });

  it('gets longer for each level and never goes negative', () => {
    expect(levelFor(750)).toMatchObject({ level: 3, next: 1500 });
    expect(levelFor(1125).progress).toBe(50);
    expect(levelFor(-40)).toMatchObject({ level: 1, progress: 0 });
  });
});

describe('summarize + achievementsFor', () => {
  const now = new Date(2026, 11, 16, 18);
  const history = [
    set(at(2026, 11, 10)), set(at(2026, 11, 11)), set(at(2026, 11, 12), { accuracy: 93 }),
    set(at(2026, 11, 15)), set(at(2026, 11, 16), { exerciseType: 'plank', reps: 65, points: 120, challengeId: 'c1' }),
  ];
  const stats = summarize(history, now);

  it('tracks the current and best streaks separately', () => {
    expect(stats.streak).toBe(2);
    expect(stats.bestStreak).toBe(3);
    expect(stats.bestAccuracy).toBe(93);
    expect(stats.todayPoints).toBe(120);
  });

  it('marks badges earned with capped progress', () => {
    const byId = Object.fromEntries(achievementsFor(stats).map((a) => [a.id, a]));
    expect(byId['first-set'].earned).toBe(true);
    expect(byId['clean-form'].earned).toBe(true);
    expect(byId['on-a-roll'].earned).toBe(true);
    expect(byId['iron-core'].earned).toBe(true);
    expect(byId.challenger.earned).toBe(true);
    expect(byId.unstoppable).toMatchObject({ earned: false, current: 3, target: 7, pct: 43 });
    expect(byId['all-rounder']).toMatchObject({ earned: false, current: 2 });
  });
});

describe('heatmap', () => {
  it('builds Monday-first weeks ending this week, adding up points per day', () => {
    const now = new Date(2026, 11, 16, 12); // a Wednesday
    const cols = heatmap([set(at(2026, 11, 14), { points: 30 }), set(at(2026, 11, 14, 19), { points: 40 }), set(at(2026, 11, 15), { points: 200 })], 4, now);
    expect(cols).toHaveLength(4);
    cols.forEach((c) => expect(c.days).toHaveLength(7));
    const week = cols[3].days;
    expect(week[0].date.getDay()).toBe(1);
    expect(week[0]).toMatchObject({ points: 70, level: 2 });
    expect(week[1]).toMatchObject({ points: 200, level: 3 });
    expect(week[2]).toMatchObject({ points: 0, level: 0, future: false });
    expect(week[3]).toMatchObject({ future: true, level: -1 });
  });
});
