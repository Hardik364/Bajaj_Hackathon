// Levels grow with total points: level n starts at 125 * n * (n - 1)
// (0, 250, 750, 1500, 2500, ...), so each level takes a bit longer.
const TITLES = ['Rookie', 'Mover', 'Athlete', 'Contender', 'Pro', 'Elite', 'Champion', 'Legend'];

const floorOf = (level) => 125 * level * (level - 1);

export function levelFor(points = 0) {
  const p = Math.max(0, points);
  let level = 1;
  while (floorOf(level + 1) <= p) level += 1;
  const floor = floorOf(level);
  const next = floorOf(level + 1);
  return {
    level,
    title: TITLES[Math.min(level - 1, TITLES.length - 1)],
    floor,
    next,
    toNext: next - p,
    progress: Math.round(((p - floor) / (next - floor)) * 100),
  };
}

// Daily points goal by fitness level (used for the "today" ring).
export const DAILY_GOAL = { beginner: 150, intermediate: 250, advanced: 400 };
