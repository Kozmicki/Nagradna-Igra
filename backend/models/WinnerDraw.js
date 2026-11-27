const mongoose = require('mongoose');

const winnerDrawSchema = new mongoose.Schema({
  matchDay: { type: String, required: true, unique: true },
  participantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Participant', required: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  eligibleCount: { type: Number, min: 1, required: true },
  drawnAt: { type: Date, default: Date.now, required: true }
});

module.exports = mongoose.model('WinnerDraw', winnerDrawSchema);
