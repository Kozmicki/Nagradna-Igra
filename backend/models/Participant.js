const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  matchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true },
  home: { type: Number, min: 0, max: 99, required: true },
  away: { type: Number, min: 0, max: 99, required: true }
}, { _id: false });

const participantSchema = new mongoose.Schema({
  matchDay: { type: String, required: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  predictions: {
    type: [predictionSchema],
    required: true,
    validate: {
      validator: predictions => predictions.length > 0,
      message: 'Sudionik mora predvidjeti barem jednu utakmicu.'
    }
  }
}, { timestamps: true });

participantSchema.index({ matchDay: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('Participant', participantSchema);
