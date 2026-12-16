const User = require('../models/User');

// Make sure the signed-in Firebase user has a profile row, so the leaderboard
// can show a name even if they never opened the profile page.
const ensureUser = async ({ uid, email }) => {
  const fallbackName = (email || 'athlete').split('@')[0].slice(0, 30);
  return User.findOneAndUpdate(
    { firebaseUID: uid },
    { $setOnInsert: { firebaseUID: uid, email: email || '', username: fallbackName } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
};

module.exports = ensureUser;
