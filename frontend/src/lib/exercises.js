// The four tracked moves. Points rules mirror backend/constants/exerciseTypes.js.
export const EXERCISES = [
  {
    id: 'squat',
    name: 'Squats',
    short: 'Legs and glutes',
    muscles: ['Quads', 'Glutes', 'Core'],
    difficulty: 1,
    theme: {
      text: 'text-lime-700 dark:text-lime-300',
      soft: 'bg-lime-400/15',
      solid: 'bg-lime-400 text-lime-950',
      gradient: 'from-lime-300 via-lime-400 to-emerald-500',
      wash: 'from-lime-300/45 via-lime-200/15 to-transparent dark:from-lime-400/25 dark:via-lime-400/5',
      stroke: 'stroke-lime-500 dark:stroke-lime-300',
      joint: 'fill-lime-400',
      border: 'border-lime-500/30',
      ring: ['#d9f99d', '#65a30d'],
      hex: '#a3e635',
    },
    unit: 'reps',
    pointsPerRep: 10,
    completionBonus: 150,
    targets: [10, 15, 20, 30],
    camera: 'Face the camera, about 2 m away, whole body in view.',
    cues: ['Feet shoulder-width apart', 'Sit back until knees reach about 90°', 'Keep your chest up and stand tall'],
  },
  {
    id: 'pushup',
    name: 'Push-ups',
    short: 'Chest, arms and core',
    muscles: ['Chest', 'Triceps', 'Core'],
    difficulty: 2,
    theme: {
      text: 'text-sky-700 dark:text-sky-300',
      soft: 'bg-sky-400/15',
      solid: 'bg-sky-400 text-sky-950',
      gradient: 'from-sky-300 via-sky-400 to-blue-500',
      wash: 'from-sky-300/45 via-sky-200/15 to-transparent dark:from-sky-400/25 dark:via-sky-400/5',
      stroke: 'stroke-sky-500 dark:stroke-sky-300',
      joint: 'fill-sky-400',
      border: 'border-sky-500/30',
      ring: ['#bae6fd', '#0284c7'],
      hex: '#38bdf8',
    },
    unit: 'reps',
    pointsPerRep: 10,
    completionBonus: 100,
    targets: [5, 10, 15, 20],
    camera: 'Turn side-on to the camera, about 2 m away, at floor height.',
    cues: ['Hands under shoulders', 'Lower until elbows reach about 90°', 'Keep a straight line from head to heels'],
  },
  {
    id: 'lunges',
    name: 'Lunges',
    short: 'Legs and balance',
    muscles: ['Quads', 'Glutes', 'Balance'],
    difficulty: 2,
    theme: {
      text: 'text-orange-700 dark:text-orange-300',
      soft: 'bg-orange-400/15',
      solid: 'bg-orange-400 text-orange-950',
      gradient: 'from-amber-300 via-orange-400 to-rose-500',
      wash: 'from-orange-300/45 via-orange-200/15 to-transparent dark:from-orange-400/25 dark:via-orange-400/5',
      stroke: 'stroke-orange-500 dark:stroke-orange-300',
      joint: 'fill-orange-400',
      border: 'border-orange-500/30',
      ring: ['#fed7aa', '#ea580c'],
      hex: '#fb923c',
    },
    unit: 'reps',
    pointsPerRep: 12,
    completionBonus: 120,
    targets: [8, 12, 16, 20],
    camera: 'Turn side-on to the camera, about 2.5 m away, whole body in view.',
    cues: ['Step into a long split stance', 'Drop the back knee toward the floor', 'Keep your torso upright'],
  },
  {
    id: 'plank',
    name: 'Plank',
    short: 'Core stability',
    muscles: ['Core', 'Shoulders', 'Back'],
    difficulty: 3,
    theme: {
      text: 'text-violet-700 dark:text-violet-300',
      soft: 'bg-violet-400/15',
      solid: 'bg-violet-400 text-violet-950',
      gradient: 'from-violet-300 via-violet-400 to-fuchsia-500',
      wash: 'from-violet-300/45 via-violet-200/15 to-transparent dark:from-violet-400/25 dark:via-violet-400/5',
      stroke: 'stroke-violet-500 dark:stroke-violet-300',
      joint: 'fill-violet-400',
      border: 'border-violet-500/30',
      ring: ['#ddd6fe', '#7c3aed'],
      hex: '#a78bfa',
    },
    unit: 'seconds',
    pointsPerRep: 2,
    completionBonus: 50,
    targets: [20, 30, 45, 60],
    camera: 'Turn side-on to the camera, at floor height, whole body in view.',
    cues: ['Forearms under shoulders', 'Squeeze glutes and brace your core', 'Hold a straight line, hips level'],
  },
];

export const getExercise = (id) => EXERCISES.find((ex) => ex.id === id);

// Theme for an exercise id, falling back to the brand colours.
export const themeOf = (id) => getExercise(id)?.theme || EXERCISES[0].theme;

export const unitLabel = (exercise, n) => {
  if (exercise?.unit === 'seconds') return n === 1 ? 'second' : 'seconds';
  return n === 1 ? 'rep' : 'reps';
};

export const estimatePoints = (exercise, reps, accuracy) =>
  exercise ? Math.round(exercise.pointsPerRep * reps * (accuracy / 100)) : 0;
