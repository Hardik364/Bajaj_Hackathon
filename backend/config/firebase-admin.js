const admin = require('firebase-admin');

// The backend only verifies Firebase ID tokens, which needs just the public
// project ID — not a service-account private key. Never commit a
// serviceAccountKey.json (it is git-ignored).
admin.initializeApp({
  projectId: process.env.FIREBASE_PROJECT_ID || 'bajaj-flex',
});

module.exports = admin;
