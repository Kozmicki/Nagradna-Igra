const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  homeTeam: String,
  awayTeam: String,
  date: Date,
  result: {
    home: Number,
    away: Number
  },
  predictions: [{
    userEmail: String,
    home: Number,
    away: Number,
    submittedAt: Date
  }]
});

module.exports = mongoose.model('Match', matchSchema);