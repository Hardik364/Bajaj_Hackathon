// backend/routes/leaderboard.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const ExerciseRecord = require('../models/ExerciseRecord');
const auth = require('../middleware/auth');

// Top 10 by points. Only public fields go out: never other people's emails.
router.get('/', auth, async (req, res) => {
  try {
    const leaderboard = await ExerciseRecord.aggregate([
      {
        $group: {
          _id: '$userId',
          totalPoints: { $sum: '$points' },
          totalExercises: { $sum: 1 },
          totalReps: { $sum: '$reps' }
        }
      },
      { $sort: { totalPoints: -1, totalReps: -1 } },
      { $limit: 10 }
    ]);

    const users = await User.find(
      { firebaseUID: { $in: leaderboard.map((entry) => entry._id) } },
      'firebaseUID username'
    );
    const names = Object.fromEntries(users.map((user) => [user.firebaseUID, user.username]));

    res.json(
      leaderboard.map((entry, index) => ({
        rank: index + 1,
        userId: entry._id,
        username: names[entry._id] || 'Athlete',
        totalPoints: entry.totalPoints,
        totalExercises: entry.totalExercises,
        totalReps: entry.totalReps
      }))
    );
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ message: 'Error fetching leaderboard' });
  }
});

module.exports = router;
