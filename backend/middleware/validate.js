// Small helpers for checking request bodies. Each returns a clean value or
// null, so a route can answer 400 instead of storing junk.
const toInt = (value, min, max) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  const i = Math.round(n);
  return i < min || i > max ? null : i;
};

const toText = (value, maxLength) => {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  return s.length === 0 || s.length > maxLength ? null : s;
};

const toDate = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

// Shared shape of a finished set: reps (or seconds held), form accuracy and score.
const readWorkout = (body) => {
  const reps = toInt(body.reps ?? body.completedReps, 1, 2000);
  const accuracy = toInt(body.accuracy, 0, 100);
  const score = toInt(body.score ?? 0, 0, 1000000);
  if (reps === null || accuracy === null || score === null) return null;
  return { reps, accuracy, score };
};

module.exports = { toInt, toText, toDate, readWorkout };
