const mongoose = require('mongoose');

const scoreSchema = new mongoose.Schema({
  home: { type: Number, min: 0, max: 99, required: true },
  away: { type: Number, min: 0, max: 99, required: true }
}, { _id: false });

const matchSchema = new mongoose.Schema({
  matchDay: { type: String, required: true, index: true },
  homeTeam: { type: String, required: true, trim: true, maxlength: 80 },
  awayTeam: { type: String, required: true, trim: true, maxlength: 80 },
  startsAt: { type: Date, required: true },
  result: { type: scoreSchema, default: null }
}, { timestamps: true });

matchSchema.index({ matchDay: 1, startsAt: 1 });

module.exports = mongoose.model('Match', matchSchema);
