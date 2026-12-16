const express = require('express');
const router = express.Router();
const Challenge = require('../models/Challenge');
const auth = require('../middleware/auth');
const ensureUser = require('../middleware/ensureUser');
const { toInt, toText, toDate, readWorkout } = require('../middleware/validate');
const User = require('../models/User');
const ExerciseRecord = require('../models/ExerciseRecord');
const { EXERCISE_IDS, findExercise, pointsFor } = require('../constants/exerciseTypes');

const DAY = 24 * 60 * 60 * 1000;

// End dates are whole days stored as UTC midnight: a challenge ending on the
// 20th stays open until the 20th is over in every time zone (UTC-12 at most).
const hasEnded = (challenge) => Date.now() > new Date(challenge.endDate).getTime() + DAY + 12 * 60 * 60 * 1000;

const participantFor = (user, profile) => ({
  userId: user.uid,
  username: profile?.username || (user.email || 'athlete').split('@')[0],
  completedReps: 0,
  accuracy: 0,
  score: 0
});

// All challenges, newest first
router.get('/', auth, async (req, res) => {
  try {
    const challenges = await Challenge.find().sort({ createdAt: -1 }).limit(200);
    res.json(challenges);
  } catch (error) {
    console.error('Error fetching challenges:', error);
    res.status(500).json({ message: 'Error fetching challenges' });
  }
});

// Create a challenge; the creator joins it automatically
router.post('/', auth, async (req, res) => {
  try {
    const title = toText(req.body.title, 80);
    const description = toText(req.body.description, 500);
    const targetReps = toInt(req.body.targetReps, 1, 1000);
    const startDate = toDate(req.body.startDate);
    const endDate = toDate(req.body.endDate);
    const { exerciseType } = req.body;

    if (!title) return res.status(400).json({ message: 'Give the challenge a title (up to 80 characters)' });
    if (!description) return res.status(400).json({ message: 'Add a short description (up to 500 characters)' });
    if (!EXERCISE_IDS.includes(exerciseType)) return res.status(400).json({ message: 'Pick an exercise' });
    if (targetReps === null) return res.status(400).json({ message: 'Target must be between 1 and 1000' });
    if (!startDate || !endDate) return res.status(400).json({ message: 'Pick a start and an end date' });
    if (endDate < startDate) return res.status(400).json({ message: 'The end date must be on or after the start date' });

    const profile = await ensureUser(req.user);
    const challenge = await Challenge.create({
      title,
      description,
      exerciseType,
      targetReps,
      startDate,
      endDate,
      createdBy: req.user.uid,
      participants: [participantFor(req.user, profile)]
    });
    res.status(201).json(challenge);
  } catch (error) {
    console.error('Error creating challenge:', error);
    res.status(500).json({ message: 'Error creating challenge' });
  }
});

// Join a challenge
router.post('/:id/join', auth, async (req, res) => {
  try {
    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) return res.status(404).json({ message: 'Challenge not found' });
    if (hasEnded(challenge)) return res.status(400).json({ message: 'This challenge has ended' });
    if (challenge.participants.some((p) => p.userId === req.user.uid)) {
      return res.status(400).json({ message: 'You already joined this challenge' });
    }

    const profile = await ensureUser(req.user);
    challenge.participants.push(participantFor(req.user, profile));
    await challenge.save();
    res.json(challenge);
  } catch (error) {
    console.error('Error joining challenge:', error);
    res.status(500).json({ message: 'Error joining challenge' });
  }
});

// Finish a challenge: saves the set, marks the participant done and awards
// the set's points plus the challenge's completion bonus (once).
router.put('/:id/complete', auth, async (req, res) => {
  try {
    const challenge = await Challenge.findById(req.params.id);
    if (!challenge) return res.status(404).json({ message: 'Challenge not found' });

    const participant = challenge.participants.find((p) => p.userId === req.user.uid);
    if (!participant) return res.status(400).json({ message: 'Join this challenge first' });
    if (participant.completed) return res.status(409).json({ message: 'You already completed this challenge' });
    if (hasEnded(challenge)) return res.status(400).json({ message: 'This challenge has ended' });

    const workout = readWorkout(req.body);
    if (!workout) return res.status(400).json({ message: 'Reps must be at least 1 and accuracy between 0 and 100' });
    if (workout.reps < challenge.targetReps) {
      return res.status(400).json({ message: `Reach ${challenge.targetReps} to complete this challenge` });
    }

    const bonus = findExercise(challenge.exerciseType)?.completionBonus || 0;
    const points = pointsFor(challenge.exerciseType, workout.reps, workout.accuracy) + bonus;

    participant.completedReps = workout.reps;
    participant.accuracy = workout.accuracy;
    participant.score = workout.score;
    participant.points = points;
    participant.completed = true;
    participant.completedAt = new Date();
    await challenge.save();

    await ensureUser(req.user);
    const exerciseRecord = await ExerciseRecord.create({
      userId: req.user.uid,
      challengeId: challenge._id,
      exerciseType: challenge.exerciseType,
      ...workout,
      points,
      completed: true,
      completedAt: new Date()
    });

    await User.updateOne(
      { firebaseUID: req.user.uid },
      { $inc: { 'exerciseStats.points': points, 'exerciseStats.totalExercises': 1, 'exerciseStats.totalWorkouts': 1 } }
    );

    res.json({ challenge, exerciseRecord, points, bonus });
  } catch (error) {
    console.error('Error completing challenge:', error);
    res.status(500).json({ message: 'Error completing challenge' });
  }
});

// Kept for older clients: same list as /routes/exercise/history
router.get('/exercise-history', auth, async (req, res) => {
  try {
    const exercises = await ExerciseRecord.find({ userId: req.user.uid })
      .sort({ completedAt: -1 })
      .limit(500)
      .populate('challengeId', 'title description');
    res.json(exercises);
  } catch (error) {
    console.error('Error fetching exercise history:', error);
    res.status(500).json({ message: 'Error fetching exercise history' });
  }
});

module.exports = router;
