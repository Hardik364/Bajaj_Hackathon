// server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');  // Added for handling Cross-Origin Resource Sharing
const authRoutes = require('./routes/auth');
const exerciseRoutes = require('./routes/exercise');
const challengeRoutes = require('./routes/challenges');
const User = require('./models/User');
const ExerciseRecord = require('./models/ExerciseRecord');
const leaderboardRoutes = require('./routes/leaderboard'); // Import leaderboard routes

require('dotenv').config(); // Load environment variables from .env file

const app = express();

// Works with MONGODB_URI (preferred) or the older MONGO_URI name.
const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI;

// Connect once and reuse the connection. On Vercel each serverless instance
// runs this file once, then serves many requests with the same connection.
let connecting = null;
const connectToDatabase = () => {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!MONGODB_URI) return Promise.reject(new Error('MONGODB_URI is not set'));
  if (!connecting) {
    connecting = mongoose.connect(MONGODB_URI).catch((err) => {
      connecting = null; // let the next request try again
      throw err;
    });
  }
  return connecting;
};

// Middleware
app.use(cors());  // Enable CORS for all routes
app.use(express.json()); // for parsing application/json
app.use(express.urlencoded({ extended: true })); // for parsing application/x-www-form-urlencoded

// Health check (no database needed)
app.get('/api/test', (req, res) => {
  res.json({ message: 'Server is running' });
});

// Every other route needs the database
app.use(async (req, res, next) => {
  try {
    await connectToDatabase();
    next();
  } catch (err) {
    console.error('Database connection failed:', err.message);
    res.status(503).json({ message: 'Database unavailable, please try again shortly.' });
  }
});

// Routes
app.use('/routes/auth', authRoutes);
app.use('/routes/exercise', exerciseRoutes);
app.use('/challenges', challengeRoutes);
app.use('/routes/leaderboard', leaderboardRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// Vercel imports the app; `npm start` runs this file directly and listens.
module.exports = app;

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 5001;
  connectToDatabase()
    .then(() => console.log('Connected to MongoDB'))
    .catch((err) => console.error('MongoDB connection failed:', err.message));
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  try {
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
    process.exit(0);
  } catch (err) {
    console.error('Error during shutdown:', err);
    process.exit(1);
  }
});

// const mongoose = require('mongoose');

// const userSchema = new mongoose.Schema({
//     firebaseUID: {
//         type: String,
//         required: true,
//         unique: true
//     },
//     email: {
//         type: String,
//         required: true,
//         unique: true
//     },
//     username: {
//         type: String,
//         required: true,
//         unique: true
//     },
//     profile: {
//         height: Number,
//         weight: Number,
//         fitnessLevel: {
//             type: String,
//             enum: ['beginner', 'intermediate', 'advanced'],
//             default: 'beginner'
//         }
//     },
//     exerciseStats: {
//         totalWorkouts: { type: Number, default: 0 },
//         totalExercises: { type: Number, default: 0 },
//         points: { type: Number, default: 0 }
//     },
//     createdAt: {
//         type: Date,
//         default: Date.now
//     }
// });

// module.exports = mongoose.model('User', userSchema);



// const express = require("express");
// const mongoose = require("mongoose");
// const cors = require("cors");
// require("dotenv").config();

// const app = express();
// app.use(cors());
// app.use(express.json());

// const PORT = process.env.PORT || 5000;
// const MONGO_URI = process.env.MONGO_URI;

// // Connect to MongoDB
// mongoose
//   .connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
//   .then(() => console.log("MongoDB Connected"))
//   .catch((err) => console.error(err));

// // Test API route
// app.get("/", (req, res) => {
//   res.send("Backend is running!");
// });

// app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
