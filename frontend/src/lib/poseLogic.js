// Pure rep-counting logic, separate from the camera so it can be unit tested.
// Input: MoveNet keypoints ({ name, x, y, score }). Output: reps, live feedback
// and per-rep form accuracy.

const MIN_SCORE = 0.3;
const MIN_REP_MS = 600;

export const angleAt = (a, b, c) => {
  if (!a || !b || !c) return null;
  const ab = Math.atan2(a.y - b.y, a.x - b.x);
  const cb = Math.atan2(c.y - b.y, c.x - b.x);
  let deg = Math.abs(((ab - cb) * 180) / Math.PI);
  if (deg > 180) deg = 360 - deg;
  return deg;
};

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

const pointMap = (keypoints) => {
  const map = {};
  for (const kp of keypoints || []) {
    if (kp && kp.name && (kp.score ?? 0) >= MIN_SCORE) map[kp.name] = kp;
  }
  return map;
};

// Angle at `mid` on whichever side the camera sees better (or both, averaged).
const sideAngle = (pts, first, mid, last) => {
  const sides = ['left', 'right']
    .map((s) => {
      const a = pts[`${s}_${first}`];
      const b = pts[`${s}_${mid}`];
      const c = pts[`${s}_${last}`];
      if (!a || !b || !c) return null;
      return { angle: angleAt(a, b, c), score: a.score + b.score + c.score };
    })
    .filter(Boolean);
  if (sides.length === 0) return null;
  if (sides.length === 2 && Math.abs(sides[0].score - sides[1].score) < 0.3) {
    return (sides[0].angle + sides[1].angle) / 2;
  }
  return sides.sort((x, y) => y.score - x.score)[0].angle;
};

// Per-exercise rules. `primary` drives the down/up cycle; `form` returns a
// penalty (0 = perfect) and a cue when posture slips.
const RULES = {
  squat: {
    need: [['hip', 'knee', 'ankle']],
    primary: (p) => sideAngle(p, 'hip', 'knee', 'ankle'),
    down: 110,
    up: 155,
    ideal: 90,
    cueDown: 'Sit back and bend your knees',
    cueUp: 'Good depth! Drive up',
    form: (p) => {
      const torso = sideAngle(p, 'shoulder', 'hip', 'knee');
      if (torso !== null && torso < 60) return { penalty: (60 - torso) * 0.8, cue: 'Keep your chest up' };
      return null;
    },
  },
  pushup: {
    need: [['shoulder', 'elbow', 'wrist']],
    primary: (p) => sideAngle(p, 'shoulder', 'elbow', 'wrist'),
    down: 100,
    up: 150,
    ideal: 85,
    cueDown: 'Lower your chest',
    cueUp: 'Good depth! Push up',
    form: (p) => {
      const line = sideAngle(p, 'shoulder', 'hip', 'ankle') ?? sideAngle(p, 'shoulder', 'hip', 'knee');
      if (line !== null && line < 155) return { penalty: (155 - line) * 1.2, cue: 'Keep your hips in line' };
      return null;
    },
  },
  lunges: {
    need: [['hip', 'knee', 'ankle']],
    primary: (p) => {
      const l = p.left_hip && p.left_knee && p.left_ankle ? angleAt(p.left_hip, p.left_knee, p.left_ankle) : null;
      const r = p.right_hip && p.right_knee && p.right_ankle ? angleAt(p.right_hip, p.right_knee, p.right_ankle) : null;
      if (l === null && r === null) return null;
      return Math.min(l ?? 180, r ?? 180);
    },
    down: 110,
    up: 150,
    ideal: 90,
    cueDown: 'Drop your back knee',
    cueUp: 'Nice! Push back up',
    form: (p) => {
      const s = p.left_shoulder || p.right_shoulder;
      const h = p.left_hip || p.right_hip;
      if (!s || !h) return null;
      const lean = Math.abs((Math.atan2(s.x - h.x, h.y - s.y) * 180) / Math.PI);
      if (lean > 25) return { penalty: (lean - 25) * 1.2, cue: 'Keep your torso upright' };
      return null;
    },
  },
};

const PLANK_NEED = [['shoulder', 'hip', 'ankle']];

const visibleFor = (pts, need) =>
  need.every((joints) => ['left', 'right'].some((s) => joints.every((j) => pts[`${s}_${j}`])));

export function createCounter(exerciseId) {
  return {
    exerciseId,
    phase: 'up',
    reps: 0,
    repAccuracies: [],
    smoothed: null,
    repMin: 180,
    repPenalty: 0,
    downAt: 0,
    heldMs: 0,
    holdScores: [],
    lastTs: null,
    lastRepAt: 0,
  };
}

// Average form accuracy across the set so far (0-100).
export const sessionAccuracy = (c) => {
  const list = c.exerciseId === 'plank' ? c.holdScores : c.repAccuracies;
  if (list.length === 0) return 0;
  return Math.round(list.reduce((s, n) => s + n, 0) / list.length);
};

// Count as reps for rep exercises, whole seconds held for plank.
export const counterValue = (c) => (c.exerciseId === 'plank' ? Math.floor(c.heldMs / 1000) : c.reps);

export function updateCounter(c, keypoints, ts) {
  const pts = pointMap(keypoints);
  const dt = c.lastTs === null ? 0 : Math.min(ts - c.lastTs, 250);
  c.lastTs = ts;

  if (c.exerciseId === 'plank') return updatePlank(c, pts, dt);

  const rule = RULES[c.exerciseId];
  if (!rule) return { visible: false, feedback: 'Unknown exercise', event: null, angle: null };

  if (!visibleFor(pts, rule.need)) {
    return { visible: false, feedback: 'Step back so your whole body is in view', event: null, angle: null };
  }

  const raw = rule.primary(pts);
  if (raw === null) return { visible: false, feedback: 'Step back so your whole body is in view', event: null, angle: null };
  c.smoothed = c.smoothed === null ? raw : c.smoothed * 0.5 + raw * 0.5;
  const angle = c.smoothed;

  const formIssue = rule.form(pts);
  let event = null;
  let feedback;

  if (c.phase === 'up') {
    feedback = rule.cueDown;
    if (angle < rule.down) {
      c.phase = 'down';
      c.downAt = ts;
      c.repMin = angle;
      c.repPenalty = formIssue ? formIssue.penalty : 0;
    }
  }
  if (c.phase === 'down') {
    c.repMin = Math.min(c.repMin, angle);
    if (formIssue) c.repPenalty = Math.max(c.repPenalty, formIssue.penalty);
    feedback = rule.cueUp;
    if (angle > rule.up && ts - c.downAt >= MIN_REP_MS / 2 && ts - c.lastRepAt >= MIN_REP_MS) {
      const depthMiss = Math.max(0, c.repMin - rule.ideal);
      const accuracy = Math.round(clamp(100 - depthMiss * 1.5 - Math.min(c.repPenalty, 35), 30, 100));
      c.reps += 1;
      c.repAccuracies.push(accuracy);
      c.phase = 'up';
      c.lastRepAt = ts;
      event = { type: 'rep', accuracy };
      feedback = accuracy >= 85 ? 'Great rep!' : accuracy >= 65 ? 'Good rep, go a little deeper' : 'Rep counted, go deeper next time';
    }
  }

  if (formIssue && !event) feedback = formIssue.cue;
  return { visible: true, feedback, event, angle: Math.round(angle), phase: c.phase };
}

function updatePlank(c, pts, dt) {
  if (!visibleFor(pts, PLANK_NEED)) {
    return { visible: false, feedback: 'Turn side-on so your whole body is in view', event: null, angle: null };
  }
  const line = sideAngle(pts, 'shoulder', 'hip', 'ankle');
  const s = pts.left_shoulder || pts.right_shoulder;
  const a = pts.left_ankle || pts.right_ankle;
  const horizontal = s && a && Math.abs(s.y - a.y) < Math.abs(s.x - a.x) * 0.7;
  // Smoothed for display; the hold itself uses the raw angle so a sag stops
  // the clock immediately.
  c.smoothed = c.smoothed === null ? line : c.smoothed * 0.6 + line * 0.4;
  const angle = line;

  if (!horizontal) return { visible: true, feedback: 'Get down into a plank', event: null, angle: Math.round(angle), holding: false };
  if (angle < 155) {
    const hips = (pts.left_hip || pts.right_hip).y;
    const sag = hips > (s.y + a.y) / 2;
    return { visible: true, feedback: sag ? 'Lift your hips, they are sagging' : 'Lower your hips into a straight line', event: null, angle: Math.round(angle), holding: false };
  }

  const before = Math.floor(c.heldMs / 1000);
  c.heldMs += dt;
  const score = Math.round(clamp(100 - (180 - angle) * 2.2, 40, 100));
  c.holdScores.push(score);
  if (c.holdScores.length > 4000) c.holdScores.splice(0, 1000);
  const after = Math.floor(c.heldMs / 1000);
  return {
    visible: true,
    feedback: 'Strong line, keep holding',
    event: after > before ? { type: 'second', accuracy: score } : null,
    angle: Math.round(c.smoothed),
    holding: true,
  };
}
