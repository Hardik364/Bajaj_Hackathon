// Points are earned per good rep (or per second held, for plank), scaled by form
// accuracy, so a longer and cleaner workout always earns more than a short one.
// Finishing a challenge adds its one-off completion bonus.
const EXERCISE_TYPES = [
  {
    id: 'pushup',
    name: 'Push-ups',
    description: 'Upper body strength exercise',
    unit: 'reps',
    pointsPerRep: 10,
    completionBonus: 100
  },
  {
    id: 'squat',
    name: 'Squats',
    description: 'Lower body strength exercise',
    unit: 'reps',
    pointsPerRep: 10,
    completionBonus: 150
  },
  {
    id: 'lunges',
    name: 'Lunges',
    description: 'Lower body and balance exercise',
    unit: 'reps',
    pointsPerRep: 12,
    completionBonus: 120
  },
  {
    id: 'plank',
    name: 'Plank',
    description: 'Core strength and stability exercise',
    unit: 'seconds',
    pointsPerRep: 2,
    completionBonus: 50
  }
];

const EXERCISE_IDS = EXERCISE_TYPES.map((ex) => ex.id);

const findExercise = (id) => EXERCISE_TYPES.find((ex) => ex.id === id);

const pointsFor = (exerciseType, reps, accuracy) => {
  const exercise = findExercise(exerciseType);
  if (!exercise) return 0;
  return Math.round(exercise.pointsPerRep * reps * (accuracy / 100));
};

module.exports = { EXERCISE_TYPES, EXERCISE_IDS, findExercise, pointsFor };
