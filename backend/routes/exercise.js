const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const ensureUser = require('../middleware/ensureUser');
const { readWorkout } = require('../middleware/validate');
const ExerciseRecord = require('../models/ExerciseRecord');
const User = require('../models/User');
const { EXERCISE_IDS, pointsFor } = require('../constants/exerciseTypes');

// Save a finished free workout (challenge sets are saved by /challenges/:id/complete).
router.post('/complete', auth, async (req, res) => {
  try {
    const { exerciseType } = req.body;
    if (!EXERCISE_IDS.includes(exerciseType)) {
      return res.status(400).json({ message: 'Unknown exercise type' });
    }
    const workout = readWorkout(req.body);
    if (!workout) {
      return res.status(400).json({ message: 'Reps must be at least 1 and accuracy between 0 and 100' });
    }

    const points = pointsFor(exerciseType, workout.reps, workout.accuracy);
    await ensureUser(req.user);

    const exerciseRecord = await ExerciseRecord.create({
      userId: req.user.uid,
      exerciseType,
      ...workout,
      points,
      completed: true,
      completedAt: new Date()
    });

    await User.updateOne(
      { firebaseUID: req.user.uid },
      { $inc: { 'exerciseStats.points': points, 'exerciseStats.totalExercises': 1, 'exerciseStats.totalWorkouts': 1 } }
    );

    res.status(201).json(exerciseRecord);
  } catch (error) {
    console.error('Error recording exercise:', error);
    res.status(500).json({ message: 'Error recording exercise' });
  }
});

// Every saved set, newest first (free workouts and challenge sets).
router.get('/history', auth, async (req, res) => {
  try {
    const records = await ExerciseRecord.find({ userId: req.user.uid })
      .sort({ completedAt: -1 })
      .limit(500)
      .populate('challengeId', 'title');
    res.json(records);
  } catch (error) {
    console.error('Error fetching history:', error);
    res.status(500).json({ message: 'Error fetching history' });
  }
});

module.exports = router;
