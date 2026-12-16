import { angleAt, createCounter, updateCounter, counterValue, sessionAccuracy } from './poseLogic';
import { summarize } from './stats';

// Builds a side-view body: hip at the origin of the leg, knee angle `knee`
// degrees, upright torso. Only the joints the counters use.
const body = ({ knee = 175, elbow = 170, torsoUp = true, score = 0.9 }) => {
  const rad = (d) => (d * Math.PI) / 180;
  const hip = { x: 300, y: 300 };
  const kneePt = { x: 300, y: 400 };
  // ankle placed so the hip-knee-ankle angle equals `knee`
  const a = rad(180 - knee);
  const ankle = { x: kneePt.x + Math.sin(a) * 100, y: kneePt.y + Math.cos(a) * 100 };
  const shoulder = torsoUp ? { x: 300, y: 180 } : { x: 420, y: 260 };
  const e = rad(180 - elbow);
  const elbowPt = { x: shoulder.x + 60, y: shoulder.y };
  const wrist = { x: elbowPt.x + Math.cos(e) * 60, y: elbowPt.y + Math.sin(e) * 60 };
  const pts = { shoulder, hip, knee: kneePt, ankle, elbow: elbowPt, wrist };
  return Object.entries(pts).flatMap(([name, p]) => [
    { name: `left_${name}`, ...p, score },
    { name: `right_${name}`, ...p, score },
  ]);
};

const run = (counter, frames, stepMs = 50) => {
  let t = 1000;
  let last;
  for (const f of frames) {
    t += stepMs;
    last = updateCounter(counter, f, t);
  }
  return last;
};

const squatRep = (depth = 85) => [
  ...Array(6).fill(body({ knee: 175 })),
  ...[150, 130, 110, depth, depth, depth].map((k) => body({ knee: k })),
  ...Array(4).fill(body({ knee: depth })),
  ...[110, 140, 165, 175, 175, 175].map((k) => body({ knee: k })),
];

test('angleAt measures the angle at the middle point', () => {
  expect(Math.round(angleAt({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }))).toBe(90);
  expect(Math.round(angleAt({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }))).toBe(180);
});

test('counts one squat per full down-and-up cycle', () => {
  const c = createCounter('squat');
  run(c, [...squatRep(), ...squatRep(), ...squatRep()]);
  expect(c.reps).toBe(3);
  expect(sessionAccuracy(c)).toBeGreaterThanOrEqual(95);
});

test('half squats do not count', () => {
  const c = createCounter('squat');
  const half = [...Array(6).fill(body({ knee: 175 })), ...Array(8).fill(body({ knee: 130 })), ...Array(6).fill(body({ knee: 175 }))];
  run(c, [...half, ...half]);
  expect(c.reps).toBe(0);
});

test('shallower reps score lower form', () => {
  const deep = createCounter('squat');
  run(deep, squatRep(85));
  const shallow = createCounter('squat');
  run(shallow, squatRep(105));
  expect(shallow.reps).toBe(1);
  expect(sessionAccuracy(shallow)).toBeLessThan(sessionAccuracy(deep));
});

test('jitter around the threshold is not counted twice', () => {
  const c = createCounter('squat');
  const jitter = [175, 175, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 160, 100, 160, 100, 160].map((k) => body({ knee: k }));
  run(c, jitter, 30);
  expect(c.reps).toBeLessThanOrEqual(1);
});

test('asks the user to step back when joints are not visible', () => {
  const c = createCounter('squat');
  const res = run(c, [body({ knee: 175, score: 0.1 })]);
  expect(res.visible).toBe(false);
  expect(res.feedback).toMatch(/step back/i);
});

test('push-ups count on elbow bend', () => {
  const c = createCounter('pushup');
  const rep = [...Array(6).fill(170), 140, 110, 85, 80, 80, 80, 80, 80, 80, 80, 120, 160, 170, 170, 170].map((e) => body({ elbow: e }));
  run(c, [...rep, ...rep]);
  expect(c.reps).toBe(2);
});

test('plank counts seconds only while the body line is straight', () => {
  const c = createCounter('plank');
  const plank = [
    { name: 'left_shoulder', x: 500, y: 300, score: 0.9 },
    { name: 'left_hip', x: 350, y: 305, score: 0.9 },
    { name: 'left_ankle', x: 200, y: 310, score: 0.9 },
  ];
  const sag = plank.map((k) => (k.name === 'left_hip' ? { ...k, y: 380 } : k));
  run(c, Array(40).fill(plank), 100); // ~4 s held
  const held = counterValue(c);
  expect(held).toBeGreaterThanOrEqual(3);
  const res = run(c, Array(20).fill(sag), 100);
  expect(counterValue(c)).toBe(held);
  expect(res.feedback).toMatch(/hips/i);
});

test('summarize computes totals, streak and the week chart', () => {
  const now = new Date(2026, 11, 16, 18, 0);
  const day = (n) => new Date(2026, 11, 16 - n, 9, 0).toISOString();
  const history = [
    { exerciseType: 'squat', reps: 10, accuracy: 90, points: 90, completedAt: day(0) },
    { exerciseType: 'plank', reps: 30, accuracy: 80, points: 48, completedAt: day(1), challengeId: { title: 'x' } },
    { exerciseType: 'pushup', reps: 5, accuracy: 70, points: 35, completedAt: day(3) },
  ];
  const s = summarize(history, now);
  expect(s.totalPoints).toBe(173);
  expect(s.reps).toBe(15);
  expect(s.plankSeconds).toBe(30);
  expect(s.streak).toBe(2);
  expect(s.challengesCompleted).toBe(1);
  expect(s.week).toHaveLength(7);
  expect(s.week[6].points).toBe(90);
  expect(s.avgAccuracy).toBe(80);
});
