// Badges earned from the saved history. `progress` returns [current, target].
export const ACHIEVEMENTS = [
  { id: 'first-set', title: 'First set', desc: 'Save your first set', progress: (s) => [s.sets, 1] },
  { id: 'all-rounder', title: 'All-rounder', desc: 'Try all four moves', progress: (s) => [Object.keys(s.byExercise).length, 4] },
  { id: 'clean-form', title: 'Clean form', desc: 'Finish a set with 90%+ form', progress: (s) => [s.bestAccuracy, 90] },
  { id: 'on-a-roll', title: 'On a roll', desc: 'Train 3 days in a row', progress: (s) => [s.bestStreak, 3] },
  { id: 'century', title: 'Century', desc: 'Reach 100 total reps', progress: (s) => [s.reps, 100] },
  { id: 'challenger', title: 'Challenger', desc: 'Complete a challenge', progress: (s) => [s.challengesCompleted, 1] },
  { id: 'iron-core', title: 'Iron core', desc: 'Hold a 60 s plank', progress: (s) => [s.byExercise.plank?.best || 0, 60] },
  { id: 'unstoppable', title: 'Unstoppable', desc: 'Train 7 days in a row', progress: (s) => [s.bestStreak, 7] },
  { id: 'rep-machine', title: 'Rep machine', desc: 'Reach 500 total reps', progress: (s) => [s.reps, 500] },
  { id: 'big-league', title: 'Big league', desc: 'Earn 1,000 points', progress: (s) => [s.totalPoints, 1000] },
];

export function achievementsFor(summary) {
  return ACHIEVEMENTS.map((a) => {
    const [current, target] = a.progress(summary);
    const value = Math.min(current, target);
    return { ...a, current: value, target, earned: current >= target, pct: Math.round((value / target) * 100) };
  });
}
