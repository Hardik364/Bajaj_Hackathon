// The four tracked moves. Points rules mirror backend/constants/exerciseTypes.js.
export const EXERCISES = [
  {
    id: 'squat',
    name: 'Squats',
    short: 'Legs and glutes',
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
    unit: 'seconds',
    pointsPerRep: 2,
    completionBonus: 50,
    targets: [20, 30, 45, 60],
    camera: 'Turn side-on to the camera, at floor height, whole body in view.',
    cues: ['Forearms under shoulders', 'Squeeze glutes and brace your core', 'Hold a straight line, hips level'],
  },
];

export const getExercise = (id) => EXERCISES.find((ex) => ex.id === id);

export const unitLabel = (exercise, n) => {
  if (exercise?.unit === 'seconds') return n === 1 ? 'second' : 'seconds';
  return n === 1 ? 'rep' : 'reps';
};

export const estimatePoints = (exercise, reps, accuracy) =>
  exercise ? Math.round(exercise.pointsPerRep * reps * (accuracy / 100)) : 0;
