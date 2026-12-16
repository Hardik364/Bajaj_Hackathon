// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const verifyToken = require('../middleware/auth');
const ensureUser = require('../middleware/ensureUser');
const { toText } = require('../middleware/validate');

const LEVELS = ['beginner', 'intermediate', 'advanced'];

// Height/weight are optional; when given they must be sensible numbers.
const readMeasure = (value, min, max) => {
  if (value === undefined || value === null || value === '') return '';
  const n = Number(value);
  return Number.isFinite(n) && n >= min && n <= max ? String(Math.round(n)) : null;
};

// Get (or create) the signed-in user's profile
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const user = await ensureUser(req.user);
    res.json(user);
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ message: 'Error fetching profile' });
  }
});

// Update the signed-in user's profile. Email comes from the Firebase token,
// and points can only change by saving workouts.
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const username = toText(req.body.username, 30);
    if (!username) return res.status(400).json({ message: 'Username must be 1 to 30 characters' });

    const profile = req.body.profile || {};
    const height = readMeasure(profile.height, 50, 260);
    const weight = readMeasure(profile.weight, 20, 400);
    if (height === null) return res.status(400).json({ message: 'Height should be between 50 and 260 cm' });
    if (weight === null) return res.status(400).json({ message: 'Weight should be between 20 and 400 kg' });
    const fitnessLevel = LEVELS.includes(profile.fitnessLevel) ? profile.fitnessLevel : 'beginner';

    await ensureUser(req.user);
    const updatedUser = await User.findOneAndUpdate(
      { firebaseUID: req.user.uid },
      { $set: { username, email: req.user.email || '', profile: { height, weight, fitnessLevel } } },
      { new: true, runValidators: true }
    );
    res.json(updatedUser);
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ message: 'Error updating profile' });
  }
});

module.exports = router;
