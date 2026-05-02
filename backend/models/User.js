const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, unique: true },
  predictions: [{
    matchId: mongoose.Schema.Types.ObjectId,
    home: Number,
    away: Number,
    submittedAt: Date
  }]
});

module.exports = mongoose.model('User', userSchema);